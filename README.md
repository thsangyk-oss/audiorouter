<div align="center">

<img src="assets/icon.png" width="96" alt="Audio Manager"/>

# Audio Manager

**Phát 1 nguồn âm thanh ra nhiều thiết bị Bluetooth loa/tai nghe cùng lúc — trên Windows 11**

[![Windows 11](https://img.shields.io/badge/Windows-11-0078D4?logo=windows11&logoColor=white)](#)
[![Electron](https://img.shields.io/badge/Electron-31-47848F?logo=electron&logoColor=white)](#)
[![.NET 6](https://img.shields.io/badge/.NET-6.0-512BD4?logo=dotnet&logoColor=white)](#)
[![License](https://img.shields.io/badge/license-MIT-green)](#)

<img src="assets/screenshots/app-main.png" width="720" alt="Giao diện Audio Router"/>

</div>

---

## Tính năng

- **Multi-output** — tick nhiều thiết bị Bluetooth, nghe cùng lúc trên tất cả
- **Loopback** — lấy âm thanh đang phát từ loa/tai nghe, hoặc dùng trực tiếp **microphone**
- **Giao diện Windows 11** — phong cách Mica, dark mode, danh sách thiết bị tên tiếng Việt OK
- **Nhật ký trực tiếp** — theo dõi trạng thái routing ngay trong app

## Màn hình

| Chọn nguồn | Chọn thiết bị phát |
|:---:|:---:|
| Chọn 1 loopback / mic | Tick nhiều loa / tai nghe |
| 🎧 | 📢 |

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

## Kiến trúc

```
┌─────────────────────────────────────────────┐
│  Electron (Windows 11 UI)                   │
│  ├── src/main.js      — main process        │
│  ├── src/preload.js   — IPC bridge an toàn  │
│  └── src/renderer     — HTML/CSS/JS         │
│                    │ IPC                    │
│  ┌─────────────────▼──────────────────┐      │
│  │  Helper .NET 6 (WASAPI)            │      │
│  │  • Loopback capture                │      │
│  │  • Multi render → N thiết bị       │      │
│  └────────────────────────────────────┘      │
└─────────────────────────────────────────────┘
```

- `src\main.js` — main process Electron, gọi helper
- `src\preload.js` — IPC bridge an toàn
- `src\renderer` — giao diện (HTML/CSS/JS) phong cách Windows 11 (mica, dark)
- `helper\AudioRouter.csproj` + `Program.cs` — helper .NET 6 dùng WASAPI (loopback capture + multi render)

## Cách dùng

1. Mở app → **1. Chọn nguồn âm thanh**: tick một loa/tai nghe đang phát (loopback) hoặc microphone
2. **2. Chọn thiết bị phát**: tick nhiều loa/tai nghe Bluetooth muốn nghe cùng lúc
3. Nhấn **Bắt đầu phát** ▶ — âm thanh sẽ phát đồng thời trên tất cả thiết bị đã chọn
4. Nhấn **Dừng** ⏹ khi muốn kết thúc

<div align="center">

Made with ❤️ by [thsangyk-oss](https://github.com/thsangyk-oss)

</div>