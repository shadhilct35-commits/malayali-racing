'use strict';
/* ===== സ്ക്രീനുകൾ, ടച്ച് ഇൻപുട്ട്, മെയിൻ ലൂപ്പ് ===== */
const cv = document.getElementById('c');
const ctx = cv.getContext('2d', { alpha: false });
let PS = 1;           // ലോജിക്കൽ -> പിക്സൽ സ്കെയിൽ

function resize() {
  const w = window.innerWidth || 1280, h = window.innerHeight || 720, asp = w / h;
  LW = Math.round(clamp(LH * asp, 1000, 1800));
  const tA = LW / LH; let cw, ch;
  if (asp >= tA) { ch = h; cw = h * tA; } else { cw = w; ch = w / tA; }
  cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
  cv.style.left = ((w - cw) / 2) + 'px'; cv.style.top = ((h - ch) / 2) + 'px';
  const dpr = window.devicePixelRatio || 1, quality = Save.d.gfx ? 1 : 0.7;
  const pxH = Math.round(Math.min(LH * quality, ch * dpr));
  cv.height = Math.max(240, pxH); PS = cv.height / LH; cv.width = Math.round(LW * PS);
  T.drawDist = Save.d.gfx ? 110 : 70;
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 200));

/* ---------- UI രജിസ്ട്രി (ബട്ടണുകൾ) ---------- */
const Ui = {
  regs: [], pressed: null, pid: -1,
  begin() { this.regs = []; },
  hit(id, x, y, w, h, fn) { this.regs.push({ id, x, y, w, h, fn }); },
  down(px, py, pid) {
    for (let i = this.regs.length - 1; i >= 0; i--) {
      const r = this.regs[i];
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) { this.pressed = r.id; this.pid = pid; return true; }
    }
    return false;
  },
  up(px, py, pid) {
    if (this.pressed == null || pid !== this.pid) return;
    const id = this.pressed; this.pressed = null;
    for (let i = this.regs.length - 1; i >= 0; i--) {
      const r = this.regs[i];
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) { if (r.id === id) { Snd.click(); r.fn(); } return; }
    }
  },
  isDown(id) { return this.pressed === id; }
};

const Shop = { scroll: 0, vel: 0, startX: null, lastX: 0 };

/* ---------- ഇൻപുട്ട് ---------- */
const Input = {
  ptr: new Map(), keys: {}, zones: null,
  ctl() {
    const r = { left: false, right: false, accel: false, brake: false }, k = this.keys;
    if (k['ArrowLeft'] || k['a'] || k['A']) r.left = true;
    if (k['ArrowRight'] || k['d'] || k['D']) r.right = true;
    if (k['ArrowUp'] || k['w'] || k['W']) r.accel = true;
    if (k['ArrowDown'] || k['s'] || k['S'] || k[' ']) r.brake = true;
    const z = this.zones;
    if (z) for (const p of this.ptr.values()) {
      if (Math.hypot(p.x - z.left.x, p.y - z.left.y) < z.left.r + 40) r.left = true;
      if (Math.hypot(p.x - z.right.x, p.y - z.right.y) < z.right.r + 40) r.right = true;
      if (Math.hypot(p.x - z.brake.x, p.y - z.brake.y) < z.brake.r + 35) r.brake = true;
      if (p.x > z.accel.x - 30 && p.x < z.accel.x + z.accel.w + 60 && p.y > z.accel.y - 40) r.accel = true;
    }
    return r;
  }
};
function toLogical(e) {
  const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * LW, y: (e.clientY - r.top) / r.height * LH };
}
window.addEventListener('pointerdown', e => {
  e.preventDefault(); Snd.init(); Snd.resume();
  const p = toLogical(e); Input.ptr.set(e.pointerId, p);
  Shop.startX = p.x; Shop.lastX = p.x; Shop.vel = 0;
  if (Scr.cur === 'loading') { Loading.tap(); return; }
  Ui.down(p.x, p.y, e.pointerId);
}, { passive: false });
window.addEventListener('pointermove', e => {
  if (Input.ptr.has(e.pointerId)) {
    e.preventDefault(); const p = toLogical(e); Input.ptr.set(e.pointerId, p);
    if (Scr.cur === 'shop' && Shop.startX != null) { const d = Shop.lastX - p.x; Shop.scroll += d; Shop.vel = d; Shop.lastX = p.x; }
  }
}, { passive: false });
function pEnd(e) {
  const p = toLogical(e); Input.ptr.delete(e.pointerId);
  if (Scr.cur === 'shop' && Shop.startX != null && Math.abs(p.x - Shop.startX) > 14) { Shop.startX = null; Ui.pressed = null; return; }
  Shop.startX = null;
  if (e.type === 'pointerup') Ui.up(p.x, p.y, e.pointerId); else if (Ui.pid === e.pointerId) Ui.pressed = null;
}
window.addEventListener('pointerup', pEnd); window.addEventListener('pointercancel', pEnd);
window.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('keydown', e => {
  Input.keys[e.key] = true; Snd.init();
  if (Scr.cur === 'join') {
    if (/^[0-9]$/.test(e.key) && joinCode.length < 4) joinCode += e.key;
    else if (e.key === 'Backspace') joinCode = joinCode.slice(0, -1);
    else if (e.key === 'Enter') doJoin();
  }
  if (e.key === 'Escape') window.handleBack();
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].indexOf(e.key) >= 0) e.preventDefault();
});
window.addEventListener('keyup', e => { Input.keys[e.key] = false; });

/* ---------- ഡ്രോയിംഗ് സഹായികൾ ---------- */
const BTN = {
  blue: ['#3a78ff', '#0c2a9e', '#5cc0ff'], purple: ['#b25bff', '#45169a', '#e0a8ff'], green: ['#3fe05a', '#0a7f27', '#a6ffb6'],
  red: ['#ff5a45', '#a80f08', '#ffb4a6'], dark: ['rgba(30,36,78,.92)', 'rgba(10,12,38,.92)', '#4a63c8'], gold: ['#ffd24a', '#c47a00', '#fff2a0'], gray: ['#59607a', '#2a2e44', '#8a92b0']
};
function panel(c, x, y, w, h, r, k) {
  const col = typeof k === 'string' ? BTN[k] : (k || BTN.dark);
  const g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, col[0]); g.addColorStop(1, col[1]);
  c.fillStyle = g; rr(c, x, y, w, h, r); c.fill();
  c.strokeStyle = col[2]; c.lineWidth = 3; c.shadowColor = col[2]; c.shadowBlur = 14; c.stroke(); c.shadowBlur = 0;
}
function btn(c, id, x, y, w, h, r, k, fn, content) {
  Ui.hit(id, x, y, w, h, fn);
  c.save();
  if (Ui.isDown(id)) { c.translate(x + w / 2, y + h / 2); c.scale(0.95, 0.95); c.translate(-(x + w / 2), -(y + h / 2)); }
  panel(c, x, y, w, h, r, k);
  if (content) content(c, x, y, w, h);
  c.restore();
}
function header(c, W, title, onBack) {
  const g = c.createLinearGradient(0, 0, 0, 84); g.addColorStop(0, 'rgba(8,12,48,.95)'); g.addColorStop(1, 'rgba(8,12,48,.75)');
  c.fillStyle = g; c.fillRect(0, 0, W, 84);
  c.fillStyle = '#4fa3ff'; c.fillRect(0, 82, W, 3);
  for (let i = 0; i < 14; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.12)'; c.fillRect(W - 40 - i * 40, 0, 20, 84); }
  btn(c, 'back', 22, 12, 62, 60, 12, 'dark', onBack || (() => Scr.back()), (c, x, y, w, h) => Icon.back(c, x + w / 2, y + h / 2, 34, '#fff'));
  txt(c, title, 108, 44, 36, '#fff', { align: 'left', italic: true, weight: 900, shadow: 3 });
}
function currencyBar(c, W, y) {
  panel(c, W - 540, y, 200, 52, 26, 'dark'); Icon.coin(c, W - 516, y + 26, 34);
  txt(c, fmtNum(Save.d.coins), W - 446, y + 27, 26, '#fff', { weight: 800 });
  btn(c, 'plusc', W - 378, y + 8, 36, 36, 18, 'green', () => Scr.go('shop'), (c, x, yy, w, h) => Icon.plus(c, x + w / 2, yy + h / 2, 18, '#fff'));
  panel(c, W - 322, y, 180, 52, 26, 'dark'); Icon.gem(c, W - 298, y + 26, 32);
  txt(c, fmtNum(Save.d.gems), W - 236, y + 27, 26, '#fff', { weight: 800 });
  btn(c, 'plusg', W - 190, y + 8, 36, 36, 18, 'green', () => Scr.go('shop'), (c, x, yy, w, h) => Icon.plus(c, x + w / 2, yy + h / 2, 18, '#fff'));
}
function dim(c, W, H, a) { c.fillStyle = 'rgba(4,6,26,' + a + ')'; c.fillRect(0, 0, W, H); }
function askText(kind, title, cur, max) {
  if (window.Android && Android.promptText) Android.promptText(kind, title, cur, max);
  else { const v = window.prompt(title, cur); if (v != null) window.onTextEntered(kind, v); }
}
window.onTextEntered = function (kind, val) {
  val = String(val || '').trim();
  if (kind === 'name') {
    val = val.replace(/[^A-Za-z0-9_ .\-\u0D00-\u0D7F]/g, '').slice(0, 14);
    if (!val) { Toast.show('Invalid name'); return; }
    Save.d.name = val;
  } else if (kind === 'server') { Save.d.server = val; }
  Save.save(); Toast.show('Saved');
};
const ordinal = n => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');

