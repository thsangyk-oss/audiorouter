# Audio Manager

App Windows 11 (Electron) phát 1 nguồn âm thanh ra nhiều thiết bị Bluetooth loa/tai nghe cùng lúc.

## Chạy nhanh

Nhấp đúp icon **Audio Manager** trên Desktop (file `run.bat` sẽ tự tải Electron nếu chưa có).

## Chạy bằng tay

```bash
cd "Audio Manager"
npm install
npm start
```

Nếu `npm start` báo lỗi thiếu Electron binary (không có `node_modules/electron/dist/electron.exe`), thì chạy lại:

```bash
cd "Audio Manager"
node_modules\electron\install.js
# hoặc tải thủ công từ GitHub Releases và giải nén vào node_modules\electron\dist
```

## Chức năng

- Liệt kê thiết bị render/capture (tên tiếng Việt OK)
- Chọn 1 nguồn (loopback từ loa/tai nghe đang phát, hoặc microphone)
- Chọn nhiều thiết bị Bluetooth đích
- Bắt đầu/Dừng routing qua nút bấm

## Kiến trúc

- `src\main.js` — main process Electron, gọi helper
- `src\preload.js` — IPC bridge an toàn
- `src\renderer` — giao diện (HTML/CSS/JS) phong cách Windows 11 (mica, dark)
- `helper\AudioRouter.csproj` + `Program.cs` — helper .NET 6 dùng WASAPI (loopback capture + multi render)
