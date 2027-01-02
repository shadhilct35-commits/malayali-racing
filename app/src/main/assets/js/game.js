'use strict';
/* ===== റേസ് ലോജിക്: ഫിസിക്സ്, AI എതിരാളികൾ (സോളോ), ഓൺലൈൻ കളിക്കാർ (മൾട്ടിപ്ലെയർ) ===== */
const STEP = 1 / 60;
const MAXSPEED = T.segLen / STEP;            // 12000
const ACCEL = MAXSPEED / 5, BRAKING = -MAXSPEED, DECEL = -MAXSPEED / 5, OFFDECEL = -MAXSPEED / 2, OFFLIMIT = MAXSPEED / 4;
const CAR_LEN = 420;

const G = {
  active: false, mode: 'solo', paused: false, state: 'idle', racers: [], byId: {}, me: null, order: [],
  t: 0, cd: 4, time: 0, laps: 2, raceLen: 0, zBase: 0, shake: 0, smoke: [], bgX: 0, finishAt: 0,
  netAcc: 0, lapStart: 0, lapTimes: [], bestLap: null, result: null, brakeOn: false, crashCd: 0, lastCount: 99, bounce: 0
};
const wrapDz = (a, b) => { let d = mod(a - b, T.len); if (d > T.len / 2) d -= T.len; return d; };
const dist = r => r.z - G.zBase;

function newRacer(o) {
  return {
    id: o.id || 0, name: o.name, color: o.color, z: 0, x: 0, speed: 0, finished: false, fTime: null,
    isMe: !!o.isMe, bot: !!o.bot, remote: !!o.remote, skill: o.skill || 1, lane: 0, brake: false, left: false, rank: 0,
    rd: 0, rx: 0, rv: 0, rt: 0, steer: 0, plate: 'MALAYALI', spoiler: true, lap: 1, style: o.style || 0
  };
}
function startRace(o) {
  G.mode = o.mode; G.laps = o.laps || 2; G.raceLen = G.laps * T.len; G.zBase = T.len * 20;
  G.racers = []; G.byId = {}; G.smoke = []; G.t = 0; G.cd = 4.2; G.lastCount = 99; G.state = 'countdown';
  G.paused = false; G.result = null; G.finishAt = 0; G.netAcc = 0; G.shake = 0; G.bgX = 0; G.lapStart = 0; G.lapTimes = []; G.bestLap = null;
  if (o.mode === 'solo') {
    const n = 8, mySlot = rndi(3, 6);
    const names = BOT_NAMES.slice().sort(() => Math.random() - 0.5);
    const cols = BOT_COLORS.filter(c => c !== CARS[Save.d.car].color).sort(() => Math.random() - 0.5);
    let bi = 0;
    for (let k = 0; k < n; k++) {
      let r;
      if (k === mySlot) r = newRacer({ id: 1, name: Save.d.name, color: CARS[Save.d.car].color, style: CARS[Save.d.car].style, isMe: true });
      else { r = newRacer({ id: 100 + k, name: names[bi], color: cols[bi % cols.length], bot: true, skill: rnd(0.8, 0.97) }); r.lane = rnd(-0.6, 0.6); bi++; }
      r.slot = k; G.racers.push(r);
    }
  } else {
    o.order.forEach((p, k) => {
      const r = newRacer({ id: p.id, name: p.name, color: CARS[clamp(p.car | 0, 0, CARS.length - 1)].color, style: CARS[clamp(p.car | 0, 0, CARS.length - 1)].style, isMe: p.id === Net.you, remote: p.id !== Net.you });
      r.slot = k; G.racers.push(r);
    });
  }
  G.racers.forEach(r => {
    const row = r.slot >> 1, col = r.slot & 1;
    r.z = G.zBase - 600 - row * 1100 - col * 380; r.x = col ? 0.5 : -0.5; r.rd = r.z - G.zBase; r.rx = r.x; r.speed = 0; r.rt = performance.now();
    G.byId[r.id] = r; if (r.isMe) G.me = r;
  });
  G.active = true; computeRanks();
}
function rankKey(r) { return r.finished ? 1e9 - r.fTime : dist(r); }
function computeRanks() {
  const arr = G.racers.filter(r => !r.left); arr.sort((a, b) => rankKey(b) - rankKey(a));
  arr.forEach((r, i) => r.rank = i + 1); G.order = arr;
}
function accelerate(v, a, dt) { return v + a * dt; }