/* ---------- സ്ക്രീൻ മാനേജർ ---------- */
const Scr = {
  cur: 'loading', stack: [], t: 0,
  go(n, push) { if (push !== false) this.stack.push(this.cur); this.cur = n; this.t = 0; Ui.pressed = null; },
  back() { const p = this.stack.pop(); if (p) { this.cur = p; this.t = 0; Ui.pressed = null; return true; } return false; }
};
function toMenu() {
  if (G.mode === 'mp' && Net.state === 'open') Net.leave();
  G.active = false; G.paused = false; G.pauseUi = false; Snd.engine(0, false);
  Scr.stack = []; Scr.cur = 'menu'; Scr.t = 0;
}
window.handleBack = function () {
  if (Net.busy) { Net.close(); return true; }
  switch (Scr.cur) {
    case 'loading': return true;
    case 'menu': return false;
    case 'race': G.pauseUi = !G.pauseUi; G.paused = G.pauseUi && G.mode === 'solo'; return true;
    case 'results': toMenu(); return true;
    case 'lobby': Net.leave(); Scr.back(); return true;
    default: return Scr.back();
  }
};
window.onAppPause = function () { Snd.suspend(); if (Scr.cur === 'race' && G.mode === 'solo') { G.pauseUi = true; G.paused = true; } };
window.onAppResume = function () { Snd.resume(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) window.onAppPause(); else window.onAppResume(); });

const S = {};
let joinCode = '';

