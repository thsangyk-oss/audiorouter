let devices = { renders: [] };
let sourceId = null;
const selectedOuts = new Set();

const $ = (id) => document.getElementById(id);

function log(msg) {
  const el = $('log');
  const time = new Date().toLocaleTimeString('vi-VN');
  el.textContent += `[${time}] ${msg}\n`;
  el.scrollTop = el.scrollHeight;
}

function setStatus(text, state) {
  const pill = $('statusPill');
  $('statusText').textContent = text;
  pill.className = 'pill' + (state ? ' ' + state : '');
  document.body.classList.toggle('playing', state === 'active' && text === 'Đang phát');
}

async function loadDevices() {
  try {
    log('Đang tải danh sách thiết bị...');
    devices = await window.audioManager.listDevices();
    renderLists();
    setStatus('Sẵn sàng');
    log(`Tìm thấy ${devices.renders.length} thiết bị phát.`);
    // Tự động chọn nguồn: ưu tiên thiết bị ảo (nếu có), rồi thiết bị đầu tiên
    if (devices.renders.length > 0 && !sourceId) {
      const virt = devices.renders.find(d => isVirtualDevice(d.name));
      sourceId = (virt || devices.renders[0]).id;
      renderSourceList(); // refresh để hiển thị selection
      if (virt) log(`Đã chọn nguồn ảo: ${virt.name}. Hãy phát nhạc vào thiết bị này.`);
    }
  } catch (err) {
    setStatus('Lỗi', 'error');
    log('Lỗi: ' + err.message);
  }
}

function isVirtualDevice(name) {
  const n = (name || '').toLowerCase();
  return n.includes('cable') || n.includes('virtual') || n.includes('voicemeeter');
}

function renderLists() {
  renderSourceList();
  const out = $('outputList');
  out.innerHTML = '';
  devices.renders.forEach(d => out.appendChild(makeCheckbox(d)));
  updateVbCableBanner();
}

function renderSourceList() {
  const src = $('sourceList');
  src.innerHTML = '';
  // Thiết bị ảo xếp đầu để dễ chọn
  const sorted = [...devices.renders].sort((a, b) => {
    const av = isVirtualDevice(a.name) ? 0 : 1;
    const bv = isVirtualDevice(b.name) ? 0 : 1;
    return av - bv;
  });
  sorted.forEach(d => {
    const virt = isVirtualDevice(d.name);
    src.appendChild(makeRadio(d, 'source', virt ? 'Nguồn ảo' : 'Loa/Tai nghe'));
  });
}

function updateVbCableBanner() {
  const banner = $('vbcableBanner');
  if (!banner) return;
  const hasVirtual = devices.renders.some(d => isVirtualDevice(d.name));
  banner.style.display = hasVirtual ? 'none' : 'flex';
}

function makeRadio(d, name, typeLabel) {
  const label = document.createElement('label');
  label.className = 'device-item';
  const input = document.createElement('input');
  input.type = 'radio';
  input.name = name;
  input.value = d.id;
  input.addEventListener('change', () => {
    document.querySelectorAll(`input[name="${name}"]`).forEach(i => i.closest('.device-item').classList.remove('selected'));
    if (input.checked) {
      label.classList.add('selected');
      sourceId = d.id;
    }
  });
  if (sourceId === d.id) { input.checked = true; label.classList.add('selected'); }
  const info = document.createElement('div');
  info.className = 'device-info';
  info.innerHTML = `<div class="device-name">${d.name}</div><div class="device-desc">${typeLabel}</div>`;
  const virt = isVirtualDevice(d.name);
  const dot = document.createElement('span');
  dot.className = 'radio-dot';
  label.appendChild(input);
  label.appendChild(makeDeviceIcon(virt ? 'virtual' : 'speaker'));
  label.appendChild(info);
  label.appendChild(dot);
  return label;
}

