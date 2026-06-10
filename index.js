// ── Canvas setup ──────────────────────────────────────────────
const canvas = document.getElementById('seismoGraph');
const ctx    = canvas.getContext('2d');

const W = 640;
const H = 100;
canvas.width  = W;
canvas.height = H;

// ── State ─────────────────────────────────────────────────────
let waveData       = new Array(W).fill(H / 2);
let amplitude      = 0;
let targetAmplitude = 0;
let frequency      = 0.05;
let phase          = 0;
const noiseLevel   = 1.2;
let alertLevel     = 'none';
let decayTimer     = null;
let animId;

// ── Animation loop ─────────────────────────────────────────────
function lerp(a, b, t) { return a + (b - a) * t; }

function tick() {
  amplitude  = lerp(amplitude, targetAmplitude, 0.04);
  phase     += frequency;

  const noise = (Math.random() - 0.5) * noiseLevel;
  const wave  =
    Math.sin(phase) * amplitude +
    Math.sin(phase * 2.3) * amplitude * 0.4 +
    noise;

  waveData.push(H / 2 - wave);
  if (waveData.length > W) waveData.shift();

  // Clear
  ctx.fillStyle = '#0a0a0a';
  ctx.fillRect(0, 0, W, H);

  // Color by level
  const color = {
    none:     '#22c55e',
    minor:    '#eab308',
    moderate: '#f97316',
    major:    '#ef4444',
  }[alertLevel] || '#22c55e';

  // Draw waveform
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth   = 1.5;
  ctx.shadowColor = color;
  ctx.shadowBlur  = alertLevel === 'major' ? 6 : 2;

  for (let i = 0; i < waveData.length; i++) {
    i === 0 ? ctx.moveTo(i, waveData[i]) : ctx.lineTo(i, waveData[i]);
  }
  ctx.stroke();

  // Update live readings
  document.getElementById('waveHz').textContent =
    (amplitude / 40).toFixed(2) + ' Hz';
  document.getElementById('metMag').textContent =
    (amplitude / 6).toFixed(1);

  animId = requestAnimationFrame(tick);
}

// ── Alert state update ─────────────────────────────────────────
function setAlert(level, mag, depth) {
  alertLevel = level;

  const bar      = document.getElementById('statusBar');
  const icon     = document.getElementById('statusIcon');
  const title    = document.getElementById('statusTitle');
  const desc     = document.getElementById('statusDesc');
  const badge    = document.getElementById('magBadge');
  const metLevel = document.getElementById('metLevel');
  const metDepth = document.getElementById('metDepth');
  const overlay  = document.getElementById('alarmOverlay');

  // Reset classes
  bar.className    = 'status-bar';
  overlay.style.display = 'none';

  const configs = {
    none: {
      iconClass:  'ti ti-activity status-icon',
      titleText:  'Monitoring — No Activity',
      descText:   'Seismic sensors are active. All readings normal.',
      badgeText:  '—',
      levelText:  'None',
      levelColor: '',
      depthText:  '—',
    },
    minor: {
      barClass:   'warning',
      iconClass:  'ti ti-alert-circle status-icon',
      titleText:  'Low-Level Seismic Activity Detected',
      descText:   'Minor tremors detected. Monitor for changes.',
      badgeText:  'M' + mag.toFixed(1),
      levelText:  'Low',
      levelColor: '#b45309',
      depthText:  depth + ' km',
    },
    moderate: {
      barClass:   'warning',
      iconClass:  'ti ti-alert-triangle status-icon',
      titleText:  'Moderate Earthquake — Stay Alert',
      descText:   'Significant shaking expected. Move to a safe position.',
      badgeText:  'M' + mag.toFixed(1),
      levelText:  'Moderate',
      levelColor: '#b45309',
      depthText:  depth + ' km',
    },
    major: {
      barClass:   'danger',
      iconClass:  'ti ti-alert-hexagon status-icon',
      titleText:  'MAJOR EARTHQUAKE — TAKE COVER NOW',
      descText:   'Severe shaking imminent. Drop, cover, hold on!',
      badgeText:  'M' + mag.toFixed(1),
      levelText:  'Critical',
      levelColor: '#b91c1c',
      depthText:  depth + ' km',
      showOverlay: true,
    },
  };

  const cfg = configs[level] || configs.none;

  if (cfg.barClass)    bar.classList.add(cfg.barClass);
  icon.className     = cfg.iconClass;
  title.textContent  = cfg.titleText;
  desc.textContent   = cfg.descText;
  badge.textContent  = cfg.badgeText;
  metLevel.textContent  = cfg.levelText;
  metLevel.style.color  = cfg.levelColor;
  metDepth.textContent  = cfg.depthText;

  if (cfg.showOverlay) overlay.style.display = 'block';
}

// ── Event log helper ───────────────────────────────────────────
function addLog(msg, cls = '') {
  const log = document.getElementById('eventLog');
  const t   = new Date().toLocaleTimeString('en-PH', { hour12: false });
  const el  = document.createElement('div');
  el.className   = 'log-entry' + (cls ? ' ' + cls : '');
  el.textContent = '[' + t + '] ' + msg;
  log.prepend(el);
}

// ── Auto-decay after event ─────────────────────────────────────
function startDecay(seconds) {
  if (decayTimer) clearTimeout(decayTimer);
  decayTimer = setTimeout(() => {
    targetAmplitude = noiseLevel;
    frequency       = 0.05;
    setAlert('none', 0, 0);
    addLog('Seismic activity subsided. Returning to normal monitoring.');
  }, seconds * 1000);
}

// ── Simulations ────────────────────────────────────────────────
function simulateMinor() {
  const mag   = +(2.0 + Math.random()).toFixed(1);
  const depth = Math.round(5 + Math.random() * 15);
  targetAmplitude = 12 + Math.random() * 6;
  frequency       = 0.08;
  setAlert('minor', mag, depth);
  addLog('Minor seismic event detected. M' + mag + ', Depth: ' + depth + ' km', 'warn');
  startDecay(8);
}

function simulateModerate() {
  const mag   = +(4.0 + Math.random() * 1.5).toFixed(1);
  const depth = Math.round(10 + Math.random() * 30);
  targetAmplitude = 28 + Math.random() * 10;
  frequency       = 0.12;
  setAlert('moderate', mag, depth);
  addLog('Moderate earthquake! M' + mag + ', Depth: ' + depth + ' km', 'warn');
  startDecay(12);
}

function simulateMajor() {
  const mag   = +(6.0 + Math.random() * 2).toFixed(1);
  const depth = Math.round(5 + Math.random() * 50);
  targetAmplitude = 48 + Math.random() * 10;
  frequency       = 0.18;
  setAlert('major', mag, depth);
  addLog('MAJOR EARTHQUAKE! M' + mag + ', Depth: ' + depth + ' km — TAKE COVER!', 'crit');
  startDecay(18);
}

function resetAll() {
  if (decayTimer) clearTimeout(decayTimer);
  targetAmplitude = noiseLevel;
  frequency       = 0.05;
  amplitude       = 0;
  setAlert('none', 0, 0);
  addLog('System reset. All clear.');
}

// ── Start ──────────────────────────────────────────────────────
tick();
