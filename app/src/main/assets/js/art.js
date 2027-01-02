'use strict';
/* ===== ചിത്രങ്ങൾ: കോഡ് കൊണ്ട് വരയ്ക്കുന്നു (ഇമേജ് ഫയലുകൾ ആവശ്യമില്ല) ===== */

function mk(w, h, fn) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d'); fn(c, w, h); return cv;
}
function rr(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function txt(c, s, x, y, size, fill, o) {
  o = o || {};
  c.font = (o.italic ? 'italic ' : '') + (o.weight || 800) + ' ' + size + 'px ' + FONT;
  c.textAlign = o.align || 'center'; c.textBaseline = o.base || 'middle';
  if (o.shadow) { c.fillStyle = 'rgba(0,0,0,.55)'; c.fillText(s, x + o.shadow, y + o.shadow); }
  if (o.stroke) { c.lineJoin = 'round'; c.lineWidth = o.sw || size * 0.14; c.strokeStyle = o.stroke; c.strokeText(s, x, y); }
  c.fillStyle = fill; c.fillText(s, x, y);
}

/* ---------- കാർ (പിന്നിൽ നിന്നുള്ള കാഴ്ച) ---------- */
function drawCar(c, cx, by, w, col, o) {
  o = o || {};
  if (o.style) return drawSuper(c, cx, by, w, col, o);
  const u = w, small = w < 70;
  c.save(); c.translate(cx, by); if (o.tilt) c.rotate(o.tilt);
  c.fillStyle = 'rgba(0,0,0,0.38)'; c.beginPath(); c.ellipse(0, 0, u * 0.57, u * 0.075, 0, 0, TAU); c.fill();
  if (o.glow) {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, u * 0.7);
    g.addColorStop(0, o.glow); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.save(); c.scale(1, 0.22); c.fillStyle = g; c.beginPath(); c.arc(0, 0, u * 0.7, 0, TAU); c.fill(); c.restore();
  }
  const dark = shade(col, -0.5), light = shade(col, 0.38);
  // ടയറുകൾ
  c.fillStyle = '#0b0b0e';
  rr(c, -u * 0.5, -u * 0.21, u * 0.17, u * 0.21, u * 0.03); c.fill();
  rr(c, u * 0.33, -u * 0.21, u * 0.17, u * 0.21, u * 0.03); c.fill();
  // താഴത്തെ ബമ്പർ
  c.fillStyle = dark; c.beginPath();
  c.moveTo(-u * 0.46, -u * 0.05); c.lineTo(u * 0.46, -u * 0.05); c.lineTo(u * 0.5, -u * 0.25); c.lineTo(-u * 0.5, -u * 0.25);
  c.closePath(); c.fill();
  // ബോഡി
  if (small) c.fillStyle = col; else {
    const g = c.createLinearGradient(0, -u * 0.46, 0, -u * 0.2); g.addColorStop(0, light); g.addColorStop(1, col); c.fillStyle = g;
  }
  c.beginPath(); c.moveTo(-u * 0.5, -u * 0.22); c.lineTo(u * 0.5, -u * 0.22); c.lineTo(u * 0.49, -u * 0.36);
  c.quadraticCurveTo(u * 0.46, -u * 0.45, u * 0.36, -u * 0.46); c.lineTo(-u * 0.36, -u * 0.46);
  c.quadraticCurveTo(-u * 0.46, -u * 0.45, -u * 0.49, -u * 0.36); c.closePath(); c.fill();
  // ക്യാബിൻ
  c.fillStyle = col; c.beginPath(); c.moveTo(-u * 0.36, -u * 0.45); c.lineTo(u * 0.36, -u * 0.45);
  c.lineTo(u * 0.27, -u * 0.65); c.lineTo(-u * 0.27, -u * 0.65); c.closePath(); c.fill();
  c.fillStyle = '#0c1020'; c.beginPath(); c.moveTo(-u * 0.31, -u * 0.47); c.lineTo(u * 0.31, -u * 0.47);
  c.lineTo(u * 0.235, -u * 0.615); c.lineTo(-u * 0.235, -u * 0.615); c.closePath(); c.fill();
  if (!small) {
    c.fillStyle = 'rgba(255,255,255,0.14)'; c.beginPath(); c.moveTo(-u * 0.2, -u * 0.47); c.lineTo(-u * 0.08, -u * 0.47);
    c.lineTo(-u * 0.03, -u * 0.615); c.lineTo(-u * 0.14, -u * 0.615); c.closePath(); c.fill();
  }
  // ടെയിൽ ലൈറ്റ്
  const lc = o.brake ? '#ff5a4d' : '#8e1616';
  c.fillStyle = o.brake ? 'rgba(255,40,40,0.55)' : 'rgba(120,20,20,0.35)';
  rr(c, -u * 0.5, -u * 0.44, u * 0.38, u * 0.16, u * 0.04); c.fill();
  rr(c, u * 0.12, -u * 0.44, u * 0.38, u * 0.16, u * 0.04); c.fill();
  c.fillStyle = lc;
  rr(c, -u * 0.47, -u * 0.41, u * 0.33, u * 0.075, u * 0.03); c.fill();
  rr(c, u * 0.14, -u * 0.41, u * 0.33, u * 0.075, u * 0.03); c.fill();
  // സ്പോയിലർ
  if (o.spoiler) {
    c.fillStyle = dark; c.fillRect(-u * 0.3, -u * 0.5, u * 0.03, u * 0.07); c.fillRect(u * 0.27, -u * 0.5, u * 0.03, u * 0.07);
    rr(c, -u * 0.52, -u * 0.55, u * 1.04, u * 0.05, u * 0.015); c.fill();
    c.fillStyle = col; c.fillRect(-u * 0.52, -u * 0.55, u * 1.04, u * 0.02);
  }
  // എക്സോസ്റ്റ്
  if (!small) {
    c.fillStyle = '#2a2a30'; c.strokeStyle = '#8a8a94'; c.lineWidth = Math.max(1, u * 0.01);
    c.beginPath(); c.arc(-u * 0.27, -u * 0.13, u * 0.045, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.arc(u * 0.27, -u * 0.13, u * 0.045, 0, TAU); c.fill(); c.stroke();
  }
  // നമ്പർ പ്ലേറ്റ്
  if (o.plate && u > 40) {
    c.fillStyle = '#f4f4f4'; rr(c, -u * 0.17, -u * 0.31, u * 0.34, u * 0.085, u * 0.012); c.fill();
    c.strokeStyle = '#333'; c.lineWidth = Math.max(1, u * 0.006); c.stroke();
    if (u > 130) { c.fillStyle = '#1b3fa8'; c.fillRect(-u * 0.165, -u * 0.305, u * 0.02, u * 0.075); txt(c, o.plate, u * 0.01, -u * 0.268, u * 0.052, '#1b3fa8', { weight: 800 }); }
  }
  c.restore();
}

/* ---------- ചെക്കേർഡ് ഫ്ലാഗ്, കിരീടം, ലോഗോ ---------- */
function drawFlag(c, x, y, ang, dir, t) {
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(dir, 1);
  c.fillStyle = '#d7dae2'; c.fillRect(-4, -90, 8, 250);
  c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -92, 8, 0, TAU); c.fill();
  const cw = 26, ch = 22;
  for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) {
    const w0 = Math.sin(t * 3 + i * 0.8) * 5, w1 = Math.sin(t * 3 + (i + 1) * 0.8) * 5;
    const x0 = 6 + i * cw, x1 = x0 + cw, y0 = -86 + j * ch;
    c.fillStyle = (i + j) % 2 ? '#111' : '#fff';
    c.beginPath(); c.moveTo(x0, y0 + w0); c.lineTo(x1, y0 + w1); c.lineTo(x1, y0 + ch + w1); c.lineTo(x0, y0 + ch + w0); c.closePath(); c.fill();
  }
  c.restore();
}
function drawCrown(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  const g = c.createLinearGradient(0, -30, 0, 20); g.addColorStop(0, '#fff3a0'); g.addColorStop(1, '#e49a10');
  c.fillStyle = g; c.strokeStyle = '#6b3d00'; c.lineWidth = 3; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(-34, 18); c.lineTo(-40, -22); c.lineTo(-18, -4); c.lineTo(0, -30); c.lineTo(18, -4); c.lineTo(40, -22); c.lineTo(34, 18); c.closePath();
  c.fill(); c.stroke();
  c.fillStyle = '#d02020'; c.beginPath(); c.arc(0, 4, 5, 0, TAU); c.fill();
  c.fillStyle = '#fff'; [-40, 0, 40].forEach((px, i) => { c.beginPath(); c.arc(px, i === 1 ? -32 : -24, 4.5, 0, TAU); c.fill(); });
  c.restore();
}
/* ലോഗോ: "മലയാളി / ONLINE GAMING / RACING GAME" */
function drawLogo(c, cx, cy, s, t) {
  t = t || 0;
  c.save(); c.translate(cx, cy); c.scale(s, s);
  drawFlag(c, -330, -10, -0.18, 1, t); drawFlag(c, 330, -10, 0.18, -1, t + 1);
  drawCrown(c, 5, -150, 1.0);
  const g = c.createLinearGradient(0, -130, 0, -20); g.addColorStop(0, '#fff176'); g.addColorStop(0.55, '#ffc107'); g.addColorStop(1, '#ff8f00');
  txt(c, 'മലയാളി', 0, -72, 124, g, { italic: true, weight: 900, stroke: '#2a1200', sw: 16, shadow: 6 });
  txt(c, 'മലയാളി', 0, -72, 124, g, { italic: true, weight: 900 });
  txt(c, 'ONLINE GAMING', 0, 16, 64, '#ffffff', { italic: true, weight: 900, stroke: '#0a1a3a', sw: 12, shadow: 4 });
  txt(c, 'RACING GAME', 0, 100, 98, '#ee1c25', { italic: true, weight: 900, stroke: '#ffffff', sw: 20 });
  txt(c, 'RACING GAME', 0, 100, 98, '#ee1c25', { italic: true, weight: 900, stroke: '#1a0505', sw: 6, shadow: 0 });
  c.restore();
}