function stepRace(dt, inp) {
  G.time += dt;
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 2.5);
  if (G.crashCd > 0) G.crashCd -= dt;
  const me = G.me;
  if (G.state === 'countdown') {
    G.cd -= dt;
    const n = Math.ceil(G.cd - 1);
    if (n !== G.lastCount && n >= 1 && n <= 3) { G.lastCount = n; Snd.count(); }
    if (G.cd <= 1) { G.state = 'racing'; G.t = 0; G.lapStart = 0; Snd.go(); vibrate(40); }
  } else if (G.state === 'racing') G.t += dt;
  const racing = G.state === 'racing' || G.state === 'finished';

  /* ----- എന്റെ കാർ ----- */
  const ps = segAt(me.z), sp = me.speed / MAXSPEED;
  G.brakeOn = false;
  if (racing) {
    const ctrl = G.state === 'finished' ? { left: false, right: false, accel: false, brake: true } : inp;
    const tgt = (ctrl.right ? 1 : 0) - (ctrl.left ? 1 : 0);
    me.steer += (tgt - me.steer) * Math.min(1, dt * 9);
    const dx = dt * 2 * sp;
    me.x += dx * me.steer;
    me.x -= dx * sp * ps.curve * 0.3;
    if (ctrl.accel) me.speed = accelerate(me.speed, ACCEL, dt);
    else if (ctrl.brake) { me.speed = accelerate(me.speed, BRAKING * (G.state === 'finished' ? 0.25 : 1), dt); G.brakeOn = me.speed > 100; }
    else me.speed = accelerate(me.speed, DECEL, dt);
    const off = (me.x < -1 || me.x > 1);
    if (off && me.speed > OFFLIMIT) me.speed = accelerate(me.speed, OFFDECEL, dt);
    me.x = clamp(me.x, -2.1, 2.1);
    me.speed = clamp(me.speed, 0, MAXSPEED);
    me.z += me.speed * dt;
    me.brake = G.brakeOn;
    // റോഡ് സൈഡ് വസ്തുക്കളുമായി കൂട്ടിയിടി
    if (G.state === 'racing' && me.speed > 600) {
      const s2 = segAt(me.z);
      for (const spr of s2.sprites) {
        if (!spr.solid) continue;
        if (Math.abs(me.x - spr.off) < spr.hw + 0.14) {
          me.speed = Math.min(me.speed, MAXSPEED * (spr.hw < 0.07 ? 0.4 : 0.14));
          me.x = spr.off - Math.sign(spr.off) * (spr.hw + 0.17);
          if (G.crashCd <= 0) { G.crashCd = 0.6; G.shake = 1; Snd.crash(); vibrate(60); }
          break;
        }
      }
    }
    // പുക, പൊടി
    const sp2 = me.speed / MAXSPEED;
    const skid = G.state === 'racing' && ((ctrl.brake && sp2 > 0.4) || (Math.abs(me.steer) > 0.5 && sp2 > 0.7 && Math.abs(ps.curve) >= 3));
    const dust = off && me.speed > 800;
    if (skid || dust) {
      for (let k = 0; k < 2; k++) G.smoke.push({ x: LW / 2 + (k ? 135 : -135) + rnd(-12, 12), y: LH - 52, vx: rnd(-30, 30), vy: rnd(-50, -15), r: rnd(10, 20), life: 1, col: dust ? '#c9b87c' : '#eceaf2' });
    }
    // ലാപ് ടൈം
    const d = dist(me), lap = clamp(Math.floor(Math.max(0, d) / T.len) + 1, 1, G.laps);
    if (lap > me.lap && G.state === 'racing') { const lt = G.t - G.lapStart; G.lapStart = G.t; G.lapTimes.push(lt); if (G.bestLap == null || lt < G.bestLap) G.bestLap = lt; Snd.ok(); }
    me.lap = lap;
    if (d >= G.raceLen && !me.finished) {
      me.finished = true; me.fTime = G.t; G.state = 'finished'; G.finishAt = G.time;
      const lt = G.t - G.lapStart; G.lapTimes.push(lt); if (G.bestLap == null || lt < G.bestLap) G.bestLap = lt;
      if (G.mode === 'mp') Net.send({ t: 'fin', time: +G.t.toFixed(3) });
      computeRanks(); finishRace();
    }
    G.bgX += ps.curve * sp2 * dt * 34;
  }
  Snd.engine(me.speed / MAXSPEED, G.active && !G.paused);

  /* ----- മറ്റ് കാറുകൾ ----- */
  const now = performance.now();
  for (const r of G.racers) {
    if (r.isMe || r.left) continue;
    if (r.bot) { if (racing) updateBot(r, dt); }
    else { // ഓൺലൈൻ കളിക്കാരൻ: ഇന്റർപോളേഷൻ
      const age = Math.min(0.4, (now - r.rt) / 1000), tz = G.zBase + r.rd + r.rv * age;
      r.z += (tz - r.z) * Math.min(1, dt * 9); r.x += (r.rx - r.x) * Math.min(1, dt * 8); r.speed = r.rv;
    }
    if (!r.finished && dist(r) >= G.raceLen) { r.finished = true; r.fTime = G.t - (dist(r) - G.raceLen) / Math.max(r.speed, 1000); }
  }
  // കാറുകൾ തമ്മിൽ കൂട്ടിയിടി
  if (racing && G.state === 'racing') {
    for (let i = 0; i < G.racers.length; i++) for (let j = 0; j < G.racers.length; j++) {
      if (i === j) continue;
      const a = G.racers[i], b = G.racers[j]; // a പിന്നിൽ, b മുന്നിൽ
      if (a.left || b.left || a.remote) continue;
      const dz = wrapDz(b.z, a.z);
      if (dz > 0 && dz < CAR_LEN && Math.abs(a.x - b.x) < 0.32 && a.speed > b.speed) {
        a.speed = Math.max(0, b.speed * 0.88); a.z = b.z - CAR_LEN;
        if (a.isMe && G.crashCd <= 0) { G.crashCd = 0.5; G.shake = 0.7; Snd.crash(); vibrate(40); }
      }
    }
  }
  computeRanks();
  for (const p of G.smoke) { p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * 26; p.life -= dt * 1.5; }
  G.smoke = G.smoke.filter(p => p.life > 0);
  G.bounce = Math.sin(G.time * 28) * (me.speed / MAXSPEED) * 1.6;

  // ഓൺലൈൻ: എന്റെ സ്ഥിതി അയയ്ക്കുന്നു
  if (G.mode === 'mp' && racing) {
    G.netAcc += dt;
    if (G.netAcc >= 0.07) { G.netAcc = 0; Net.send({ t: 's', d: +dist(me).toFixed(1), x: +me.x.toFixed(3), v: Math.round(me.speed), b: G.brakeOn ? 1 : 0 }); }
  }
  // റേസ് തീർന്ന് ഒരു കുറച്ച് സമയം കഴിഞ്ഞ് ഫലം കാണിക്കുന്നു
  if (G.state === 'finished' && G.time - G.finishAt > 2.4 && Scr.cur === 'race') Scr.go('results', false);
}

