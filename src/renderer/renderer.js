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
  pill.textContent = text;
  pill.className = 'pill' + (state ? ' ' + state : '');
}

async function loadDevices() {
  try {
    log('Đang tải danh sách thiết bị...');
    devices = await window.audioManager.listDevices();
    renderLists();
    setStatus('Sẵn sàng');
    log(`Tìm thấy ${devices.renders.length} thiết bị phát.`);
    // Tự động chọn nguồn đầu tiên (đang phát)
    if (devices.renders.length > 0 && !sourceId) {
      sourceId = devices.renders[0].id;
      renderSourceList(); // refresh để hiển thị selection
    }
  } catch (err) {
    setStatus('Lỗi', 'error');
    log('Lỗi: ' + err.message);
  }
}

function renderLists() {
  renderSourceList();
  const out = $('outputList');
  out.innerHTML = '';
  devices.renders.forEach(d => out.appendChild(makeCheckbox(d)));
}

function renderSourceList() {
  const src = $('sourceList');
  src.innerHTML = '';
  devices.renders.forEach(d => src.appendChild(makeRadio(d, 'source', 'Loa/Tai nghe')));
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
  label.appendChild(input);
  label.appendChild(info);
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
  label.appendChild(input);
  label.appendChild(info);
  return label;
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
    if (id === 'btnClose') window.audioManager.windowControl.close();
  });
});

// Tự động tải khi mở
loadDevices();
