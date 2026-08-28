const { app, BrowserWindow, ipcMain, shell, Tray, Menu } = require('electron');
const { spawn, execFile } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');

process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT:', err);
  // Không exit để còn đọc log
});
process.on('unhandledRejection', (err) => {
  console.error('UNHANDLED:', err);
});

let win = null;
let tray = null;
let helperPath = null;
let routeProcess = null;
let currentSession = null;

function findHelper() {
  // Packaged: helper nằm trong resources
  const packaged = path.join(process.resourcesPath, 'helper', 'AudioRouter.exe');
  if (app.isPackaged && fs.existsSync(packaged)) return packaged;
  // Dev: helper build thường
  const candidates = [
    path.join(__dirname, '..', 'helper', 'publish', 'AudioRouter.exe'),
    path.join(__dirname, '..', 'helper', 'bin', 'Release', 'net6.0-windows', 'AudioRouter.exe'),
    path.join(__dirname, '..', 'helper', 'bin', 'Debug', 'net6.0-windows', 'AudioRouter.exe'),
  ];
  for (const c of candidates) if (fs.existsSync(c)) return c;
  return null;
}

function createWindow() {
  win = new BrowserWindow({
    width: 860,
    height: 720,
    minWidth: 720,
    minHeight: 600,
    frame: false,
    backgroundColor: '#0d0f14',
    titleBarStyle: 'hidden',
    icon: path.join(__dirname, '..', 'assets', 'icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  // Ẩn vào khay hệ thống khi bấm nút ẩn (hoặc đóng/X cũng ẩn vào tray)
  win.on('close', (e) => {
    if (!app.isQuiting) {
      e.preventDefault();
      win.hide();
    }
  });
  win.on('closed', () => { win = null; });
}

app.whenReady().then(() => {
  helperPath = findHelper();
  createWindow();
  createTray();
  globalShortcut.register('Control+Shift+V', openVolumeMixer);
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

function runHelper(args) {
  return new Promise((resolve, reject) => {
    if (!helperPath) return reject(new Error('Không tìm thấy AudioRouter.exe'));
    execFile(helperPath, args, { encoding: 'utf8', timeout: 15000 }, (err, stdout, stderr) => {
      if (err) return reject(new Error(stderr || err.message));
      resolve(stdout);
    });
  });
}

function killRoute() {
  if (routeProcess) {
    try { routeProcess.kill(); } catch {}
    routeProcess = null;
  }
}

ipcMain.handle('devices:list', async () => {
  const out = await runHelper(['list']);
  return JSON.parse(out);
});

ipcMain.handle('route:start', async (e, payload) => {
  const { sourceId, destIds } = payload;
  killRoute();
  if (!sourceId || !destIds || destIds.length === 0) throw new Error('Thiếu nguồn hoặc thiết bị đích');
  const session = 'am_' + Date.now().toString(36);
  currentSession = session;
  const args = ['route', sourceId, ...destIds, '--name', session];
  routeProcess = spawn(helperPath, args, { windowsHide: true });
  routeProcess.stderr.on('data', d => {
    const s = d.toString();
    if (win && !win.isDestroyed()) win.webContents.send('route:log', s);
  });
  routeProcess.on('exit', (code) => {
    if (currentSession === session && win && !win.isDestroyed())
      win.webContents.send('route:stopped', { code });
    if (currentSession === session) currentSession = null;
  });
  return { session };
});

ipcMain.handle('route:stop', async () => {
  if (!currentSession) return { ok: true };
  const evtName = 'Global\\AudioRouterStop_' + currentSession;
  try {
    // Gửi tín hiệu dừng qua event
    const stop = new (require('events').EventEmitter)();
    // Windows Event phải tạo trong cùng phiên; đơn giản nhất là kill process
    killRoute();
  } catch {}
  currentSession = null;
  return { ok: true };
});

ipcMain.on('window:close', () => { killRoute(); app.isQuiting = true; win && win.close(); });
ipcMain.on('window:hide-to-tray', () => { win && win.hide(); });
ipcMain.on('window:minimize', () => win && win.minimize());
ipcMain.on('window:maximize', () => {
  if (!win) return;
  win.isMaximized() ? win.unmaximize() : win.maximize();
});

function createTray() {
  tray = new Tray(path.join(__dirname, '..', 'assets', 'icon.ico'));
  tray.setToolTip('Audio Router');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Mở Audio Router', click: () => { win ? (win.show(), win.focus()) : createWindow(); } },
    { label: 'Mở Volume Mixer', click: openVolumeMixer },
    { type: 'separator' },
    { label: 'Thoát', click: () => { app.isQuiting = true; killRoute(); app.quit(); } },
  ]));
  tray.on('click', () => { if (win) { win.show(); win.focus(); } });
  tray.on('double-click', () => { if (win) { win.show(); win.focus(); } });
}

function openVolumeMixer() {
  // Windows 11: trang App volume & device preferences trong Settings
  shell.openExternal('ms-settings:apps-volume');
}

// Global shortcut: Ctrl+Shift+V mở Volume Mixer
const { globalShortcut } = require('electron');
app.on('will-quit', () => { globalShortcut.unregisterAll(); });

ipcMain.handle('system:open-volume-mixer', () => { openVolumeMixer(); return { ok: true }; });

// Mở trang tải VB-CABLE (thiết bị âm thanh ảo miễn phí)
ipcMain.handle('system:open-vbcable-download', () => { shell.openExternal('https://vb-audio.com/Cable/'); return { ok: true }; });