function updateBot(b, dt) {
  const seg = segAt(b.z), me = G.me;
  let tgt = MAXSPEED * b.skill * (1 - Math.min(0.28, Math.abs(seg.curve) * 0.022));
  const gap = dist(b) - dist(me);
  if (gap > 5000) tgt *= 0.93; else if (gap < -5000) tgt = Math.min(MAXSPEED * 0.99, tgt * 1.07);
  b.speed += (tgt - b.speed) * Math.min(1, dt * 0.9);
  let dir = 0;
  for (const o of G.racers) {
    if (o === b || o.left) continue;
    const dz = wrapDz(o.z, b.z);
    if (dz > 0 && dz < T.segLen * 16 && b.speed > o.speed * 0.97 && Math.abs(o.x - b.x) < 0.42) {
      dir = o.x > 0.45 ? -1 : o.x < -0.45 ? 1 : (b.x > o.x ? 1 : -1); break;
    }
  }
  if (dir) b.x += dir * dt * 0.95; else b.x += (b.lane - b.x) * dt * 0.7;
  b.x = clamp(b.x, -0.88, 0.88);
  b.z += b.speed * dt;
  b.brake = b.speed < tgt * 0.9;
}

/* ഫലം, സമ്മാനം സേവ് ചെയ്യുന്നു */
function finishRace() {
  const me = G.me, rank = me.rank, n = G.racers.length;
  const table = [1500, 1000, 700, 500, 400, 300, 250, 200];
  let coins = table[Math.min(rank - 1, table.length - 1)], gems = rank === 1 ? 5 : 0;
  if (G.mode === 'mp') { coins = Math.round(coins * 1.5); if (rank === 1) gems = 10; }
  if (G.mode === 'solo') { // ബാക്കി ബോട്ടുകളുടെ ഫിനിഷ് സമയം കണക്കാക്കുന്നു
    for (const r of G.racers) if (!r.finished) { r.finished = true; r.fTime = G.t + (G.raceLen - dist(r)) / Math.max(r.speed, MAXSPEED * 0.5); }
    computeRanks();
  }
  const d = Save.d; d.coins += coins; d.gems += gems; d.races = (d.races || 0) + 1; if (rank === 1) d.wins = (d.wins || 0) + 1;
  d.best = d.best || []; d.best.push({ t: +me.fTime.toFixed(2), rank, n, mode: G.mode, lap: G.bestLap ? +G.bestLap.toFixed(2) : null });
  d.best.sort((a, b) => a.t - b.t); d.best = d.best.slice(0, 10);
  Save.save();
  G.result = { rank, coins, gems, time: me.fTime, bestLap: G.bestLap };
  Snd.coin();
}

