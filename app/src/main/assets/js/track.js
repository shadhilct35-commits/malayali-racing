'use strict';
/* ===== ട്രാക്ക് നിർമ്മാണവും സ്യൂഡോ-3D റോഡ് റെൻഡറിംഗും ===== */
const T = {
  segLen: 200, roadW: 2000, lanes: 3, camH: 1000, fov: 100, drawDist: 110, rumbleLen: 3,
  segs: [], len: 0, camDepth: 1, playerZ: 1, carW: 540, PW: 1280, _used: []
};
T.camDepth = 1 / Math.tan((T.fov / 2) * Math.PI / 180);
T.playerZ = T.camH * T.camDepth;

const COL = {
  L: { road: hex('#4d515f'), grass: hex('#2f9a45'), water: hex('#2394c2'), rumble: hex('#e03030'), lane: hex('#dfe3ee') },
  D: { road: hex('#474b58'), grass: hex('#298b3d'), water: hex('#1c87b4'), rumble: hex('#f3f3f3'), lane: null }
};
const FOGC = hex('#b0709a');
const ROAD_LEN = { SHORT: 25, MEDIUM: 50, LONG: 100 };
const HILL = { NONE: 0, LOW: 20, MEDIUM: 40, HIGH: 60 };
const CURVE = { NONE: 0, EASY: 2, MEDIUM: 4, HARD: 6 };

function lastY() { return T.segs.length ? T.segs[T.segs.length - 1].p2.world.y : 0; }
function addSeg(curve, y) {
  const n = T.segs.length;
  T.segs.push({
    index: n, p1: { world: { y: lastY(), z: n * T.segLen }, camera: {}, screen: {} },
    p2: { world: { y: y, z: (n + 1) * T.segLen }, camera: {}, screen: {} },
    curve: curve, sprites: [], cars: [], dark: Math.floor(n / T.rumbleLen) % 2, sea: false, start: n < 4, clip: 0
  });
}
const easeIn = (a, b, p) => a + (b - a) * Math.pow(p, 2);
const easeOut = (a, b, p) => a + (b - a) * (1 - Math.pow(1 - p, 2));
const easeInOut = (a, b, p) => a + (b - a) * ((-Math.cos(p * Math.PI) / 2) + 0.5);
function addRoad(enter, hold, leave, curve, y) {
  const startY = lastY(), endY = startY + (y || 0) * T.segLen, total = enter + hold + leave;
  for (let n = 0; n < enter; n++) addSeg(easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total));
  for (let n = 0; n < hold; n++) addSeg(curve, easeInOut(startY, endY, (enter + n) / total));
  for (let n = 0; n < leave; n++) addSeg(easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
}
const addStraight = n => addRoad(n || ROAD_LEN.MEDIUM, n || ROAD_LEN.MEDIUM, n || ROAD_LEN.MEDIUM, 0, 0);
const addHill = (n, h) => addRoad(n || ROAD_LEN.MEDIUM, n || ROAD_LEN.MEDIUM, n || ROAD_LEN.MEDIUM, 0, h || HILL.MEDIUM);
const addCurve = (n, c, h) => addRoad(n || ROAD_LEN.MEDIUM, n || ROAD_LEN.MEDIUM, n || ROAD_LEN.MEDIUM, c || CURVE.MEDIUM, h || 0);
function addLowRollingHills(n, h) {
  n = n || ROAD_LEN.SHORT; h = h || HILL.LOW;
  addRoad(n, n, n, 0, h / 2); addRoad(n, n, n, 0, -h); addRoad(n, n, n, CURVE.EASY, h);
  addRoad(n, n, n, 0, 0); addRoad(n, n, n, -CURVE.EASY, h / 2); addRoad(n, n, n, 0, 0);
}
function addSCurves() {
  const m = ROAD_LEN.MEDIUM;
  addRoad(m, m, m, -CURVE.EASY, HILL.NONE); addRoad(m, m, m, CURVE.MEDIUM, HILL.MEDIUM);
  addRoad(m, m, m, CURVE.EASY, -HILL.LOW); addRoad(m, m, m, -CURVE.EASY, HILL.MEDIUM);
  addRoad(m, m, m, -CURVE.MEDIUM, -HILL.MEDIUM);
}
function addDownhillToEnd(n) { n = n || 200; addRoad(n, n, n, -CURVE.EASY, -lastY() / T.segLen); }

