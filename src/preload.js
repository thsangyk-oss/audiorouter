// Tiêu đề phát trong app
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('audioManager', {
  listDevices: () => ipcRenderer.invoke('devices:list'),
  startRoute: (sourceId, destIds) => ipcRenderer.invoke('route:start', { sourceId, destIds }),
  stopRoute: () => ipcRenderer.invoke('route:stop'),
  onRouteLog: (cb) => ipcRenderer.on('route:log', (_, msg) => cb(msg)),
  onRouteStopped: (cb) => ipcRenderer.on('route:stopped', (_, info) => cb(info)),
  openVolumeMixer: () => ipcRenderer.invoke('system:open-volume-mixer'),
  openVbCableDownload: () => ipcRenderer.invoke('system:open-vbcable-download'),
  windowControl: {
    minimize: () => ipcRenderer.send('window:minimize'),
    maximize: () => ipcRenderer.send('window:maximize'),
    hideToTray: () => ipcRenderer.send('window:hide-to-tray'),
    close: () => ipcRenderer.send('window:close'),
  }
});
