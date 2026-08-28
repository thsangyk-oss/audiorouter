using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading;
using NAudio.CoreAudioApi;
using NAudio.Wave;

namespace AudioRouter
{
    internal static class Program
    {
        private static AudioRouter _router;
        private static string _sessionName;
        private static bool _verbose;

        private static int Main(string[] args)
        {
            try { Console.OutputEncoding = Encoding.UTF8; } catch { }
            if (args == null || args.Length == 0)
            {
                ShowUsage();
                return 1;
            }
            string cmd = args[0].ToLowerInvariant();
            try
            {
                if (cmd == "list")
                {
                    ListDevices();
                    return 0;
                }
                if (cmd == "route")
                {
                    string sourceId = null;
                    var destinations = new List<string>();
                    for (int i = 1; i < args.Length; i++)
                    {
                        if (args[i] == "--name" && i + 1 < args.Length)
                        {
                            _sessionName = args[++i];
                            continue;
                        }
                        if (args[i] == "--verbose")
                        {
                            _verbose = true;
                            continue;
                        }
                        if (sourceId == null) sourceId = args[i];
                        else destinations.Add(args[i]);
                    }
                    if (sourceId == null || destinations.Count == 0)
                    {
                        Console.Error.WriteLine("Thiếu tham số: route <sourceId> <dest...>");
                        return 1;
                    }
                    return DoRoute(sourceId, destinations);
                }
                ShowUsage();
                return 1;
            }
            catch (Exception ex)
            {
                Console.Error.WriteLine("LỖI: " + ex.Message);
                return 1;
            }
        }

        private static void ListDevices()
        {
            var enumerator = new MMDeviceEnumerator();
            var sb = new StringBuilder();
            sb.Append("{\"renders\":[");
            AppendDevices(sb, enumerator.EnumerateAudioEndPoints(DataFlow.Render, DeviceState.Active));
            sb.Append("]}");
            Console.Out.Write(sb.ToString());
        }

        private static void AppendDevices(StringBuilder sb, MMDeviceCollection devices)
        {
            bool first = true;
            foreach (var device in devices)
            {
                if (!first) sb.Append(',');
                first = false;
                sb.Append("{\"id\":");
                WriteJsonString(sb, device.ID);
                sb.Append(",\"name\":");
                WriteJsonString(sb, device.FriendlyName);
                sb.Append('}');
            }
        }

        private static void WriteJsonString(StringBuilder sb, string s)
        {
            if (string.IsNullOrEmpty(s)) { sb.Append("\"\""); return; }
            sb.Append('"');
            foreach (char c in s)
            {
                if (c == '"' || c == '\\') sb.Append('\\').Append(c);
                else if (c == '\n') sb.Append("\\n");
                else sb.Append(c);
            }
            sb.Append('"');
        }

        private static int DoRoute(string sourceId, List<string> destIds)
        {
            if (_verbose) Console.Error.WriteLine("[router] Khởi tạo routing...");
            _router = new AudioRouter();
            _router.Start(sourceId, destIds);
            if (string.IsNullOrEmpty(_sessionName))
                _sessionName = "am_" + sourceId.Replace("{", "").Replace("}", "").Replace("-", "");
            
            using (var evt = new EventWaitHandle(false, EventResetMode.AutoReset, "Global\\AudioRouterStop_" + _sessionName))
            {
                if (_verbose) Console.Error.WriteLine("[router] Đang phát. Gửi sự kiện 'Global\\AudioRouterStop_{0}' để dừng.", _sessionName);
                evt.WaitOne();
            }
            _router.Dispose();
            if (_verbose) Console.Error.WriteLine("[router] Đã dừng.");
            return 0;
        }

        private static void ShowUsage()
        {
            Console.Error.WriteLine("AudioRouter - phát 1 nguồn ra nhiều thiết bị cùng lúc");
            Console.Error.WriteLine("Lệnh:");
            Console.Error.WriteLine("  list                          Liệt kê thiết bị (JSON)");
            Console.Error.WriteLine("  route <src> <out1> [out2...]  Bắt đầu routing");
        }
    }

    internal sealed class AudioRouter : IDisposable
    {
        private WasapiCapture _capture;
        private readonly List<WasapiOut> _outputs = new List<WasapiOut>();
        private readonly List<BufferedWaveProvider> _buffers = new List<BufferedWaveProvider>();
        private readonly ManualResetEvent _running = new ManualResetEvent(false);

        public void Start(string sourceId, List<string> destIds)
        {
            var enumerator = new MMDeviceEnumerator();
            
            // Tìm nguồn
            MMDevice sourceDevice = null;
            bool isLoopback = false;
            try
            {
                sourceDevice = enumerator.GetDevice(sourceId);
                isLoopback = sourceDevice.DataFlow == DataFlow.Render;
            }
            catch { }

            if (sourceDevice == null)
                throw new Exception("Không tìm thấy thiết bị nguồn: " + sourceId);

            // Tạo capture
            if (isLoopback)
            {
                var loopback = new WasapiLoopbackCapture(sourceDevice);
                _capture = loopback;
            }
            else
            {
                _capture = new WasapiCapture(sourceDevice);
            }
            
            _capture.DataAvailable += OnDataAvailable;
            _capture.RecordingStopped += OnRecordingStopped;

            // Tạo outputs
            var captureFormat = _capture.WaveFormat;
            foreach (var id in destIds.Distinct())
            {
                if (id == sourceId) continue;
                try
                {
                    var dest = enumerator.GetDevice(id);
                    if (dest == null) continue;
                    
                    var buffer = new BufferedWaveProvider(captureFormat);
                    buffer.DiscardOnBufferOverflow = true;
                    buffer.BufferDuration = TimeSpan.FromMilliseconds(100);
                    
                    var output = new WasapiOut(dest, AudioClientShareMode.Shared, false, 10);
                    output.Init(buffer);
                    
                    _outputs.Add(output);
                    _buffers.Add(buffer);
                }
                catch { }
            }

            if (_outputs.Count == 0)
                throw new Exception("Không có thiết bị đích hợp lệ");

            // Bắt đầu
            _capture.StartRecording();
            foreach (var output in _outputs)
                output.Play();
            
            _running.Set();
        }

        private void OnDataAvailable(object sender, WaveInEventArgs e)
        {
            foreach (var buffer in _buffers)
                buffer.AddSamples(e.Buffer, 0, e.BytesRecorded);
        }

        private void OnRecordingStopped(object sender, StoppedEventArgs e)
        {
            _running.Reset();
        }

        public void Stop()
        {
            _capture?.StopRecording();
        }

        public void Dispose()
        {
            _capture?.Dispose();
            foreach (var output in _outputs)
                output.Dispose();
            _running.Dispose();
        }
    }
}