/* ---------- ലോഡിംഗ് ---------- */
const Loading = {
  step: 0, shown: 0, t: 0, ready: false,
  steps: [() => buildSky(), () => buildSprites(), () => buildTrack(), () => Demo.init(), () => { }],
  tap() { if (this.ready) { Scr.stack = []; Scr.cur = 'menu'; Scr.t = 0; Snd.ok(); } },
  update(dt) {
    this.t += dt;
    if (this.step < this.steps.length) { this.steps[this.step](); this.step++; }
    const real = this.step / this.steps.length;
    const target = Math.min(real, this.t / 2.6);
    this.shown += (target - this.shown) * Math.min(1, dt * 6);
    if (this.step >= this.steps.length && this.t > 2.7) { this.shown = 1; this.ready = true; }
  }
};
S.loading = function (c, W, H, dt) {
  Loading.update(dt);
  if (Loading.step >= 4) { Demo.update(dt); Demo.draw(c, W, H); }
  else { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2b1b66'); g.addColorStop(0.6, '#e5688a'); g.addColorStop(1, '#3a2a60'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  dim(c, W, H, 0.18);
  const t = Loading.t;
  c.save(); c.translate(70, 76); c.rotate(-0.2); txt(c, 'Kerala', 0, -16, 46, '#fff', { italic: true, weight: 700, align: 'left', shadow: 3 }); txt(c, 'Racing', 20, 28, 46, '#fff', { italic: true, weight: 700, align: 'left', shadow: 3 }); txt(c, 'Beats...', 40, 72, 46, '#fff', { italic: true, weight: 700, align: 'left', shadow: 3 }); c.restore();
  drawLogo(c, W / 2, 205, 1.12, t);
  txt(c, 'Drive  •  Race  •  Win Together', W / 2, 400, 40, '#fff', { italic: true, weight: 700, shadow: 3 });
  // കാറുകൾ
  const sm = []; for (let i = 0; i < 9; i++) sm.push({ x: W * 0.2 + i * 18 - (t * 60 % 40), y: H - 62 - i * 3, r: 20 + i * 4, life: 0.8 - i * 0.07 });
  drawSmoke(c, sm);
  drawCar(c, W * 0.22, H - 40, 440, '#e32230', { plate: 'MALAYALI', spoiler: true, tilt: -0.05, glow: 'rgba(255,60,60,.35)' });
  drawCar(c, W * 0.8, H - 70, 360, '#1f6fe5', { plate: 'MALAYALI', spoiler: true, tilt: 0.04, glow: 'rgba(60,120,255,.4)' });
  // പ്രോഗ്രസ് ബാർ
  const bw = 520, bx = W / 2 - bw / 2, by = H - 110;
  if (Loading.ready) {
    c.globalAlpha = 0.6 + 0.4 * Math.sin(t * 5);
    txt(c, 'TAP TO START', W / 2, by - 8, 46, '#fff', { italic: true, weight: 900, stroke: '#0a1a3a', sw: 10 });
    c.globalAlpha = 1;
  } else txt(c, 'Loading... ' + Math.round(Loading.shown * 100) + '%', W / 2, by - 22, 32, '#fff', { italic: true, weight: 700, shadow: 3 });
  c.fillStyle = 'rgba(10,14,40,.85)'; rr(c, bx, by + 14, bw, 20, 10); c.fill();
  const g = c.createLinearGradient(bx, 0, bx + bw, 0); g.addColorStop(0, '#ffb300'); g.addColorStop(1, '#ffe34d');
  c.fillStyle = g; rr(c, bx + 3, by + 17, Math.max(14, (bw - 6) * Loading.shown), 14, 7); c.fill();
};

/* ---------- മെയിൻ മെനു ---------- */
S.menu = function (c, W, H, dt) {
  Demo.update(dt); Demo.draw(c, W, H);
  const g = c.createLinearGradient(0, 0, W * 0.75, 0); g.addColorStop(0, 'rgba(8,10,44,.62)'); g.addColorStop(1, 'rgba(8,10,44,0)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  drawLogo(c, 370, 175, 0.74, Scr.t);
  btn(c, 'solo', 60, 350, 300, 150, 24, 'blue', () => startSolo(), (c, x, y, w, h) => {
    Icon.person(c, x + w / 2, y + 48, 62, '#fff');
    txt(c, 'SOLO PLAYER', x + w / 2, y + 100, 28, '#fff', { italic: true, weight: 900, shadow: 2 });
    txt(c, 'Play Alone', x + w / 2, y + 128, 21, '#ffe34d', { italic: true, weight: 700 });
  });
  btn(c, 'multi', 395, 350, 300, 150, 24, 'purple', () => Scr.go('multi'), (c, x, y, w, h) => {
    Icon.group(c, x + w / 2, y + 48, 62, '#fff');
    txt(c, 'MULTIPLAYER', x + w / 2, y + 100, 28, '#fff', { italic: true, weight: 900, shadow: 2 });
    txt(c, 'Play with Friends', x + w / 2, y + 128, 21, '#ffe34d', { italic: true, weight: 700 });
  });
  txt(c, "Let's Race...", 70, H - 78, 50, '#fff', { italic: true, weight: 700, align: 'left', shadow: 3 });
  c.strokeStyle = '#ffd60a'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(72, H - 46); c.quadraticCurveTo(160, H - 58, 300, H - 48); c.stroke();
  btn(c, 'profile', 60, 512, 330, 84, 20, 'dark', () => Scr.go('profile'), (c, x, y, w, h) => {
    c.fillStyle = '#ffd24a'; c.beginPath(); c.arc(x + 44, y + h / 2, 33, 0, TAU); c.fill();
    drawAvatar(c, x + 44, y + h / 2, 29);
    txt(c, Save.d.name, x + 92, y + 30, 26, '#fff', { align: 'left', weight: 800, shadow: 2 });
    txt(c, 'Races ' + (Save.d.races || 0) + '  Wins ' + (Save.d.wins || 0), x + 92, y + 58, 19, '#bcd0ff', { align: 'left', weight: 600 });
    Icon.edit(c, x + w - 32, y + h / 2, 24, '#fff');
  });
  currencyBar(c, W, 20);
  btn(c, 'gear', W - 124, 20, 76, 52, 26, 'dark', () => Scr.go('settings'), (c, x, y, w, h) => Icon.gear(c, x + w / 2, y + h / 2, 34, '#fff'));
  const items = [['LEADERBOARD', 'trophy', () => Scr.go('leaders')], ['DAILY REWARDS', 'gift', () => Scr.go('daily')], ['SHOP', 'cart', () => Scr.go('shop')], ['SETTINGS', 'gear', () => Scr.go('settings')],
    ['EXIT', 'power', () => { if (window.Android && Android.exitApp) Android.exitApp(); else Toast.show('Press back to exit'); }]];
  items.forEach((it, i) => {
    const x = W - 300, y = 130 + i * 78;
    btn(c, 'm' + i, x, y, 270, 66, 14, 'dark', it[2], (c, x, y, w, h) => {
      c.save(); Icon[it[1]](c, x + 42, y + h / 2, 38, it[1] === 'power' ? '#ff6b5a' : '#ffc928'); c.restore();
      txt(c, it[0], x + 82, y + h / 2, 25, '#fff', { align: 'left', italic: true, weight: 800 });
    });
  });
};

/* ---------- മൾട്ടിപ്ലെയർ ---------- */
S.multi = function (c, W, H, dt) {
  Demo.update(dt); Demo.draw(c, W, H); dim(c, W, H, 0.55);
  header(c, W, 'MULTIPLAYER');
  const cw = 420, ch = 290, y = 140;
  btn(c, 'create', W / 2 - cw - 24, y, cw, ch, 26, 'blue', () => needServer(() => Net.create()), (c, x, y, w, h) => {
    Icon.plus(c, x + w / 2, y + 100, 120, '#fff');
    txt(c, 'CREATE ROOM', x + w / 2, y + 205, 40, '#fff', { italic: true, weight: 900, shadow: 3 });
    txt(c, 'Start a New Room', x + w / 2, y + 245, 26, '#ffe34d', { italic: true, weight: 700 });
  });
  btn(c, 'joinc', W / 2 + 24, y, cw, ch, 26, 'purple', () => needServer(() => { joinCode = ''; Scr.go('join'); }), (c, x, y, w, h) => {
    Icon.join(c, x + w / 2, y + 100, 120, '#fff');
    txt(c, 'JOIN WITH CODE', x + w / 2, y + 205, 40, '#fff', { italic: true, weight: 900, shadow: 3 });
    txt(c, 'Enter Room Code', x + w / 2, y + 245, 26, '#ffe34d', { italic: true, weight: 700 });
  });
  // വിവര ബാർ
  const iy = 470; panel(c, W / 2 - 444, iy, 888, 140, 18, 'dark');
  txt(c, 'Playing as', W / 2 - 420, iy + 34, 20, '#9fb4ee', { align: 'left', weight: 600 });
  txt(c, Save.d.name, W / 2 - 420, iy + 70, 32, '#fff', { align: 'left', weight: 800 });
  btn(c, 'ename', W / 2 - 420, iy + 92, 150, 36, 10, 'gray', () => askText('name', 'Player name', Save.d.name, 14), (c, x, y, w, h) => txt(c, 'CHANGE NAME', x + w / 2, y + h / 2, 17, '#fff', { weight: 800 }));
  const has = Net.hasServer(), srv = has ? Net.normalize(Save.d.server).replace(/^wss?:\/\//, '') : 'NOT SET';
  txt(c, 'Online server', W / 2 + 20, iy + 34, 20, '#9fb4ee', { align: 'left', weight: 600 });
  txt(c, srv.length > 30 ? srv.slice(0, 29) + '…' : srv, W / 2 + 20, iy + 70, 28, has ? '#7dff9a' : '#ff8a7a', { align: 'left', weight: 800 });
  btn(c, 'esrv', W / 2 + 20, iy + 92, 190, 36, 10, 'gray', () => askText('server', 'Server address (e.g. my-game.onrender.com)', Save.d.server, 120), (c, x, y, w, h) => txt(c, has ? 'CHANGE SERVER' : 'SET SERVER', x + w / 2, y + h / 2, 17, '#fff', { weight: 800 }));
};
function needServer(fn) {
  if (!Net.hasServer()) { Toast.show('Set the online server first', 3000); askText('server', 'Server address (e.g. my-game.onrender.com)', Save.d.server, 120); return; }
  fn();
}

/* ---------- ലോബി ---------- */
S.lobby = function (c, W, H, dt) {
  Demo.update(dt); Demo.draw(c, W, H); dim(c, W, H, 0.6);
  const host = Net.isHost();
  header(c, W, host ? 'CREATE ROOM' : 'ROOM LOBBY', () => { Net.leave(); Scr.back(); });
  const px = 34, py = 106, pw = 560;
  panel(c, px, py, pw, 590, 18, 'dark');
  txt(c, 'PLAYERS', px + 24, py + 34, 24, '#9fb4ee', { align: 'left', weight: 800 });
  txt(c, Net.players.length + ' / 8', px + pw - 24, py + 34, 24, '#ffd60a', { align: 'right', weight: 800 });
  for (let i = 0; i < 8; i++) {
    const p = Net.players[i], y = py + 56 + i * 66;
    c.fillStyle = p ? 'rgba(40,60,140,.55)' : 'rgba(20,26,60,.5)'; rr(c, px + 16, y, pw - 32, 58, 12); c.fill();
    if (p) {
      const col = CARS[clamp(p.car | 0, 0, CARS.length - 1)].color;
      c.fillStyle = col; c.beginPath(); c.arc(px + 54, y + 29, 22, 0, TAU); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke();
      txt(c, (p.name || '?').charAt(0).toUpperCase(), px + 54, y + 30, 24, (col === '#e9edf5' || col === '#f2c21b') ? '#222' : '#fff', { weight: 900 });
      txt(c, p.name + (p.id === Net.you ? '  (You)' : ''), px + 94, y + 30, 26, '#fff', { align: 'left', weight: 800 });
      if (p.id === Net.hostId) Icon.crown(c, px + pw - 70, y + 30, 40);
      c.fillStyle = '#2fe05a'; c.beginPath(); c.arc(px + pw - 38, y + 30, 8, 0, TAU); c.fill();
    } else txt(c, 'Waiting for player…', px + 94, y + 30, 22, 'rgba(180,195,240,.45)', { align: 'left', weight: 600 });
  }
  const rx = 630, rw = W - rx - 34;
  panel(c, rx, py, rw, 270, 18, 'dark');
  txt(c, 'Room Code', rx + rw / 2, py + 40, 32, '#fff', { weight: 800 });
  panel(c, rx + rw / 2 - 190, py + 66, 380, 120, 16, BTN.blue);
  txt(c, Net.code || '----', rx + rw / 2, py + 128, 100, '#ffe34d', { weight: 900, stroke: '#3a2a00', sw: 12, shadow: 3 });
  btn(c, 'share', rx + rw / 2 - 190, py + 200, 380, 52, 14, 'gray', () => { const msg = 'Join my Malayali Racing room! Room code: ' + Net.code; if (window.Android && Android.share) Android.share(msg); else Toast.show(msg, 4000); },
    (c, x, y, w, h) => { Icon.share(c, x + 44, y + h / 2, 30, '#fff'); txt(c, 'Share this code with friends', x + w / 2 + 22, y + h / 2, 20, '#fff', { weight: 700 }); });
  const ny = py + 296;
  if (host) {
    btn(c, 'start', rx, ny, rw, 100, 20, 'red', () => Net.start(), (c, x, y, w, h) => { Icon.flag(c, x + w / 2 - 130, y + h / 2, 56, '#fff'); txt(c, 'START RACE', x + w / 2 + 20, y + h / 2, 38, '#fff', { italic: true, weight: 900, shadow: 3 }); });
    txt(c, Net.players.length < 2 ? 'Waiting for friends to join…  (you can also start alone)' : 'Everyone is ready? Tap START RACE!', rx + rw / 2, ny + 128, 22, '#cfe0ff', { weight: 600 });
  } else {
    panel(c, rx, ny, rw, 100, 20, 'dark');
    c.globalAlpha = 0.6 + 0.4 * Math.sin(Scr.t * 4);
    txt(c, 'Waiting for host to start…', rx + rw / 2, ny + 50, 34, '#ffe34d', { italic: true, weight: 800 });
    c.globalAlpha = 1;
  }
  panel(c, rx, ny + 150, rw, 122, 18, 'dark');
  txt(c, 'RACE INFO', rx + 24, ny + 180, 20, '#9fb4ee', { align: 'left', weight: 800 });
  txt(c, '2 laps  •  Kerala Coast circuit  •  up to 8 players', rx + 24, ny + 214, 24, '#fff', { align: 'left', weight: 600 });
  txt(c, 'Win coins and gems — 1.5× rewards online!', rx + 24, ny + 246, 22, '#ffd60a', { align: 'left', weight: 700 });
};

/* ---------- കോഡ് ഉപയോഗിച്ച് ജോയിൻ ---------- */
function doJoin() { if (joinCode.length === 4) Net.join(joinCode); else Toast.show('Enter the 4 digit code'); }
S.join = function (c, W, H, dt) {
  Demo.update(dt); Demo.draw(c, W, H); dim(c, W, H, 0.6);
  header(c, W, 'JOIN WITH CODE');
  txt(c, 'Enter 4 Digit Room Code', W / 2, 128, 38, '#fff', { weight: 800, shadow: 3 });
  const bw = 100, bh = 112, gap = 24, bx0 = W / 2 - (4 * bw + 3 * gap) / 2;
  for (let i = 0; i < 4; i++) {
    const x = bx0 + i * (bw + gap), y = 160, on = i === joinCode.length;
    panel(c, x, y, bw, bh, 16, on ? BTN.blue : ['rgba(14,20,70,.9)', 'rgba(6,8,34,.9)', '#3b5bdb']);
    if (joinCode[i]) txt(c, joinCode[i], x + bw / 2, y + bh / 2 + 3, 72, '#ffe34d', { weight: 900, stroke: '#3a2a00', sw: 8 });
    else if (on && (Scr.t * 2 % 2) < 1) { c.fillStyle = '#fff'; c.fillRect(x + bw / 2 - 2, y + 30, 4, bh - 60); }
  }
  const kw = 120, kh = 74, kg = 14, kx0 = W / 2 - (5 * kw + 4 * kg) / 2;
  '1234567890'.split('').forEach((d, i) => {
    const row = Math.floor(i / 5), col = i % 5, x = kx0 + col * (kw + kg), y = 308 + row * (kh + kg);
    btn(c, 'k' + d, x, y, kw, kh, 14, 'dark', () => { if (joinCode.length < 4) joinCode += d; }, (c, x, y, w, h) => txt(c, d, x + w / 2, y + h / 2 + 2, 40, '#fff', { weight: 800 }));
  });
  const y3 = 308 + 2 * (kh + kg);
  btn(c, 'kdel', kx0, y3, 2 * kw + kg, kh, 14, 'gray', () => { joinCode = joinCode.slice(0, -1); }, (c, x, y, w, h) => { Icon.back(c, x + w / 2, y + h / 2, 38, '#fff'); });
  const ok = joinCode.length === 4;
  btn(c, 'joinbtn', kx0 + 2 * kw + 2 * kg, y3, 3 * kw + 2 * kg, kh, 14, ok ? 'green' : 'gray', doJoin, (c, x, y, w, h) => { Icon.join(c, x + w / 2 - 80, y + h / 2, 38, '#fff'); txt(c, 'Join Room', x + w / 2 + 20, y + h / 2, 34, '#fff', { italic: true, weight: 900, shadow: 2 }); });
};

/* ---------- ഷോപ്പ് ---------- */
S.shop = function (c, W, H, dt) {
  Demo.update(dt); Demo.draw(c, W, H); dim(c, W, H, 0.62);
  header(c, W, 'SHOP  •  CARS'); currencyBar(c, W, 16);
  const cw = 380, ch = 330, gx = 30, m = 60, n = CARS.length, total = m * 2 + n * cw + (n - 1) * gx;
  const maxS = Math.max(0, total - W);
  if (Shop.startX == null) { Shop.scroll += Shop.vel; Shop.vel *= 0.93; if (Math.abs(Shop.vel) < 0.3) Shop.vel = 0; }
  Shop.scroll = clamp(Shop.scroll, 0, maxS);
  const y = 130;
  CARS.forEach((car, i) => {
    const x = m + i * (cw + gx) - Shop.scroll;
    if (x > W + 10 || x + cw < -10) return;
    const owned = Save.d.owned.indexOf(i) >= 0, sel = Save.d.car === i;
    panel(c, x, y, cw, ch, 18, sel ? BTN.green : BTN.dark);
    c.fillStyle = 'rgba(255,255,255,0.05)'; rr(c, x + 12, y + 12, cw - 24, 170, 12); c.fill();
    drawCar(c, x + cw / 2, y + 168, 250, car.color, { plate: 'MALAYALI', spoiler: true, style: car.style, glow: 'rgba(90,150,255,.4)' });
    txt(c, car.name, x + cw / 2, y + 212, 28, '#fff', { weight: 800 });
    btn(c, 'car' + i, x + 40, y + 236, cw - 80, 70, 14, sel ? 'gray' : owned ? 'blue' : 'gold', () => {
      if (sel) return;
      if (owned) { Save.d.car = i; Save.save(); Snd.ok(); return; }
      if (Save.d.coins >= car.price) { Save.d.coins -= car.price; Save.d.owned.push(i); Save.d.car = i; Save.save(); Snd.coin(); Toast.show(car.name + ' unlocked!'); }
      else { Snd.err(); Toast.show('Not enough coins'); }
    }, (c, x, y, w, h) => {
      if (sel) txt(c, 'SELECTED', x + w / 2, y + h / 2, 28, '#fff', { weight: 900 });
      else if (owned) txt(c, 'SELECT', x + w / 2, y + h / 2, 28, '#fff', { weight: 900 });
      else { Icon.coin(c, x + w / 2 - 70, y + h / 2, 34); txt(c, fmtNum(car.price) + '  BUY', x + w / 2 + 16, y + h / 2, 28, '#3a2000', { weight: 900 }); }
    });
  });
  // സ്വൈപ്പ് സൂചന
  txt(c, '◀  SWIPE LEFT / RIGHT  ▶', W / 2, y + ch + 50, 26, 'rgba(255,255,255,.75)', { weight: 800, italic: true });
  const bw = 360, bx = W / 2 - bw / 2, by = y + ch + 82;
  c.fillStyle = 'rgba(255,255,255,.18)'; rr(c, bx, by, bw, 8, 4); c.fill();
  const th = Math.max(40, bw * W / total); c.fillStyle = '#ffd24a'; rr(c, bx + (bw - th) * (maxS ? Shop.scroll / maxS : 0), by, th, 8, 4); c.fill();
};

/* ---------- പ്രൊഫൈൽ ---------- */
const Profile = {
  img: null,
  load() {
    this.img = null;
    if (!Save.d.avatar) return;
    const im = new Image(); im.onload = () => { this.img = im; }; im.src = Save.d.avatar;
  },
  stats() {
    const d = Save.d, races = d.races || 0, wins = d.wins || 0, xp = races * 120 + wins * 180;
    const best = (d.best && d.best.length) ? d.best[0].t : null;
    return { races, wins, rate: races ? Math.round(wins * 100 / races) : 0, level: 1 + Math.floor(xp / 1000), xp: xp % 1000, need: 1000, best };
  },
  pick() {
    try {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
      inp.onchange = () => {
        const f = inp.files && inp.files[0]; if (!f) return;
        const fr = new FileReader();
        fr.onload = () => {
          const im = new Image();
          im.onload = () => {
            const S2 = 192, cv2 = document.createElement('canvas'); cv2.width = cv2.height = S2;
            const k = Math.min(im.width, im.height), sx = (im.width - k) / 2, sy = (im.height - k) / 2;
            cv2.getContext('2d').drawImage(im, sx, sy, k, k, 0, 0, S2, S2);
            Save.d.avatar = cv2.toDataURL('image/jpeg', 0.85); Save.save(); Profile.load(); Toast.show('Photo saved');
          };
          im.onerror = () => Toast.show('Could not read photo');
          im.src = fr.result;
        };
        fr.readAsDataURL(f);
      };
      inp.click();
    } catch (e) { Toast.show('Gallery not available'); }
  }
};
Profile.load();
function drawAvatar(c, cx, cy, r) {
  c.save(); c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.clip();
  if (Profile.img) c.drawImage(Profile.img, cx - r, cy - r, r * 2, r * 2);
  else {
    const g = c.createLinearGradient(0, cy - r, 0, cy + r); g.addColorStop(0, '#9fd6ff'); g.addColorStop(1, '#4f9be0');
    c.fillStyle = g; c.fillRect(cx - r, cy - r, r * 2, r * 2);
    Icon.person(c, cx, cy + r * 0.12, r * 1.5, '#ffffff');
  }
  c.restore();
}
const WOOD = ['#b9793a', '#6e3f17', '#ffd9a0'], CREAM = ['#fbf0d6', '#ecd9a8', '#b98a45'];
function woodBar(c, x, y, w, h, label, size) {
  panel(c, x, y, w, h, 12, WOOD); txt(c, label, x + w / 2, y + h / 2 + 1, size || 28, '#ffe9b8', { weight: 900, shadow: 2 });
}
S.profile = function (c, W, H, dt) {
  Demo.update(dt); Demo.draw(c, W, H); dim(c, W, H, 0.3);
  header(c, W, 'PROFILE');
  const st = Profile.stats(), lw = Math.min(520, W * 0.4), lx = 50, ly = 105, lh = 580;
  // ഇടത് പാനൽ
  c.fillStyle = 'rgba(255,255,255,.22)'; rr(c, lx, ly, lw, lh, 26); c.fill(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 3; c.stroke();
  const ax = lx + lw / 2, ay = ly + 150, ar = 100;
  c.fillStyle = '#8a4f1e'; c.beginPath(); c.arc(ax, ay, ar + 12, 0, TAU); c.fill();
  drawAvatar(c, ax, ay, ar);
  Ui.hit('avatar', ax - ar, ay - ar, ar * 2, ar * 2, () => Profile.pick());
  const bx = ax + ar * 0.72, by = ay + ar * 0.72;
  c.fillStyle = '#fbf0d6'; c.strokeStyle = '#8a4f1e'; c.lineWidth = 4; c.beginPath(); c.arc(bx, by, 32, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#6e3f17'; rr(c, bx - 16, by - 9, 32, 22, 5); c.fill(); c.fillStyle = '#fbf0d6'; c.beginPath(); c.arc(bx, by + 2, 7, 0, TAU); c.fill();
  // പേര്
  const nw = lw - 120, nx = lx + 60, ny = ly + 295;
  btn(c, 'pname', nx, ny, nw, 66, 16, CREAM, () => askText('name', 'Player name', Save.d.name, 14), (c, x, y, w, h) => {
    txt(c, Save.d.name, x + w / 2 - 14, y + h / 2, 34, '#3b2410', { weight: 900 });
    Icon.edit(c, x + w - 34, y + h / 2, 26, '#6e3f17');
  });
  txt(c, 'Tap to Edit Name', ax, ny + 90, 20, '#fff', { weight: 600, shadow: 2 });
  // ലെവൽ
  const lvY = ly + 420; panel(c, lx + 30, lvY, lw - 60, 54, 14, WOOD);
  txt(c, 'LEVEL ' + st.level, lx + 100, lvY + 28, 22, '#ffe9b8', { weight: 900 });
  c.fillStyle = '#2b1a0a'; rr(c, lx + 178, lvY + 13, lw - 60 - 168, 28, 14); c.fill();
  c.fillStyle = '#39c24b'; rr(c, lx + 180, lvY + 15, Math.max(10, (lw - 60 - 172) * st.xp / st.need), 24, 12); c.fill();
  txt(c, st.xp + ' / ' + st.need + ' XP', lx + 178 + (lw - 60 - 168) / 2, lvY + 28, 17, '#fff', { weight: 800, shadow: 2 });
  btn(c, 'gallery', lx + 60, ly + 495, lw - 120, 62, 16, CREAM, () => Profile.pick(), (c, x, y, w, h) => {
    txt(c, 'GALLERY PHOTO', x + w / 2, y + h / 2, 26, '#3b2410', { weight: 900 });
  });
  // വലത് പാനലുകൾ
  const rx = lx + lw + 40, rw = W - rx - 50, pad = 18;
  woodBar(c, rx, ly, rw, 50, 'GAME STATISTICS');
  panel(c, rx, ly + 52, rw, 232, 16, CREAM);
  const cw2 = (rw - pad * 3) / 2, cells = [['MATCHES PLAYED', fmtNum(st.races)], ['VICTORIES', fmtNum(st.wins)], ['WIN RATE', st.rate + '%'], ['BEST TIME', st.best == null ? '--' : fmtTime(st.best)]];
  cells.forEach((cl, i) => {
    const x = rx + pad + (i % 2) * (cw2 + pad), y = ly + 52 + 20 + Math.floor(i / 2) * 102;
    c.fillStyle = 'rgba(255,255,255,.55)'; rr(c, x, y, cw2, 90, 12); c.fill();
    txt(c, cl[0], x + cw2 / 2, y + 24, 19, '#7a5526', { weight: 800 });
    txt(c, cl[1], x + cw2 / 2, y + 60, 38, '#2b1a0a', { weight: 900 });
  });
  woodBar(c, rx, ly + 310, rw, 50, 'BEST RACES');
  panel(c, rx, ly + 362, rw, 218, 16, CREAM);
  const best = (Save.d.best || []).slice(0, 4);
  if (!best.length) txt(c, 'Finish a race to see your best times', rx + rw / 2, ly + 470, 24, '#7a5526', { weight: 700, italic: true });
  best.forEach((b, i) => {
    const y = ly + 362 + 20 + i * 46;
    c.fillStyle = i % 2 ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.6)'; rr(c, rx + 16, y, rw - 32, 40, 10); c.fill();
    txt(c, '#' + (i + 1), rx + 50, y + 21, 22, '#7a5526', { weight: 900 });
    txt(c, fmtTime(b.t), rx + 150, y + 21, 24, '#2b1a0a', { weight: 900, align: 'left' });
    txt(c, ordinal(b.rank) + ' of ' + b.n + (b.mode === 'mp' ? '  •  Online' : '  •  Solo'), rx + rw - 30, y + 21, 20, '#5b3a17', { weight: 700, align: 'right' });
  });
};

/* ---------- ഡെയ്‌ലി റിവാർഡ് ---------- */
const DAILY = [500, 700, 1000, 1500, 2000, 3000, 5000];
function ymd(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function dailyState() {
  const today = ymd(new Date()), y = new Date(); y.setDate(y.getDate() - 1);
  const d = Save.d.daily; let streak = d.streak || 0;
  if (d.last === today) return { claimed: true, idx: (streak - 1 + 7) % 7 };
  if (d.last !== ymd(y)) streak = 0;
  return { claimed: false, idx: streak % 7, streak };
}
S.daily = function (c, W, H, dt) {
  Demo.update(dt); Demo.draw(c, W, H); dim(c, W, H, 0.62);
  header(c, W, 'DAILY REWARDS'); currencyBar(c, W, 16);
  const st = dailyState(), tw = 150, th = 230, gap = 18, x0 = W / 2 - (7 * tw + 6 * gap) / 2;
  txt(c, 'Come back every day for bigger rewards!', W / 2, 135, 30, '#fff', { italic: true, weight: 700, shadow: 3 });
  for (let i = 0; i < 7; i++) {
    const x = x0 + i * (tw + gap), y = 180, done = st.claimed ? i <= st.idx : i < st.idx, now = !st.claimed && i === st.idx;
    panel(c, x, y, tw, th, 16, now ? BTN.gold : done ? BTN.gray : BTN.dark);
    txt(c, 'DAY ' + (i + 1), x + tw / 2, y + 30, 24, now ? '#3a2000' : '#fff', { weight: 900 });
    Icon.coin(c, x + tw / 2, y + 100, 60);
    txt(c, fmtNum(DAILY[i]), x + tw / 2, y + 160, 30, now ? '#3a2000' : '#ffe34d', { weight: 900 });
    if (i === 6) { Icon.gem(c, x + tw / 2 - 26, y + 200, 26); txt(c, '+25', x + tw / 2 + 14, y + 201, 24, now ? '#3a2000' : '#9be8ff', { weight: 900 }); }
    if (done) { c.strokeStyle = '#2fe05a'; c.lineWidth = 9; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x + tw / 2 - 26, y + 108); c.lineTo(x + tw / 2 - 6, y + 130); c.lineTo(x + tw / 2 + 34, y + 76); c.stroke(); }
  }
  const can = !st.claimed;
  btn(c, 'claim', W / 2 - 190, 470, 380, 90, 22, can ? 'green' : 'gray', () => {
    if (!can) return;
    const d = Save.d.daily, s2 = dailyState();
    Save.d.coins += DAILY[s2.idx]; if (s2.idx === 6) Save.d.gems += 25;
    d.streak = (s2.streak || 0) + 1; d.last = ymd(new Date()); Save.save(); Snd.coin(); Toast.show('+' + fmtNum(DAILY[s2.idx]) + ' coins claimed!');
  }, (c, x, y, w, h) => txt(c, can ? 'CLAIM REWARD' : 'COME BACK TOMORROW', x + w / 2, y + h / 2, can ? 36 : 28, '#fff', { italic: true, weight: 900, shadow: 3 }));
};

/* ---------- ലീഡർബോർഡ് ---------- */
S.leaders = function (c, W, H, dt) {
  Demo.update(dt); Demo.draw(c, W, H); dim(c, W, H, 0.62);
  header(c, W, 'LEADERBOARD'); currencyBar(c, W, 16);
  panel(c, 40, 110, 330, 560, 18, 'dark');
  txt(c, Save.d.name, 205, 160, 30, '#fff', { weight: 900 });
  [['Races', Save.d.races || 0], ['Wins', Save.d.wins || 0], ['Cars owned', Save.d.owned.length + ' / ' + CARS.length]].forEach((r, i) => {
    txt(c, r[0], 70, 250 + i * 90, 22, '#9fb4ee', { align: 'left', weight: 700 }); txt(c, String(r[1]), 340, 250 + i * 90, 38, '#ffd60a', { align: 'right', weight: 900 });
  });
  Icon.trophy(c, 205, 540, 140, '#ffc928');
  const rx = 400, rw = W - rx - 40; panel(c, rx, 110, rw, 560, 18, 'dark');
  txt(c, 'YOUR BEST RACES', rx + 28, 148, 26, '#fff', { align: 'left', italic: true, weight: 900 });
  const b = Save.d.best || [];
  if (!b.length) txt(c, 'No races yet — go set a time!', rx + rw / 2, 380, 30, 'rgba(190,205,250,.6)', { weight: 700 });
  b.forEach((r, i) => {
    const y = 190 + i * 46; if (i % 2 === 0) { c.fillStyle = 'rgba(60,90,200,.18)'; c.fillRect(rx + 14, y - 20, rw - 28, 42); }
    txt(c, '#' + (i + 1), rx + 50, y, 24, i === 0 ? '#ffd60a' : '#fff', { weight: 900 });
    txt(c, fmtTime(r.t), rx + 150, y, 26, '#fff', { weight: 800, align: 'left' });
    txt(c, ordinal(r.rank) + ' of ' + r.n, rx + 380, y, 22, '#cfe0ff', { weight: 700, align: 'left' });
    txt(c, r.mode === 'mp' ? 'Online' : 'Solo', rx + 560, y, 22, r.mode === 'mp' ? '#d79cff' : '#7fd0ff', { weight: 700, align: 'left' });
    if (r.lap) txt(c, 'Best lap ' + fmtTime(r.lap), rx + rw - 36, y, 20, '#9fb4ee', { weight: 600, align: 'right' });
  });
};

/* ---------- സെറ്റിംഗ്സ് ---------- */
function toggle(c, id, x, y, on, fn) {
  Ui.hit(id, x, y, 110, 52, fn);
  panel(c, x, y, 110, 52, 26, on ? BTN.green : BTN.gray);
  c.fillStyle = '#fff'; c.beginPath(); c.arc(x + (on ? 82 : 28), y + 26, 20, 0, TAU); c.fill();
  txt(c, on ? 'ON' : 'OFF', x + (on ? 36 : 74), y + 27, 18, '#fff', { weight: 900 });
}
S.settings = function (c, W, H, dt) {
  Demo.update(dt); Demo.draw(c, W, H); dim(c, W, H, 0.65);
  header(c, W, 'SETTINGS');
  const x = W / 2 - 400, w = 800, d = Save.d;
  const rows = [
    ['Sound effects', () => toggle(c, 't1', x + w - 140, 0, 0, null), 'sfx'],
    ['Music', null, 'music'], ['Vibration', null, 'vib']
  ];
  let y = 108;
  [['Sound effects', 'sfx'], ['Music', 'music'], ['Vibration', 'vib']].forEach(r => {
    panel(c, x, y, w, 70, 14, 'dark'); txt(c, r[0], x + 28, y + 35, 28, '#fff', { align: 'left', weight: 800 });
    toggle(c, 'tg' + r[1], x + w - 140, y + 9, d[r[1]], () => { d[r[1]] = !d[r[1]]; Save.save(); if (r[1] === 'vib' && d.vib) vibrate(40); });
    y += 82;
  });
  panel(c, x, y, w, 70, 14, 'dark'); txt(c, 'Graphics', x + 28, y + 35, 28, '#fff', { align: 'left', weight: 800 });
  [['LOW', 0], ['HIGH', 1]].forEach((o, i) => btn(c, 'gfx' + i, x + w - 250 + i * 122, y + 10, 112, 50, 14, d.gfx === o[1] ? 'blue' : 'gray', () => { d.gfx = o[1]; Save.save(); resize(); }, (c, bx, by, bw, bh) => txt(c, o[0], bx + bw / 2, by + bh / 2, 22, '#fff', { weight: 900 })));
  y += 82;
  panel(c, x, y, w, 70, 14, 'dark'); txt(c, 'Player name', x + 28, y + 35, 28, '#fff', { align: 'left', weight: 800 });
  txt(c, d.name, x + w - 220, y + 35, 26, '#ffd60a', { align: 'right', weight: 800 });
  btn(c, 'nm', x + w - 200, y + 10, 180, 50, 14, 'blue', () => askText('name', 'Player name', d.name, 14), (c, bx, by, bw, bh) => txt(c, 'CHANGE', bx + bw / 2, by + bh / 2, 22, '#fff', { weight: 900 }));
  y += 82;
  panel(c, x, y, w, 70, 14, 'dark'); txt(c, 'Online server', x + 28, y + 35, 28, '#fff', { align: 'left', weight: 800 });
  const sv = Net.hasServer() ? Net.normalize(d.server).replace(/^wss?:\/\//, '') : 'not set';
  txt(c, sv.length > 22 ? sv.slice(0, 21) + '…' : sv, x + w - 220, y + 35, 22, Net.hasServer() ? '#7dff9a' : '#ff8a7a', { align: 'right', weight: 700 });
  btn(c, 'sv', x + w - 200, y + 10, 180, 50, 14, 'blue', () => askText('server', 'Server address (e.g. my-game.onrender.com)', d.server, 120), (c, bx, by, bw, bh) => txt(c, 'CHANGE', bx + bw / 2, by + bh / 2, 22, '#fff', { weight: 900 }));
  txt(c, 'Malayali Online Gaming Racing Game  v1.0', W / 2, H - 40, 20, 'rgba(200,215,255,.55)', { weight: 600 });
};

/* ---------- റേസ് ---------- */
function startSolo() { startRace({ mode: 'solo' }); G.pauseUi = false; Scr.go('race'); }
function hudLayout(W, H) {
  const m = 46;
  return {
    m, left: { x: m + 76, y: H - 104, r: 64 }, right: { x: m + 250, y: H - 104, r: 64 },
    brake: { x: W - m - 292, y: H - 108, r: 72 }, accel: { x: W - m - 176, y: H - 232, w: 176, h: 206 }
  };
}
function drawHUD(c, W, H) {
  const me = G.me, L = hudLayout(W, H), m = L.m; Input.zones = L;
  const ctl = G.ctl || {};
  btn(c, 'pause', m, 22, 64, 64, 32, 'dark', () => { G.pauseUi = true; G.paused = G.mode === 'solo'; }, (c, x, y, w, h) => Icon.pause(c, x + w / 2, y + h / 2, 34, '#fff'));
  // POS
  panel(c, m + 76, 22, 168, 64, 16, 'dark');
  txt(c, 'POS', m + 112, 54, 20, '#9fb4ee', { weight: 800 }); txt(c, me.rank + '/' + G.order.length, m + 188, 55, 40, '#fff', { weight: 900, italic: true });
  // സ്റ്റാൻഡിംഗ്
  let list = G.order.slice(0, 4); if (me.rank > 4) list[3] = me;
  list.forEach((r, i) => {
    const y = 108 + i * 44, isMe = r === me, pos = r.rank;
    c.fillStyle = isMe ? '#ffe21a' : 'rgba(10,14,48,.78)'; rr(c, m, y, 250, 38, 8); c.fill();
    txt(c, String(pos), m + 24, y + 20, 24, isMe ? '#222' : '#ffd60a', { weight: 900 });
    txt(c, r.name, m + 52, y + 20, 22, isMe ? '#1a1a1a' : '#fff', { weight: 800, align: 'left' });
  });
  // ലാപ്പ്
  panel(c, W / 2 - 100, 16, 200, 70, 16, 'dark');
  txt(c, 'LAP', W / 2, 38, 20, '#9fb4ee', { weight: 800 }); txt(c, Math.min(me.lap, G.laps) + '/' + G.laps, W / 2, 66, 36, '#fff', { weight: 900, italic: true });
  // ടൈമർ
  panel(c, W - m - 220, 20, 220, 56, 14, 'dark'); Icon.stopwatch(c, W - m - 190, 48, 34);
  txt(c, fmtTime(me.finished ? me.fTime : G.t), W - m - 12, 49, 30, '#fff', { align: 'right', weight: 800 });
  // മിനിമാപ്പ്
  const mx = W - m - 100, my = 150, ms = 78;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 60; i++) {
    const a = loopPoint(i / 60), b = loopPoint((i + 1) / 60);
    c.strokeStyle = pass ? 'hsl(' + (i * 6) + ',85%,58%)' : 'rgba(5,8,30,.9)'; c.lineWidth = pass ? 6 : 12;
    c.beginPath(); c.moveTo(mx + a.x * ms, my + a.y * ms); c.lineTo(mx + b.x * ms, my + b.y * ms); c.stroke();
  }
  for (const r of G.racers) {
    if (r.left) continue; const q = loopPoint(mod(dist(r), T.len) / T.len);
    c.fillStyle = r.isMe ? '#ffe21a' : r.color; c.strokeStyle = '#000'; c.lineWidth = 2; c.beginPath(); c.arc(mx + q.x * ms, my + q.y * ms, r.isMe ? 7 : 5, 0, TAU); c.fill(); c.stroke();
  }
  c.restore();
  txt(c, Math.round(me.speed / MAXSPEED * 280) + ' km/h', W - m - 100, 248, 26, '#fff', { weight: 800, italic: true, shadow: 2 });
  // നിയന്ത്രണങ്ങൾ
  const circleBtn = (cx, cy, r, down, k, fnIcon) => {
    c.save(); if (down) { c.translate(cx, cy); c.scale(0.94, 0.94); c.translate(-cx, -cy); }
    const g = c.createRadialGradient(cx, cy - r * 0.3, r * 0.1, cx, cy, r); g.addColorStop(0, k[0]); g.addColorStop(1, k[1]);
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill();
    c.strokeStyle = k[2]; c.lineWidth = 5; c.shadowColor = k[2]; c.shadowBlur = down ? 24 : 10; c.stroke(); c.shadowBlur = 0; fnIcon(); c.restore();
  };
  const dk = ['#3a3f52', '#0a0c18', '#e8ecff'];
  circleBtn(L.left.x, L.left.y, L.left.r, ctl.left, dk, () => Icon.back(c, L.left.x, L.left.y, 66, '#fff'));
  circleBtn(L.right.x, L.right.y, L.right.r, ctl.right, dk, () => { c.save(); c.translate(L.right.x, L.right.y); c.scale(-1, 1); Icon.back(c, 0, 0, 66, '#fff'); c.restore(); });
  circleBtn(L.brake.x, L.brake.y, L.brake.r, ctl.brake, ['#ff5a45', '#7a0804', '#ff9a8a'], () => { Icon.disc(c, L.brake.x, L.brake.y - 14, 52, '#fff'); txt(c, 'BRAKE', L.brake.x, L.brake.y + 42, 22, '#fff', { weight: 900, italic: true }); });
  const a = L.accel; c.save(); if (ctl.accel) { c.translate(a.x + a.w / 2, a.y + a.h / 2); c.scale(0.95, 0.95); c.translate(-(a.x + a.w / 2), -(a.y + a.h / 2)); }
  const g = c.createLinearGradient(0, a.y, 0, a.y + a.h); g.addColorStop(0, '#2a6bff'); g.addColorStop(1, '#0a1a6a');
  c.fillStyle = g; c.beginPath(); c.moveTo(a.x + 36, a.y); c.lineTo(a.x + a.w - 36, a.y); c.lineTo(a.x + a.w, a.y + 50); c.lineTo(a.x + a.w, a.y + a.h - 26); c.quadraticCurveTo(a.x + a.w, a.y + a.h, a.x + a.w - 26, a.y + a.h); c.lineTo(a.x + 26, a.y + a.h); c.quadraticCurveTo(a.x, a.y + a.h, a.x, a.y + a.h - 26); c.lineTo(a.x, a.y + 50); c.closePath(); c.fill();
  c.strokeStyle = '#4fe0ff'; c.lineWidth = 5; c.shadowColor = '#4fe0ff'; c.shadowBlur = ctl.accel ? 26 : 12; c.stroke(); c.shadowBlur = 0;
  Icon.chevrons(c, a.x + a.w / 2, a.y + 88, 84, '#38e8ff');
  txt(c, 'ACCELERATE', a.x + a.w / 2, a.y + a.h - 34, 22, '#fff', { weight: 900, italic: true });
  c.restore();
}
S.race = function (c, W, H, dt) {
  if (!G.active) { toMenu(); return; }
  G.ctl = Input.ctl();
  if (!G.paused) { Scr._acc = (Scr._acc || 0) + dt; let n = 0; while (Scr._acc >= STEP && n++ < 6) { stepRace(STEP, G.ctl); Scr._acc -= STEP; } if (n >= 6) Scr._acc = 0; }
  else Snd.engine(0, false);
  drawRaceWorld(c, W, H);
  drawHUD(c, W, H);
  if (G.state === 'countdown') {
    const n = Math.ceil(G.cd - 1), f = (G.cd - 1) % 1; if (n >= 1 && n <= 3) { c.save(); c.translate(W / 2, H * 0.38); c.scale(1 + f * 0.5, 1 + f * 0.5); c.globalAlpha = clamp(f * 2 + 0.2, 0, 1); txt(c, String(n), 0, 0, 200, '#ffe34d', { weight: 900, italic: true, stroke: '#3a1a00', sw: 24 }); c.restore(); }
  } else if (G.state === 'racing' && G.t < 1) { c.globalAlpha = 1 - G.t; txt(c, 'GO!', W / 2, H * 0.38, 190, '#4dff7a', { weight: 900, italic: true, stroke: '#003a10', sw: 24 }); c.globalAlpha = 1; }
  if (G.state === 'finished') { txt(c, 'FINISH!', W / 2, H * 0.32, 130, '#fff', { weight: 900, italic: true, stroke: '#111', sw: 20 }); txt(c, ordinal(G.me.rank) + ' place', W / 2, H * 0.32 + 100, 56, '#ffe34d', { weight: 900, italic: true, stroke: '#3a1a00', sw: 12 }); }
  if (G.pauseUi) {
    dim(c, W, H, 0.6); txt(c, 'PAUSED', W / 2, 150, 80, '#fff', { weight: 900, italic: true, stroke: '#0a1a3a', sw: 14 });
    if (G.mode === 'mp') txt(c, 'The race continues for other players', W / 2, 205, 24, '#ffd60a', { weight: 700 });
    let y = 250;
    btn(c, 'resume', W / 2 - 200, y, 400, 78, 20, 'green', () => { G.pauseUi = false; G.paused = false; }, (c, x, yy, w, h) => txt(c, 'RESUME', x + w / 2, yy + h / 2, 36, '#fff', { weight: 900, italic: true, shadow: 3 })); y += 96;
    if (G.mode === 'solo') { btn(c, 'restart', W / 2 - 200, y, 400, 78, 20, 'blue', () => startSolo2(), (c, x, yy, w, h) => txt(c, 'RESTART', x + w / 2, yy + h / 2, 36, '#fff', { weight: 900, italic: true, shadow: 3 })); y += 96; }
    btn(c, 'quit', W / 2 - 200, y, 400, 78, 20, 'red', () => toMenu(), (c, x, yy, w, h) => txt(c, 'QUIT RACE', x + w / 2, yy + h / 2, 36, '#fff', { weight: 900, italic: true, shadow: 3 }));
  }
};
function startSolo2() { startRace({ mode: 'solo' }); G.pauseUi = false; }

/* ---------- ഫലം ---------- */
S.results = function (c, W, H, dt) {
  if (G.mode === 'mp' && G.active && !G.paused) { Scr._acc = (Scr._acc || 0) + dt; let n = 0; while (Scr._acc >= STEP && n++ < 6) { stepRace(STEP, { left: false, right: false, accel: false, brake: true }); Scr._acc -= STEP; } }
  Demo.update(dt); Demo.draw(c, W, H); dim(c, W, H, 0.68);
  const r = G.result || { rank: 1, coins: 0, gems: 0, time: 0 };
  const px = W / 2 - 400, pw = 800;
  txt(c, r.rank === 1 ? 'YOU WON!' : 'YOU FINISHED ' + ordinal(r.rank).toUpperCase(), W / 2, 62, 54, r.rank === 1 ? '#ffe34d' : '#fff', { weight: 900, italic: true, stroke: '#1a0a40', sw: 10 });
  panel(c, px, 110, pw, 400, 18, 'dark');
  const list = G.order.slice(0, 8);
  list.forEach((p, i) => {
    const y = 126 + i * 46, me = p === G.me;
    c.fillStyle = me ? 'rgba(255,226,26,.95)' : (i % 2 ? 'rgba(40,60,140,.3)' : 'rgba(40,60,140,.15)'); rr(c, px + 14, y, pw - 28, 40, 8); c.fill();
    txt(c, String(i + 1), px + 44, y + 21, 24, me ? '#222' : '#ffd60a', { weight: 900 });
    c.fillStyle = p.color; c.beginPath(); c.arc(px + 90, y + 20, 11, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
    txt(c, p.name, px + 116, y + 21, 24, me ? '#1a1a1a' : '#fff', { weight: 800, align: 'left' });
    txt(c, p.finished ? fmtTime(p.fTime) : 'Racing…', px + pw - 36, y + 21, 24, me ? '#1a1a1a' : (p.finished ? '#fff' : '#8aa0e0'), { weight: 800, align: 'right' });
  });
  panel(c, px, 524, pw, 78, 16, 'dark');
  Icon.coin(c, px + 60, 563, 44); txt(c, '+' + fmtNum(r.coins), px + 100, 564, 36, '#ffe34d', { weight: 900, align: 'left' });
  if (r.gems) { Icon.gem(c, px + 300, 563, 40); txt(c, '+' + r.gems, px + 338, 564, 36, '#9be8ff', { weight: 900, align: 'left' }); }
  if (r.bestLap) txt(c, 'Best lap ' + fmtTime(r.bestLap), px + pw - 28, 564, 26, '#cfe0ff', { weight: 700, align: 'right' });
  const again = G.mode === 'solo';
  btn(c, 'again', px, 620, 390, 74, 18, 'green', () => { if (again) { startSolo2(); Scr.go('race', false); } else { G.active = false; if (Net.state === 'open') { Scr.stack = ['menu', 'multi']; Scr.cur = 'lobby'; Scr.t = 0; } else toMenu(); } },
    (c, x, y, w, h) => txt(c, again ? 'RACE AGAIN' : 'BACK TO LOBBY', x + w / 2, y + h / 2, 32, '#fff', { weight: 900, italic: true, shadow: 3 }));
  btn(c, 'tomenu', px + 410, 620, 390, 74, 18, 'blue', () => toMenu(), (c, x, y, w, h) => txt(c, 'MAIN MENU', x + w / 2, y + h / 2, 32, '#fff', { weight: 900, italic: true, shadow: 3 }));
};

/* ---------- കണക്ഷൻ ഓവർലേ ---------- */
function drawBusy(c, W, H) {
  dim(c, W, H, 0.7);
  c.save(); c.translate(W / 2, H / 2 - 40); c.strokeStyle = '#4fa3ff'; c.lineWidth = 10; c.lineCap = 'round';
  c.beginPath(); c.arc(0, 0, 36, Scr.t * 6, Scr.t * 6 + 4.2); c.stroke(); c.restore();
  txt(c, Net.busyMsg, W / 2, H / 2 + 50, 32, '#fff', { weight: 800 });
  btn(c, 'cancel', W / 2 - 110, H / 2 + 100, 220, 60, 16, 'red', () => Net.close(), (c, x, y, w, h) => txt(c, 'CANCEL', x + w / 2, y + h / 2, 26, '#fff', { weight: 900 }));
}

/* ---------- മെയിൻ ലൂപ്പ് ---------- */
let lastT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000)); lastT = now;
  Scr.t += dt;
  ctx.setTransform(PS, 0, 0, PS, 0, 0);
  ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  Ui.begin();
  const fn = S[Scr.cur] || S.menu;
  try { fn(ctx, LW, LH, dt); if (Net.busy) drawBusy(ctx, LW, LH); Toast.draw(ctx, LW, LH, dt); }
  catch (e) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#300'; ctx.fillRect(0, 0, 900, 60); ctx.fillStyle = '#fff'; ctx.font = '16px monospace'; ctx.fillText(String(e && e.message), 10, 30); window.__err = e; console.error(e); }
}
resize();
requestAnimationFrame(t => { lastT = t; frame(t); });

/* ഡീബഗ്: #menu, #race തുടങ്ങിയ ഹാഷ് ഉപയോഗിച്ച് നേരിട്ട് സ്ക്രീൻ തുറക്കാം (ബ്രൗസറിൽ പരിശോധിക്കാൻ) */
window.__debugGo = function (name) {
  while (Loading.step < Loading.steps.length) { Loading.steps[Loading.step](); Loading.step++; }
  Loading.ready = true; Scr.stack = [];
  if (name === 'race') { startSolo(); }
  else if (name === 'results') { startRace({ mode: 'solo' }); G.me.z = G.zBase + G.raceLen - 200; G.me.speed = MAXSPEED; Scr.cur = 'race'; }
  else if (name === 'lobby') { Net.state = 'open'; Net.you = 2; Net.hostId = 1; Net.code = '4827'; Net.players = [{ id: 1, name: 'Shadhil_CT', car: 0 }, { id: 2, name: Save.d.name, car: 1 }, { id: 3, name: 'Mallu_Boy', car: 2 }, { id: 4, name: 'SpeedKing', car: 3 }]; Scr.cur = 'lobby'; }
  else { Scr.cur = name; }
  Scr.t = 0;
};