function R32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function buildTrack() {
  T.segs = [];
  addStraight(ROAD_LEN.SHORT / 2);
  addHill(ROAD_LEN.SHORT, HILL.LOW);
  addLowRollingHills();
  addCurve(ROAD_LEN.MEDIUM, CURVE.MEDIUM, HILL.LOW);
  addLowRollingHills();
  addCurve(ROAD_LEN.LONG, CURVE.MEDIUM, HILL.MEDIUM);
  addStraight();
  addHill(ROAD_LEN.MEDIUM, HILL.HIGH);
  addSCurves();
  addCurve(ROAD_LEN.LONG, -CURVE.MEDIUM, HILL.NONE);
  addHill(ROAD_LEN.LONG, HILL.HIGH);
  addCurve(ROAD_LEN.LONG, CURVE.MEDIUM, -HILL.LOW);
  addHill(ROAD_LEN.LONG, -HILL.MEDIUM);
  addStraight();
  addSCurves();
  addCurve(ROAD_LEN.LONG, -CURVE.MEDIUM, HILL.NONE);
  addDownhillToEnd();
  const N = T.segs.length;
  T.len = N * T.segLen;
  // അവസാന ഭാഗം പൂർണ്ണമായും നിരപ്പാക്കി ലാപ്പ് ലൂപ്പ് ചെയ്യുന്നു
  for (let i = N - 6; i < N; i++) { T.segs[i].p2.world.y = 0; if (i + 1 < N) T.segs[i + 1].p1.world.y = 0; }
  // കടൽത്തീര ഭാഗങ്ങൾ (ഇടതുവശത്ത് കടൽ)
  const seaRanges = [[0.30, 0.47], [0.70, 0.9]];
  T.segs.forEach((s, i) => { const f = i / N; s.sea = seaRanges.some(r => f >= r[0] && f <= r[1]); });
  placeSprites();
}
function placeSprites() {
  const N = T.segs.length, r = R32(20260101);
  const add = (i, img, off, w, solid, hw) => { T.segs[i % N].sprites.push({ img, off, w, solid: !!solid, hw: hw || 0 }); };
  for (let i = 8; i < N - 8; i++) {
    const s = T.segs[i];
    if (i % 5 === 0) { add(i, Spr.palm[Math.floor(r() * 3)], 1.35 + r() * 1.3, 760 + r() * 240, true, 0.1); }
    if (i % 5 === 2 && !s.sea) { add(i, Spr.palm[Math.floor(r() * 3)], -(1.35 + r() * 1.3), 760 + r() * 240, true, 0.1); }
    if (i % 37 === 11) { add(i, Spr.house[Math.floor(r() * 5)], 3.0 + r() * 1.4, 2000 + r() * 500, true, 0.9); }
    if (i % 37 === 29 && !s.sea) { add(i, Spr.house[Math.floor(r() * 5)], -(3.0 + r() * 1.4), 2000 + r() * 500, true, 0.9); }
    if (i % 83 === 41) { add(i, Spr.board[Math.floor(r() * 4)], (r() > 0.5 ? 1 : -1) * 2.0, 1500, true, 0.6); }
    if (i % 9 === 4) { add(i, Spr.bush[Math.floor(r() * 2)], (r() > 0.5 ? 1 : -1) * (1.25 + r() * 0.5), 640, false, 0); }
    if (s.sea && i % 2 === 0) { add(i, Spr.post, -1.17, 150, true, 0.05); }
  }
  add(Math.floor(N * 0.58), Spr.light, 6.5, 1500, true, 0.8);
  add(Math.floor(N * 0.12), Spr.light, -7, 1300, false, 0);
}
function segAt(z) { return T.segs[Math.floor(mod(z, T.len) / T.segLen) % T.segs.length]; }