/* ---------- ഐക്കണുകൾ ---------- */
const Icon = {
  person(c, x, y, s, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y - s * 0.28, s * 0.22, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x - s * 0.4, y + s * 0.42); c.quadraticCurveTo(x - s * 0.4, y + s * 0.02, x, y + s * 0.02); c.quadraticCurveTo(x + s * 0.4, y + s * 0.02, x + s * 0.4, y + s * 0.42); c.closePath(); c.fill(); },
  group(c, x, y, s, col) { this.person(c, x - s * 0.36, y + s * 0.06, s * 0.7, col); this.person(c, x + s * 0.36, y + s * 0.06, s * 0.7, col); this.person(c, x, y - s * 0.04, s * 0.85, col); },
  plus(c, x, y, s, col) { c.fillStyle = col; rr(c, x - s * 0.5, y - s * 0.12, s, s * 0.24, s * 0.06); c.fill(); rr(c, x - s * 0.12, y - s * 0.5, s * 0.24, s, s * 0.06); c.fill(); },
  back(c, x, y, s, col) { c.strokeStyle = col; c.lineWidth = s * 0.16; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x + s * 0.4, y); c.lineTo(x - s * 0.4, y); c.moveTo(x - s * 0.05, y - s * 0.38); c.lineTo(x - s * 0.42, y); c.lineTo(x - s * 0.05, y + s * 0.38); c.stroke(); },
  join(c, x, y, s, col) { c.strokeStyle = col; c.lineWidth = s * 0.12; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x + s * 0.05, y - s * 0.42); c.lineTo(x + s * 0.42, y - s * 0.42); c.lineTo(x + s * 0.42, y + s * 0.42); c.lineTo(x + s * 0.05, y + s * 0.42); c.stroke(); c.beginPath(); c.moveTo(x - s * 0.45, y); c.lineTo(x + s * 0.18, y); c.moveTo(x - s * 0.08, y - s * 0.28); c.lineTo(x + s * 0.2, y); c.lineTo(x - s * 0.08, y + s * 0.28); c.stroke(); },
  trophy(c, x, y, s, col) { c.fillStyle = col; c.beginPath(); c.moveTo(x - s * 0.3, y - s * 0.4); c.lineTo(x + s * 0.3, y - s * 0.4); c.quadraticCurveTo(x + s * 0.3, y + s * 0.15, x, y + s * 0.2); c.quadraticCurveTo(x - s * 0.3, y + s * 0.15, x - s * 0.3, y - s * 0.4); c.fill(); c.strokeStyle = col; c.lineWidth = s * 0.08; c.beginPath(); c.arc(x - s * 0.32, y - s * 0.22, s * 0.14, Math.PI * 0.5, Math.PI * 1.5); c.stroke(); c.beginPath(); c.arc(x + s * 0.32, y - s * 0.22, s * 0.14, -Math.PI * 0.5, Math.PI * 0.5); c.stroke(); c.fillRect(x - s * 0.05, y + s * 0.18, s * 0.1, s * 0.16); c.fillRect(x - s * 0.22, y + s * 0.32, s * 0.44, s * 0.09); },
  gift(c, x, y, s, col) { c.fillStyle = col; c.fillRect(x - s * 0.4, y - s * 0.12, s * 0.8, s * 0.5); c.fillRect(x - s * 0.45, y - s * 0.3, s * 0.9, s * 0.2); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x - s * 0.05, y - s * 0.3, s * 0.1, s * 0.68); c.strokeStyle = col; c.lineWidth = s * 0.07; c.beginPath(); c.arc(x - s * 0.13, y - s * 0.38, s * 0.12, 0, TAU); c.stroke(); c.beginPath(); c.arc(x + s * 0.13, y - s * 0.38, s * 0.12, 0, TAU); c.stroke(); },
  cart(c, x, y, s, col) { c.strokeStyle = col; c.fillStyle = col; c.lineWidth = s * 0.09; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - s * 0.48, y - s * 0.38); c.lineTo(x - s * 0.3, y - s * 0.38); c.lineTo(x - s * 0.15, y + s * 0.18); c.lineTo(x + s * 0.32, y + s * 0.18); c.lineTo(x + s * 0.42, y - s * 0.2); c.lineTo(x - s * 0.26, y - s * 0.2); c.stroke(); c.beginPath(); c.arc(x - s * 0.08, y + s * 0.36, s * 0.07, 0, TAU); c.fill(); c.beginPath(); c.arc(x + s * 0.26, y + s * 0.36, s * 0.07, 0, TAU); c.fill(); },
  gear(c, x, y, s, col) { c.fillStyle = col; for (let i = 0; i < 8; i++) { c.save(); c.translate(x, y); c.rotate(i * TAU / 8); c.fillRect(-s * 0.09, -s * 0.46, s * 0.18, s * 0.2); c.restore(); } c.beginPath(); c.arc(x, y, s * 0.33, 0, TAU); c.fill(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(x, y, s * 0.15, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; },
  power(c, x, y, s, col) { c.strokeStyle = col; c.lineWidth = s * 0.12; c.lineCap = 'round'; c.beginPath(); c.arc(x, y + s * 0.03, s * 0.33, -Math.PI * 0.32, Math.PI * 1.32 - Math.PI * 0.0, false); c.stroke(); c.beginPath(); c.moveTo(x, y - s * 0.42); c.lineTo(x, y - s * 0.05); c.stroke(); },
  share(c, x, y, s, col) { c.fillStyle = col; c.strokeStyle = col; c.lineWidth = s * 0.07; [[-0.28, 0], [0.28, -0.3], [0.28, 0.3]].forEach(p => { c.beginPath(); c.arc(x + p[0] * s, y + p[1] * s, s * 0.15, 0, TAU); c.fill(); }); c.beginPath(); c.moveTo(x - s * 0.28, y); c.lineTo(x + s * 0.28, y - s * 0.3); c.moveTo(x - s * 0.28, y); c.lineTo(x + s * 0.28, y + s * 0.3); c.stroke(); },
  flag(c, x, y, s, col) { c.fillStyle = col; c.fillRect(x - s * 0.4, y - s * 0.42, s * 0.07, s * 0.84); const cs = s * 0.18; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { c.fillStyle = (i + j) % 2 ? '#111' : '#fff'; c.fillRect(x - s * 0.33 + i * cs, y - s * 0.42 + j * cs, cs, cs); } },
  pause(c, x, y, s, col) { c.fillStyle = col; rr(c, x - s * 0.3, y - s * 0.36, s * 0.2, s * 0.72, s * 0.05); c.fill(); rr(c, x + s * 0.1, y - s * 0.36, s * 0.2, s * 0.72, s * 0.05); c.fill(); },
  coin(c, x, y, s) { const g = c.createRadialGradient(x - s * 0.15, y - s * 0.15, 1, x, y, s * 0.5); g.addColorStop(0, '#fff7b0'); g.addColorStop(1, '#f0a000'); c.fillStyle = g; c.beginPath(); c.arc(x, y, s * 0.5, 0, TAU); c.fill(); c.strokeStyle = '#a56200'; c.lineWidth = s * 0.07; c.stroke(); txt(c, '₹', x, y + s * 0.02, s * 0.55, '#8a5200', { weight: 900 }); },
  gem(c, x, y, s) { const g = c.createLinearGradient(x, y - s * 0.5, x, y + s * 0.5); g.addColorStop(0, '#9be8ff'); g.addColorStop(1, '#1a7cff'); c.fillStyle = g; c.beginPath(); c.moveTo(x - s * 0.5, y - s * 0.15); c.lineTo(x - s * 0.25, y - s * 0.5); c.lineTo(x + s * 0.25, y - s * 0.5); c.lineTo(x + s * 0.5, y - s * 0.15); c.lineTo(x, y + s * 0.5); c.closePath(); c.fill(); c.strokeStyle = '#fff'; c.globalAlpha = 0.6; c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(x - s * 0.5, y - s * 0.15); c.lineTo(x + s * 0.5, y - s * 0.15); c.moveTo(x - s * 0.25, y - s * 0.5); c.lineTo(x - s * 0.12, y - s * 0.15); c.lineTo(x, y + s * 0.5); c.moveTo(x + s * 0.25, y - s * 0.5); c.lineTo(x + s * 0.12, y - s * 0.15); c.lineTo(x, y + s * 0.5); c.stroke(); c.globalAlpha = 1; },
  crown(c, x, y, s) { drawCrown(c, x, y, s / 80); },
  stopwatch(c, x, y, s) { c.strokeStyle = '#ffc928'; c.lineWidth = s * 0.1; c.beginPath(); c.arc(x, y + s * 0.05, s * 0.36, 0, TAU); c.stroke(); c.fillStyle = '#ffc928'; c.fillRect(x - s * 0.08, y - s * 0.46, s * 0.16, s * 0.1); c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y + s * 0.05); c.lineTo(x + s * 0.16, y - s * 0.12); c.stroke(); },
  edit(c, x, y, s, col) { c.strokeStyle = col; c.lineWidth = s * 0.14; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - s * 0.3, y + s * 0.3); c.lineTo(x + s * 0.25, y - s * 0.25); c.stroke(); c.fillStyle = col; c.beginPath(); c.moveTo(x - s * 0.4, y + s * 0.42); c.lineTo(x - s * 0.36, y + s * 0.2); c.lineTo(x - s * 0.18, y + s * 0.38); c.closePath(); c.fill(); },
  chevrons(c, x, y, s, col) { c.strokeStyle = col; c.lineWidth = s * 0.12; c.lineCap = 'round'; c.lineJoin = 'round'; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x - s * 0.34, y + s * 0.02 - i * s * 0.26 + s * 0.2); c.lineTo(x, y - s * 0.2 - i * s * 0.26 + s * 0.2); c.lineTo(x + s * 0.34, y + s * 0.02 - i * s * 0.26 + s * 0.2); c.stroke(); } },
  disc(c, x, y, s, col) { c.strokeStyle = col; c.lineWidth = s * 0.08; c.beginPath(); c.arc(x, y, s * 0.4, 0, TAU); c.stroke(); c.beginPath(); c.arc(x, y, s * 0.12, 0, TAU); c.stroke(); for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(x + Math.cos(i * TAU / 6) * s * 0.25, y + Math.sin(i * TAU / 6) * s * 0.25, s * 0.045, 0, TAU); c.fillStyle = col; c.fill(); } }
};