/* ---------- ഓൺലൈൻ സന്ദേശങ്ങൾ ---------- */
Net.onGo = m => { startRace({ mode: 'mp', order: m.order, laps: m.laps || 2 }); Scr.stack = ['menu', 'multi']; Scr.cur = 'race'; Scr.t = 0; };
Net.onState = m => { const r = G.byId[m.id]; if (r && !r.isMe) { r.rd = m.d; r.rx = m.x; r.rv = m.v; r.rt = performance.now(); r.brake = !!m.b; } };
Net.onFin = m => { const r = G.byId[m.id]; if (r && !r.isMe && !r.finished) { r.finished = true; r.fTime = m.time; } };
Net.onLeft = m => { const r = G.byId[m.id]; if (r && !r.isMe) { r.left = true; computeRanks(); Toast.show(r.name + ' left the race'); } };
Net.onRoomClosed = msg => {
  if (G.active && G.mode === 'mp') G.active = false;
  Toast.show(msg || 'Room closed', 3500);
  if (['lobby', 'race', 'results', 'pause'].indexOf(Scr.cur) >= 0) { Scr.stack = []; Scr.cur = 'multi'; Scr.stack.push('menu'); Scr.t = 0; }
};

/* ---------- റേസ് ലോകം വരയ്ക്കുന്നു ---------- */
function drawRaceWorld(c, W, H) {
  const me = G.me, pos = me.z - T.playerZ;
  c.save();
  if (G.shake > 0) c.translate(rnd(-1, 1) * G.shake * 9, rnd(-1, 1) * G.shake * 9);
  drawBackdrop(c, W, H, G.bgX, G.time);
  const cars = []; for (const r of G.racers) if (!r.isMe && !r.left) cars.push(r);
  renderWorld(c, W, H, pos, me.x, cars);
  const sp = me.speed / MAXSPEED;
  if (sp > 0.8) { // വേഗതയുടെ വരകൾ
    c.strokeStyle = 'rgba(255,255,255,' + ((sp - 0.8) * 0.5) + ')'; c.lineWidth = 2;
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + G.time * 0.3, r0 = H * 0.55 + (i * 37 % 40), r1 = r0 + 60 + sp * 60; c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * r0 * 1.6, H * 0.5 + Math.sin(a) * r0); c.lineTo(W / 2 + Math.cos(a) * r1 * 1.6, H * 0.5 + Math.sin(a) * r1); c.stroke(); }
  }
  drawSmoke(c, G.smoke);
  drawCar(c, W / 2, H - 52 + G.bounce, 340, me.color, { plate: 'MALAYALI', spoiler: true, style: me.style, brake: G.brakeOn, tilt: me.steer * 0.035, glow: 'rgba(80,140,255,0.35)' });
  c.restore();
}

/* ---------- മെനു പശ്ചാത്തലത്തിലെ ഓട്ടോ-ഡ്രൈവ് ഡെമോ ---------- */
const Demo = {
  pos: 0, cars: [], bgX: 0, t: 0,
  init() {
    this.pos = T.len * 20 + 1500; this.cars = [];
    const cols = ['#1f6fe5', '#f2c21b', '#17a34a', '#e9edf5', '#ff7a1a', '#7c3aed', '#e32230'];
    for (let i = 0; i < 7; i++) this.cars.push({ rd: 3000 + i * 3400, x: rnd(-0.7, 0.7), color: cols[i], v: rnd(6800, 9800), z: 0, plate: null, spoiler: true, brake: false });
  },
  update(dt) {
    this.t += dt; const cam = 8600 + Math.sin(this.t * 0.3) * 600;
    this.pos += cam * dt;
    const seg = segAt(this.pos + T.playerZ);
    this.bgX += seg.curve * 0.9 * dt * 34;
    for (const c of this.cars) {
      c.rd += (c.v - cam) * dt;
      if (c.rd < 900) { c.rd = 22000 + rnd(0, 2000); c.x = rnd(-0.7, 0.7); }
      if (c.rd > 26000) { c.rd = 1200; c.x = rnd(-0.7, 0.7); }
      c.z = this.pos + T.playerZ + c.rd;
    }
  },
  draw(c, W, H) {
    drawBackdrop(c, W, H, this.bgX, this.t);
    renderWorld(c, W, H, this.pos, Math.sin(this.t * 0.4) * 0.25, this.cars);
  }
};