function makeCheckbox(d) {
  const label = document.createElement('label');
  label.className = 'device-item';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.value = d.id;
  input.checked = selectedOuts.has(d.id);
  if (input.checked) label.classList.add('selected');
  input.addEventListener('change', () => {
    if (input.checked) { selectedOuts.add(d.id); label.classList.add('selected'); }
    else { selectedOuts.delete(d.id); label.classList.remove('selected'); }
  });
  const info = document.createElement('div');
  info.className = 'device-info';
  info.innerHTML = `<div class="device-name">${d.name}</div><div class="device-desc">Thiết bị phát</div>`;
  const box = document.createElement('span');
  box.className = 'check-box';
  box.innerHTML = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 7"/></svg>';
  label.appendChild(input);
  label.appendChild(makeDeviceIcon(isVirtualDevice(d.name) ? 'virtual' : 'headphone'));
  label.appendChild(info);
  label.appendChild(box);
  return label;
}

const DEVICE_ICONS = {
  speaker: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="2.5"/><circle cx="12" cy="14.5" r="3.2"/><circle cx="12" cy="6.5" r="1.3"/></svg>',
  headphone: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3v5zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3v5z"/></svg>',
  virtual: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="8" rx="2"/><path d="M7 12h2M15 12h2"/><path d="M9.5 4.5 12 2l2.5 2.5"/><path d="M9.5 19.5 12 22l2.5-2.5"/></svg>'
};

function makeDeviceIcon(kind) {
  const span = document.createElement('span');
  span.className = 'device-icon' + (kind === 'virtual' ? ' virtual-icon' : '');
  span.innerHTML = DEVICE_ICONS[kind] || DEVICE_ICONS.speaker;
  return span;
}

$('btnRefresh').addEventListener('click', loadDevices);
$('btnStart').addEventListener('click', async () => {
  if (!sourceId) { log('Chưa chọn nguồn.'); return; }
  const dests = [...selectedOuts];
  if (dests.length === 0) { log('Chưa chọn thiết bị phát.'); return; }
  setStatus('Đang khởi động...', 'active');
  $('btnStart').disabled = true;
  $('btnStop').disabled = false;
  try {
    await window.audioManager.startRoute(sourceId, dests);
    setStatus('Đang phát', 'active');
    log(`Đang phát từ nguồn ra ${dests.length} thiết bị.`);
  } catch (err) {
    setStatus('Lỗi', 'error');
    log('Lỗi: ' + err.message);
    $('btnStart').disabled = false;
    $('btnStop').disabled = true;
  }
});
$('btnStop').addEventListener('click', async () => {
  setStatus('Đang dừng...');
  await window.audioManager.stopRoute();
  setStatus('Đã dừng');
  $('btnStart').disabled = false;
  $('btnStop').disabled = true;
  log('Đã dừng phát.');
});

window.audioManager.onRouteLog(log);
window.audioManager.onRouteStopped(({ code }) => {
  if (code !== 0) {
    setStatus('Dừng bất ngờ', 'error');
    log(`Kênh phát dừng với mã lỗi ${code}.`);
  } else {
    setStatus('Đã dừng');
  }
  $('btnStart').disabled = false;
  $('btnStop').disabled = true;
});

document.querySelectorAll('.tb-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const id = btn.id;
    if (id === 'btnMin') window.audioManager.windowControl.minimize();
    if (id === 'btnMax') window.audioManager.windowControl.maximize();
    if (id === 'btnTray') window.audioManager.windowControl.hideToTray();
    if (id === 'btnClose') window.audioManager.windowControl.close();
  });
});

$('btnMixer').addEventListener('click', () => window.audioManager.openVolumeMixer());
$('btnClearLog').addEventListener('click', () => { $('log').textContent = ''; });
$('btnVbCable').addEventListener('click', () => window.audioManager.openVbCableDownload());
$('btnVbDismiss').addEventListener('click', () => { $('vbcableBanner').style.display = 'none'; });

// Phím tắt trong app: Ctrl+Shift+V mở Volume Mixer
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.shiftKey && (e.key === 'V' || e.key === 'v')) {
    e.preventDefault();
    window.audioManager.openVolumeMixer();
  }
});

// Tự động tải khi mở
loadDevices();