/* ---------- പ്രൊജക്ഷൻ ---------- */
function project(p, camX, camY, camZ, W, H) {
  p.camera.x = (p.world.x || 0) - camX; p.camera.y = p.world.y - camY; p.camera.z = p.world.z - camZ;
  const sc = T.camDepth / p.camera.z; p.screen.scale = sc;
  p.screen.x = Math.round(W / 2 + sc * p.camera.x * T.PW / 2);
  p.screen.y = Math.round(H / 2 - sc * p.camera.y * H / 2);
  p.screen.w = Math.round(sc * T.roadW * T.PW / 2);
}
function poly(c, x1, y1, x2, y2, x3, y3, x4, y4, col) {
  c.fillStyle = col; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.lineTo(x4, y4); c.closePath(); c.fill();
}
function drawSeg(c, W, H, s, fog) {
  const p1 = s.p1.screen, p2 = s.p2.screen, pal = s.dark ? COL.D : COL.L;
  const x1 = p1.x, y1 = p1.y + 1, w1 = p1.w, x2 = p2.x, y2 = p2.y, w2 = p2.w;
  c.fillStyle = mixc(pal.grass, FOGC, fog); c.fillRect(0, y2, W, y1 - y2);
  const r1 = w1 / Math.max(6, 2 * T.lanes), r2 = w2 / Math.max(6, 2 * T.lanes);
  if (s.sea) {
    poly(c, 0, y1, x1 - w1 - r1, y1, x2 - w2 - r2, y2, 0, y2, mixc(pal.water, FOGC, fog * 0.8));
  }
  const rc = mixc(pal.rumble, FOGC, fog);
  poly(c, x1 - w1 - r1, y1, x1 - w1, y1, x2 - w2, y2, x2 - w2 - r2, y2, rc);
  poly(c, x1 + w1 + r1, y1, x1 + w1, y1, x2 + w2, y2, x2 + w2 + r2, y2, rc);
  poly(c, x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2, mixc(pal.road, FOGC, fog));
  if (s.start) {
    const n = 14;
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n;
      poly(c, x1 - w1 + 2 * w1 * a, y1, x1 - w1 + 2 * w1 * b, y1, x2 - w2 + 2 * w2 * b, y2, x2 - w2 + 2 * w2 * a, y2,
        mixc((i + s.index) % 2 ? [20, 20, 24] : [245, 245, 245], FOGC, fog));
    }
  } else if (s.dark) {
    poly(c, x1 - w1 * 0.18, y1, x1 + w1 * 0.18, y1, x2 + w2 * 0.18, y2, x2 - w2 * 0.18, y2, 'rgba(255,170,120,0.07)');
  }
  if (pal.lane && !s.start) {
    const l1 = w1 / Math.max(32, 8 * T.lanes), l2 = w2 / Math.max(32, 8 * T.lanes);
    const lw1 = w1 * 2 / T.lanes, lw2 = w2 * 2 / T.lanes;
    let lx1 = x1 - w1 + lw1, lx2 = x2 - w2 + lw2;
    const lc = mixc(pal.lane, FOGC, fog);
    for (let l = 1; l < T.lanes; l++, lx1 += lw1, lx2 += lw2)
      poly(c, lx1 - l1 / 2, y1, lx1 + l1 / 2, y1, lx2 + l2 / 2, y2, lx2 - l2 / 2, y2, lc);
  }
}