/* ---------- റോഡ് സൈഡ് സ്പ്രൈറ്റുകൾ ---------- */
const Spr = { palm: [], house: [], board: [], light: null, bush: [], post: null, sky: null, far: null, near: null, clouds: null };

function palmSprite(v) {
  const lean = [30, -34, 12][v % 3];
  return mk(340, 580, (c, w, h) => {
    const bx = 170, by = h - 8, tx = bx + lean, ty = 190, cxp = bx - lean * 0.6, cyp = 380;
    for (let t = 0; t <= 1.0001; t += 0.012) {
      const x = (1 - t) * (1 - t) * bx + 2 * (1 - t) * t * cxp + t * t * tx, y = (1 - t) * (1 - t) * by + 2 * (1 - t) * t * cyp + t * t * ty;
      const r = 17 - 8 * t; c.fillStyle = (Math.floor(t * 40) % 2) ? '#7a5230' : '#8c6038';
      c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    }
    c.fillStyle = 'rgba(255,230,180,0.18)';
    for (let t = 0.05; t < 1; t += 0.012) { const x = (1 - t) * (1 - t) * bx + 2 * (1 - t) * t * cxp + t * t * tx - 5 * (1 - t), y = (1 - t) * (1 - t) * by + 2 * (1 - t) * t * cyp + t * t * ty; c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill(); }
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI + (k + 0.5) * Math.PI / 10 + (Math.sin(k * 7 + v) * 0.12), len = 120 + (k % 3) * 22 + v * 6;
      const ex = tx + Math.cos(a) * len, ey = ty + Math.sin(a) * len * 0.55 + len * 0.42;
      const mx = tx + Math.cos(a) * len * 0.55, my = ty + Math.sin(a) * len * 0.7 - 26;
      const nx = -Math.sin(a) * 15, ny = Math.cos(a) * 9;
      const g = c.createLinearGradient(tx, ty, ex, ey); g.addColorStop(0, '#3da535'); g.addColorStop(1, '#17641e');
      c.fillStyle = g; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(mx + nx, my + ny, ex, ey);
      c.quadraticCurveTo(mx - nx, my - ny, tx, ty); c.fill();
      c.strokeStyle = 'rgba(10,60,15,0.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(mx, my, ex, ey); c.stroke();
    }
    c.fillStyle = '#5a3a1a'; [[-9, 14], [9, 16], [0, 24]].forEach(p => { c.beginPath(); c.arc(tx + p[0], ty + p[1], 9, 0, TAU); c.fill(); });
  });
}
function houseSprite(v) {
  const walls = ['#f4d35e', '#8ecae6', '#f7a8b8', '#9be7a0', '#fff1d0'], wall = walls[v % walls.length];
  return mk(320, 340, (c, w, h) => {
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(160, h - 6, 150, 12, 0, 0, TAU); c.fill();
    c.fillStyle = wall; c.fillRect(34, 170, 252, 160);
    c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(34, 170, 252, 14);
    const rg = c.createLinearGradient(0, 80, 0, 180); rg.addColorStop(0, '#d9462a'); rg.addColorStop(1, '#8f2410');
    c.fillStyle = rg; c.beginPath(); c.moveTo(8, 182); c.lineTo(78, 80); c.lineTo(242, 80); c.lineTo(312, 182); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(60,10,0,0.45)'; c.lineWidth = 2;
    for (let i = 0; i < 6; i++) { const y = 92 + i * 15, in_ = i * 11; c.beginPath(); c.moveTo(78 - in_ * 0.9 + 6, y); c.lineTo(242 + in_ * 0.9 - 6, y); c.stroke(); }
    c.fillStyle = '#4a2a14'; rr(c, 134, 232, 52, 98, 6); c.fill();
    c.fillStyle = '#6b4120'; rr(c, 140, 238, 40, 40, 4); c.fill();
    [[58, 222], [226, 222]].forEach(p => { c.fillStyle = '#2b4a63'; c.fillRect(p[0], p[1], 38, 46); c.fillStyle = '#7a4a22'; c.fillRect(p[0] - 8, p[1], 8, 46); c.fillRect(p[0] + 38, p[1], 8, 46); c.fillStyle = 'rgba(255,230,150,0.7)'; c.fillRect(p[0] + 3, p[1] + 3, 32, 18); });
    c.fillStyle = '#e8e2d0'; c.fillRect(40, 318, 240, 12); [46, 150, 262].forEach(x => c.fillRect(x, 262, 10, 58));
  });
}
function boardSprite(v) {
  const L = [['MALAYALI', 'RACING'], ['KERALA', "GOD'S OWN"], ['മലയാളി', 'റേസിംഗ്'], ['RACE', 'TOGETHER']][v % 4];
  const cols = [['#ffd60a', '#ff3b30'], ['#ffffff', '#ffd60a'], ['#ffd60a', '#ffffff'], ['#ff8a00', '#ffffff']][v % 4];
  return mk(440, 330, (c, w, h) => {
    c.fillStyle = '#555a66'; c.fillRect(70, 190, 14, 130); c.fillRect(356, 190, 14, 130);
    const g = c.createLinearGradient(0, 30, 0, 200); g.addColorStop(0, '#142a66'); g.addColorStop(1, '#0a1233');
    c.fillStyle = g; rr(c, 14, 24, 412, 176, 14); c.fill(); c.strokeStyle = '#ffd60a'; c.lineWidth = 6; c.stroke();
    txt(c, L[0], 220, 80, 64, cols[0], { italic: true, weight: 900, stroke: '#000', sw: 8 });
    txt(c, L[1], 220, 150, 56, cols[1], { italic: true, weight: 900, stroke: '#000', sw: 8 });
    c.fillStyle = '#fffbd0'; for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(40 + i * 51, 14, 6, 0, TAU); c.fill(); }
  });
}
function lighthouseSprite() {
  return mk(180, 580, (c, w, h) => {
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(90, h - 6, 80, 9, 0, 0, TAU); c.fill();
    const top = 90, bot = h - 10;
    for (let i = 0; i < 7; i++) {
      const y0 = top + i * (bot - top) / 7, y1 = top + (i + 1) * (bot - top) / 7, w0 = 38 + (y0 - top) * 0.1, w1 = 38 + (y1 - top) * 0.1;
      c.fillStyle = i % 2 ? '#f4f4f4' : '#d62828'; c.beginPath(); c.moveTo(90 - w0, y0); c.lineTo(90 + w0, y0); c.lineTo(90 + w1, y1); c.lineTo(90 - w1, y1); c.closePath(); c.fill();
    }
    c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(90, top, 60, bot - top);
    c.fillStyle = '#2b2b33'; c.fillRect(44, top - 6, 92, 12);
    c.fillStyle = '#ffe680'; c.fillRect(60, top - 42, 60, 36); c.strokeStyle = '#2b2b33'; c.lineWidth = 4; c.strokeRect(60, top - 42, 60, 36);
    c.fillStyle = '#d62828'; c.beginPath(); c.moveTo(52, top - 42); c.lineTo(90, top - 76); c.lineTo(128, top - 42); c.closePath(); c.fill();
  });
}
function bushSprite(v) {
  return mk(280, 150, (c, w, h) => {
    const cols = ['#1f7a30', '#2c9a3c', '#17632a'];
    for (let i = 0; i < 9; i++) { c.fillStyle = cols[i % 3]; c.beginPath(); c.arc(40 + i * 25, h - 40 - (i % 2) * 18, 34 + (i % 3) * 6, 0, TAU); c.fill(); }
    const fc = v ? '#ffd60a' : '#e8242c';
    for (let i = 0; i < 9; i++) { c.fillStyle = fc; c.beginPath(); c.arc(30 + (i * 53) % 220, 50 + (i * 37) % 70, 7, 0, TAU); c.fill(); c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(30 + (i * 53) % 220, 50 + (i * 37) % 70, 2.5, 0, TAU); c.fill(); }
  });
}
function postSprite() {
  return mk(60, 110, (c, w, h) => {
    c.fillStyle = '#f2f2f2'; rr(c, 18, 20, 24, 88, 5); c.fill();
    c.fillStyle = '#e03030'; c.fillRect(18, 34, 24, 14); c.fillRect(18, 62, 24, 14);
    c.fillStyle = '#ffe14a'; c.beginPath(); c.arc(30, 16, 8, 0, TAU); c.fill();
  });
}

/* ---------- ആകാശം, കുന്നുകൾ, പശ്ചാത്തല ലെയറുകൾ ---------- */
const BGW = 2048;
function hillY(x, base, a, ph) { // BGW-ൽ ആവർത്തിക്കുന്ന (സീംലെസ്) ഉയരം
  let y = base;
  for (let i = 0; i < a.length; i++) y += a[i][0] * Math.sin(TAU * a[i][1] * x / BGW + ph + i * 1.7);
  return y;
}
function buildSky() {
  Spr.sky = mk(16, 360, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#2b1b66'); g.addColorStop(0.32, '#7a3f9c'); g.addColorStop(0.6, '#e5688a'); g.addColorStop(0.82, '#ff9a5a'); g.addColorStop(1, '#ffd07a');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  });
  Spr.clouds = mk(BGW, 220, (c, w, h) => {
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 14; i++) {
      const x = i * (BGW / 14) + r() * 60, y = 20 + r() * 130, sc = 0.6 + r() * 0.9;
      for (let k = 0; k < 6; k++) { c.fillStyle = 'rgba(255,150,170,' + (0.18 + r() * 0.12) + ')'; c.beginPath(); c.ellipse(x + k * 34 * sc, y + (k % 2) * 8 * sc, 70 * sc, 16 * sc, 0, 0, TAU); c.fill(); }
      c.fillStyle = 'rgba(255,210,160,0.18)'; c.beginPath(); c.ellipse(x + 80 * sc, y - 6, 120 * sc, 9 * sc, 0, 0, TAU); c.fill();
    }
  });
  Spr.far = mk(BGW, 300, (c, w, h) => {
    const g = c.createLinearGradient(0, 100, 0, h); g.addColorStop(0, '#6a4a8f'); g.addColorStop(1, '#8a5a96');
    c.fillStyle = g; c.beginPath(); c.moveTo(0, h);
    for (let x = 0; x <= BGW; x += 8) c.lineTo(x, hillY(x, 190, [[40, 3], [22, 7], [10, 17]], 0.4));
    c.lineTo(BGW, h); c.closePath(); c.fill();
    // നഗര സ്കൈലൈൻ (കൊച്ചി)
    let s = 99; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let x = 80; x < BGW - 120; x += 24 + r() * 38) {
      const bw = 20 + r() * 34, bh = 50 + r() * 110, y0 = hillY(x, 190, [[40, 3], [22, 7], [10, 17]], 0.4) + 6;
      c.fillStyle = '#4b3472'; c.fillRect(x, y0 - bh, bw, bh + 12);
      c.fillStyle = 'rgba(255,215,120,0.75)';
      for (let wy = y0 - bh + 8; wy < y0 - 4; wy += 11) for (let wx = x + 4; wx < x + bw - 5; wx += 9) if (r() > 0.55) c.fillRect(wx, wy, 4, 5);
    }
  });
  Spr.near = mk(BGW, 200, (c, w, h) => {
    c.fillStyle = '#1b5236'; c.beginPath(); c.moveTo(0, h);
    for (let x = 0; x <= BGW; x += 8) c.lineTo(x, hillY(x, 122, [[18, 4], [9, 11], [5, 23]], 2.1));
    c.lineTo(BGW, h); c.closePath(); c.fill();
    // ഈന്ത്/തെങ്ങ് സിലൗറ്റുകൾ
    let s = 31; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let x = 30; x < BGW - 30; x += 34 + r() * 60) {
      const by = hillY(x, 122, [[18, 4], [9, 11], [5, 23]], 2.1) + 6, th = 42 + r() * 38, lean = (r() - 0.5) * 18;
      c.strokeStyle = '#123a26'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, by); c.quadraticCurveTo(x + lean * 0.4, by - th * 0.5, x + lean, by - th); c.stroke();
      c.fillStyle = '#123a26';
      for (let k = 0; k < 7; k++) { const a = -Math.PI + (k + 0.5) * Math.PI / 7; c.beginPath(); c.moveTo(x + lean, by - th); c.quadraticCurveTo(x + lean + Math.cos(a) * 16, by - th + Math.sin(a) * 14 - 5, x + lean + Math.cos(a) * 28, by - th + Math.sin(a) * 10 + 12); c.quadraticCurveTo(x + lean + Math.cos(a) * 16, by - th + Math.sin(a) * 14 + 1, x + lean, by - th); c.fill(); }
    }
  });
}
function buildSprites() {
  for (let i = 0; i < 3; i++) Spr.palm.push(palmSprite(i));
  for (let i = 0; i < 5; i++) Spr.house.push(houseSprite(i));
  for (let i = 0; i < 4; i++) Spr.board.push(boardSprite(i));
  Spr.light = lighthouseSprite();
  Spr.bush.push(bushSprite(0)); Spr.bush.push(bushSprite(1));
  Spr.post = postSprite();
}