/* ലോകം വരയ്ക്കുന്നു: pos = ക്യാമറ സ്ഥാനം, camXo = റോഡ് ഓഫ്സെറ്റ് (-1..1), cars = [{z,x,color,brake}] */
function renderWorld(c, W, H, pos, camXo, cars) {
  const N = T.segs.length, L = T.len;
  pos = mod(pos, L);
  const base = T.segs[Math.floor(pos / T.segLen) % N];
  const basePct = (pos % T.segLen) / T.segLen;
  const pz = pos + T.playerZ, ps = T.segs[Math.floor(mod(pz, L) / T.segLen) % N];
  const pPct = (mod(pz, L) % T.segLen) / T.segLen;
  const playerY = lerp(ps.p1.world.y, ps.p2.world.y, pPct);
  const camY = T.camH + playerY;
  for (const s of T._used) s.cars.length = 0;
  T._used.length = 0;
  for (const car of cars) { const s = T.segs[Math.floor(mod(car.z, L) / T.segLen) % N]; s.cars.push(car); T._used.push(s); }
  c.fillStyle = '#2a8c3e'; c.fillRect(0, H / 2, W, H / 2);
  let maxy = H, x = 0, dx = -(base.curve * basePct);
  const dd = T.drawDist;
  for (let n = 0; n < dd; n++) {
    const s = T.segs[(base.index + n) % N], looped = s.index < base.index;
    s.fogv = 1 - 1 / Math.exp(Math.pow(n / dd, 2) * 4.2);
    s.clip = maxy;
    project(s.p1, camXo * T.roadW - x, camY, pos - (looped ? L : 0), W, H);
    project(s.p2, camXo * T.roadW - x - dx, camY, pos - (looped ? L : 0), W, H);
    x += dx; dx += s.curve;
    if (s.p1.camera.z <= T.camDepth || s.p2.screen.y >= s.p1.screen.y || s.p2.screen.y >= maxy) continue;
    drawSeg(c, W, H, s, s.fogv);
    maxy = s.p1.screen.y;
  }
  for (let n = dd - 1; n > 0; n--) {
    const s = T.segs[(base.index + n) % N], fade = clamp((dd - n) / 22, 0, 1);
    if (s.p1.camera.z <= T.camDepth) continue;
    for (let i = 0; i < s.cars.length; i++) {
      const car = s.cars[i], pct = (mod(car.z, T.segLen)) / T.segLen;
      const sc = lerp(s.p1.screen.scale, s.p2.screen.scale, pct);
      const sx = lerp(s.p1.screen.x, s.p2.screen.x, pct) + sc * car.x * T.roadW * T.PW / 2;
      const sy = lerp(s.p1.screen.y, s.p2.screen.y, pct);
      const w = sc * T.carW * T.PW / 2;
      if (w < 3) continue;
      const clipped = s.clip < sy;
      if (clipped) { c.save(); c.beginPath(); c.rect(0, 0, W, s.clip); c.clip(); }
      c.globalAlpha = fade;
      drawCar(c, sx, sy, w, car.color, { brake: car.brake, spoiler: car.spoiler, plate: car.plate, style: car.style });
      c.globalAlpha = 1;
      if (clipped) c.restore();
    }
    for (let i = 0; i < s.sprites.length; i++) {
      const sp = s.sprites[i], sc = s.p1.screen.scale;
      const dw = sc * sp.w * T.PW / 2; if (dw < 3) continue;
      const dh = dw * sp.img.height / sp.img.width;
      const sx = s.p1.screen.x + sc * sp.off * T.roadW * T.PW / 2, sy = s.p1.screen.y;
      if (sx + dw / 2 < 0 || sx - dw / 2 > W) continue;
      const clipped = s.clip < sy;
      if (clipped) { c.save(); c.beginPath(); c.rect(0, 0, W, s.clip); c.clip(); }
      c.globalAlpha = fade;
      c.drawImage(sp.img, sx - dw / 2, sy - dh, dw, dh);
      c.globalAlpha = 1;
      if (clipped) c.restore();
    }
  }
  return { ps, playerY };
}

/* മിനിമാപ്പിനുള്ള അടഞ്ഞ ലൂപ്പ് രൂപം */
function loopPoint(t) { // t: 0..1
  const a = t * TAU;
  return { x: Math.cos(a) * 1.0 + 0.28 * Math.cos(3 * a + 0.6), y: Math.sin(a) * 0.62 + 0.2 * Math.sin(2 * a + 0.4) * Math.cos(a) };
}