/* ---------- പശ്ചാത്തലം വരയ്ക്കൽ (ആകാശം, സൂര്യൻ, കടൽ, കുന്നുകൾ) ---------- */
function tile(c, img, off, y, W, h) {
  const x0 = -mod(off, BGW);
  for (let x = x0; x < W; x += BGW) c.drawImage(img, x, y, BGW, h || img.height);
}
function drawBackdrop(c, W, H, off, t) {
  const hor = H / 2;
  c.drawImage(Spr.sky, 0, 0, W, hor + 2);
  const sx = W * 0.62 - off * 0.05 % 40, sy = hor - 92;
  let g = c.createRadialGradient(sx, sy, 0, sx, sy, 330);
  g.addColorStop(0, 'rgba(255,240,170,0.95)'); g.addColorStop(0.1, 'rgba(255,200,110,0.7)'); g.addColorStop(0.4, 'rgba(255,130,90,0.22)'); g.addColorStop(1, 'rgba(255,100,90,0)');
  c.fillStyle = g; c.fillRect(sx - 330, sy - 330, 660, 660);
  c.fillStyle = '#fff6c8'; c.beginPath(); c.arc(sx, sy, 38, 0, TAU); c.fill();
  tile(c, Spr.clouds, off * 0.12, hor - 250, W, 200);
  tile(c, Spr.far, off * 0.3, hor - 292, W, 300);
  // കടൽ
  g = c.createLinearGradient(0, hor - 30, 0, hor + 1); g.addColorStop(0, '#f09a78'); g.addColorStop(0.45, '#3b88b0'); g.addColorStop(1, '#1b5f86');
  c.fillStyle = g; c.fillRect(0, hor - 30, W, 32);
  c.fillStyle = 'rgba(255,225,150,0.55)';
  for (let i = 0; i < 7; i++) { const y = hor - 27 + i * 4.2, hw = 40 + i * 12 + Math.sin(t * 2 + i) * 6; c.fillRect(sx - hw, y, hw * 2, 1.6); }
  tile(c, Spr.near, off * 0.7, hor - 196, W, 200);
}

/* ---------- ലോഡിംഗ്/മെനു കാർ ഷോകേസ് ---------- */
function drawSmoke(c, list) {
  for (const p of list) { c.globalAlpha = Math.max(0, p.life) * 0.55; c.fillStyle = p.col || '#e8e8f0'; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); }
  c.globalAlpha = 1;
}


/* ---------- സ്പോർട്സ് കാറുകൾ (style 1..6) - ബ്രേക്ക് അമർത്തിയാൽ മാത്രം ടെയിൽലൈറ്റ് കത്തും ---------- */
const SUPER = {
  1: { accent: '#1fae4a', wing: 'big', lights: 'round3', ex: 'single', roof: null },
  2: { accent: null, wing: 'big', lights: 'slim', ex: 'dual', roof: null },
  3: { accent: '#e0262f', wing: 'none', lights: 'slim', ex: 'diff', roof: null, grille: true },
  4: { accent: null, wing: 'wide', lights: 'hex', ex: 'quad1', roof: '#15161c', cover: true },
  5: { accent: null, wing: 'lip', lights: 'slim', ex: 'four', roof: '#15161c' },
  6: { accent: '#3aa0ff', wing: 'duck', lights: 'bar', ex: 'none', roof: null, cover: true, engine: true }
};
function drawSuper(c, cx, by, w, col, o) {
  const sp = SUPER[o.style] || SUPER[1], u = w, small = w < 70, on = !!o.brake;
  const dark = shade(col, -0.55), light = shade(col, 0.35), roofc = sp.roof || col;
  c.save(); c.translate(cx, by); if (o.tilt) c.rotate(o.tilt);
  c.fillStyle = 'rgba(0,0,0,0.38)'; c.beginPath(); c.ellipse(0, 0, u * 0.57, u * 0.075, 0, 0, TAU); c.fill();
  if (o.glow) {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, u * 0.7); g.addColorStop(0, o.glow); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.save(); c.scale(1, 0.22); c.fillStyle = g; c.beginPath(); c.arc(0, 0, u * 0.7, 0, TAU); c.fill(); c.restore();
  }
  // ടയറുകൾ
  c.fillStyle = '#0b0b0e';
  rr(c, -u * 0.52, -u * 0.22, u * 0.19, u * 0.22, u * 0.03); c.fill();
  rr(c, u * 0.33, -u * 0.22, u * 0.19, u * 0.22, u * 0.03); c.fill();
  // ഡിഫ്യൂസർ / താഴത്തെ ബമ്പർ
  c.fillStyle = '#121216'; c.beginPath();
  c.moveTo(-u * 0.45, -u * 0.04); c.lineTo(u * 0.45, -u * 0.04); c.lineTo(u * 0.5, -u * 0.24); c.lineTo(-u * 0.5, -u * 0.24); c.closePath(); c.fill();
  if (!small) { c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = Math.max(1, u * 0.006);
    for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * u * 0.1, -u * 0.05); c.lineTo(i * u * 0.105, -u * 0.2); c.stroke(); } }
  // ബോഡി
  if (small) c.fillStyle = col; else { const g = c.createLinearGradient(0, -u * 0.47, 0, -u * 0.2); g.addColorStop(0, light); g.addColorStop(1, col); c.fillStyle = g; }
  c.beginPath(); c.moveTo(-u * 0.52, -u * 0.2); c.lineTo(u * 0.52, -u * 0.2); c.lineTo(u * 0.5, -u * 0.36);
  c.quadraticCurveTo(u * 0.47, -u * 0.46, u * 0.36, -u * 0.47); c.lineTo(-u * 0.36, -u * 0.47);
  c.quadraticCurveTo(-u * 0.47, -u * 0.46, -u * 0.5, -u * 0.36); c.closePath(); c.fill();
  // ക്യാബിൻ
  c.fillStyle = roofc; c.beginPath(); c.moveTo(-u * 0.36, -u * 0.46); c.lineTo(u * 0.36, -u * 0.46);
  c.lineTo(u * 0.26, -u * 0.64); c.lineTo(-u * 0.26, -u * 0.64); c.closePath(); c.fill();
  c.fillStyle = '#0a0e1a'; c.beginPath(); c.moveTo(-u * 0.31, -u * 0.48); c.lineTo(u * 0.31, -u * 0.48);
  c.lineTo(u * 0.225, -u * 0.61); c.lineTo(-u * 0.225, -u * 0.61); c.closePath(); c.fill();
  if (sp.engine && !small) { c.fillStyle = '#d9641c'; rr(c, -u * 0.12, -u * 0.58, u * 0.24, u * 0.08, u * 0.01); c.fill(); }
  if (!small) { c.fillStyle = 'rgba(255,255,255,0.13)'; c.beginPath(); c.moveTo(-u * 0.2, -u * 0.48); c.lineTo(-u * 0.08, -u * 0.48); c.lineTo(-u * 0.03, -u * 0.61); c.lineTo(-u * 0.14, -u * 0.61); c.closePath(); c.fill(); }
  // അലങ്കാരം
  if (o.style === 1 && !small) { // പച്ച ജ്വാല
    c.fillStyle = sp.accent; c.beginPath(); c.moveTo(-u * 0.5, -u * 0.3); c.lineTo(-u * 0.32, -u * 0.38); c.lineTo(-u * 0.4, -u * 0.27); c.lineTo(-u * 0.26, -u * 0.31); c.lineTo(-u * 0.5, -u * 0.22); c.closePath(); c.fill();
  }
  if (o.style === 3) { c.fillStyle = sp.accent; c.fillRect(-u * 0.07, -u * 0.47, u * 0.05, u * 0.03); c.fillRect(u * 0.07, -u * 0.47, u * 0.05, u * 0.03); }
  if (sp.cover) { c.fillStyle = 'rgba(8,10,16,.85)'; c.beginPath(); c.moveTo(-u * 0.3, -u * 0.22); c.lineTo(u * 0.3, -u * 0.22); c.lineTo(u * 0.24, -u * 0.44); c.lineTo(-u * 0.24, -u * 0.44); c.closePath(); c.fill(); }
  if (sp.grille && !small) { c.fillStyle = '#17181d'; rr(c, -u * 0.3, -u * 0.3, u * 0.6, u * 0.09, u * 0.01); c.fill(); }
  // ടെയിൽലൈറ്റ്
  const lit = '#ff3b2f', off = o.style === 6 ? '#5a1212' : '#8a1a1a';
  c.fillStyle = on ? lit : off;
  if (on && !small) { c.shadowColor = '#ff2a1a'; c.shadowBlur = u * 0.07; }
  if (sp.lights === 'round3') {
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(s * (u * 0.2 + i * u * 0.085), -u * 0.37, u * 0.04, 0, TAU); c.fill(); }
  } else if (sp.lights === 'slim') {
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * u * 0.14, -u * 0.37); c.lineTo(s * u * 0.46, -u * 0.4); c.lineTo(s * u * 0.46, -u * 0.35); c.lineTo(s * u * 0.14, -u * 0.34); c.closePath(); c.fill(); }
  } else if (sp.lights === 'hex') {
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * u * 0.14, -u * 0.36); c.lineTo(s * u * 0.2, -u * 0.41); c.lineTo(s * u * 0.44, -u * 0.41); c.lineTo(s * u * 0.48, -u * 0.36); c.lineTo(s * u * 0.44, -u * 0.31); c.lineTo(s * u * 0.2, -u * 0.31); c.closePath(); c.fill(); }
  } else { // ഒറ്റ നീളൻ ബാർ
    rr(c, -u * 0.44, -u * 0.37, u * 0.88, u * 0.03, u * 0.012); c.fill();
    c.fillRect(-u * 0.44, -u * 0.37, u * 0.03, u * 0.07); c.fillRect(u * 0.41, -u * 0.37, u * 0.03, u * 0.07);
  }
  c.shadowBlur = 0;
  // വിംഗ്
  if (sp.wing !== 'none') {
    c.fillStyle = '#101116';
    if (sp.wing === 'big' || sp.wing === 'wide') {
      const ww = sp.wing === 'wide' ? 1.08 : 0.98;
      c.fillRect(-u * 0.3, -u * 0.52, u * 0.03, u * 0.08); c.fillRect(u * 0.27, -u * 0.52, u * 0.03, u * 0.08);
      rr(c, -u * ww / 2, -u * 0.6, u * ww, u * 0.07, u * 0.015); c.fill();
      c.fillStyle = col; c.fillRect(-u * ww / 2, -u * 0.6, u * ww, u * 0.022);
    } else if (sp.wing === 'duck') {
      rr(c, -u * 0.38, -u * 0.58, u * 0.76, u * 0.04, u * 0.015); c.fill();
    } else { rr(c, -u * 0.3, -u * 0.49, u * 0.6, u * 0.025, u * 0.01); c.fill(); }
  }
  // എക്സോസ്റ്റ്
  if (!small && sp.ex !== 'none') {
    const ring = (x, y, r) => { c.fillStyle = '#23232a'; c.strokeStyle = '#a3a3ae'; c.lineWidth = Math.max(1, u * 0.01); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke(); };
    if (sp.ex === 'single') ring(-u * 0.27, -u * 0.12, u * 0.04);
    else if (sp.ex === 'dual') { ring(-u * 0.07, -u * 0.12, u * 0.04); ring(u * 0.07, -u * 0.12, u * 0.04); }
    else if (sp.ex === 'diff') { ring(-u * 0.05, -u * 0.11, u * 0.025); ring(u * 0.05, -u * 0.11, u * 0.025); }
    else if (sp.ex === 'quad1') { ring(-u * 0.05, -u * 0.12, u * 0.03); ring(u * 0.05, -u * 0.12, u * 0.03); }
    else { ring(-u * 0.32, -u * 0.12, u * 0.028); ring(-u * 0.24, -u * 0.12, u * 0.028); ring(u * 0.24, -u * 0.12, u * 0.028); ring(u * 0.32, -u * 0.12, u * 0.028); }
  }
  // നമ്പർ പ്ലേറ്റ്
  if (o.plate && u > 40) {
    c.fillStyle = '#f4f4f4'; rr(c, -u * 0.15, -u * 0.26, u * 0.3, u * 0.07, u * 0.012); c.fill();
    c.strokeStyle = '#333'; c.lineWidth = Math.max(1, u * 0.006); c.stroke();
    if (u > 130) txt(c, o.plate, 0, -u * 0.225, u * 0.045, '#1b3fa8', { weight: 800 });
  }
  c.restore();
}
