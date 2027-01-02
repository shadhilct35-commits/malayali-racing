'use strict';
/* ===== പൊതു സഹായ ഫങ്ഷനുകൾ, സേവ് ഡാറ്റ, ശബ്ദം ===== */
const TAU = Math.PI * 2;
const LH = 720;            // ലോജിക്കൽ ഉയരം (വീതി ഫോണിന് അനുസരിച്ച് മാറും)
let LW = 1280;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const rndi = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const mod = (a, n) => ((a % n) + n) % n;
const FONT = '"Noto Sans Malayalam","Noto Sans","Roboto","Segoe UI",system-ui,sans-serif';

function hex(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
function mixc(a, b, t) {
  return 'rgb(' + ((a[0] + (b[0] - a[0]) * t) | 0) + ',' + ((a[1] + (b[1] - a[1]) * t) | 0) + ',' + ((a[2] + (b[2] - a[2]) * t) | 0) + ')';
}
function shade(col, f) { // f: -1 (കറുപ്പ്) .. 1 (വെളുപ്പ്)
  const h = hex(col), t = f < 0 ? 0 : 255, p = Math.abs(f);
  return 'rgb(' + ((h[0] + (t - h[0]) * p) | 0) + ',' + ((h[1] + (t - h[1]) * p) | 0) + ',' + ((h[2] + (t - h[2]) * p) | 0) + ')';
}
function fmtTime(s) {
  if (s == null || !isFinite(s)) return '--:--.--';
  const m = Math.floor(s / 60), r = s - m * 60;
  return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r.toFixed(2);
}
function fmtNum(n) { return String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

const CARS = [
  { name: 'Chuvappan Red', color: '#e32230', price: 0 },
  { name: 'Kayal Blue', color: '#1f6fe5', price: 3000 },
  { name: 'Kadum Yellow', color: '#f2c21b', price: 3000 },
  { name: 'Pachila Green', color: '#17a34a', price: 5000 },
  { name: 'Pearl White', color: '#e9edf5', price: 5000 },
  { name: 'Night Black', color: '#2a2d36', price: 8000 },
  { name: 'Orange Blaze', color: '#ff7a12', price: 6000, style: 1 },
  { name: 'Turk GT', color: '#3ec9c8', price: 8000, style: 2 },
  { name: 'White Falcon', color: '#eef1f6', price: 10000, style: 3 },
  { name: 'Red Wedge', color: '#c4151c', price: 12000, style: 4 },
  { name: 'Snow Coupe', color: '#f3f5f9', price: 15000, style: 5 },
  { name: 'Night Hyper', color: '#161d3a', price: 20000, style: 6 }
];
const BOT_COLORS = ['#1f6fe5', '#f2c21b', '#17a34a', '#e9edf5', '#ff7a1a', '#7c3aed', '#06b6d4', '#e32230'];
const BOT_NAMES = ['RacerFaisal', 'SpeedKing', 'Mallu_Boy', 'KochiRider', 'Thrissur_Thug', 'Calicut_Drift',
  'Munnar_Mist', 'TVM_Racer', 'Alappuzha_Ace', 'Kuttanadan', 'Nadan_Racer', 'Kerala_King'];

/* ----- സേവ് ഡാറ്റ ----- */
const Save = {
  KEY: 'malayali_racing_v1', d: null,
  def() {
    return {
      coins: 2500, gems: 50, name: 'Racer' + rndi(100, 999), avatar: '', car: 0, owned: [0],
      sfx: true, music: true, vib: true, gfx: 1, server: '', best: [], races: 0, wins: 0,
      daily: { last: '', streak: 0 }
    };
  },
  load() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(this.KEY) || 'null'); } catch (e) { }
    this.d = Object.assign(this.def(), d || {});
    if (!this.d.server && window.GAME_SERVER) this.d.server = window.GAME_SERVER;
  },
  save() { try { localStorage.setItem(this.KEY, JSON.stringify(this.d)); } catch (e) { } }
};
Save.load();

/* ----- ശബ്ദം (WebAudio, ഫയലുകൾ ആവശ്യമില്ല) ----- */
const Snd = {
  ctx: null, sfxG: null, musG: null, eng: null, eng2: null, engG: null, engF: null, noiseBuf: null,
  init() {
    if (this.ctx) { this.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      const c = this.ctx = new AC();
      this.sfxG = c.createGain(); this.sfxG.gain.value = 0.9; this.sfxG.connect(c.destination);
      this.musG = c.createGain(); this.musG.gain.value = 0.17; this.musG.connect(c.destination);
      const o = c.createOscillator(); o.type = 'sawtooth';
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700;
      const g = c.createGain(); g.gain.value = 0;
      o.connect(f); f.connect(g); g.connect(this.sfxG); o.start();
      const o2 = c.createOscillator(); o2.type = 'square'; const g2 = c.createGain(); g2.gain.value = 0.3;
      o2.connect(g2); g2.connect(f); o2.start();
      this.eng = o; this.eng2 = o2; this.engG = g; this.engF = f;
      const nb = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate), d = nb.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = nb;
      this.startMusic();
    } catch (e) { }
  },
  resume() { try { if (this.ctx && this.ctx.state !== 'running') this.ctx.resume(); } catch (e) { } },
  suspend() { try { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend(); } catch (e) { } },
  tone(f, d, type, v, slide) {
    if (!this.ctx || !Save.d.sfx) return;
    const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
    g.gain.setValueAtTime(v || 0.15, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(this.sfxG); o.start(t); o.stop(t + d + 0.03);
  },
  noise(d, v, freq) {
    if (!this.ctx || !Save.d.sfx || !this.noiseBuf) return;
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
    s.buffer = this.noiseBuf; f.type = 'lowpass'; f.frequency.value = freq || 800;
    g.gain.setValueAtTime(v || 0.3, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f); f.connect(g); g.connect(this.sfxG); s.start(t); s.stop(t + d);
  },
  click() { this.tone(720, 0.06, 'square', 0.07); },
  ok() { this.tone(520, 0.08, 'square', 0.09); setTimeout(() => this.tone(780, 0.12, 'square', 0.09), 70); },
  err() { this.tone(200, 0.18, 'sawtooth', 0.1, 120); },
  count() { this.tone(520, 0.2, 'square', 0.14); },
  go() { this.tone(1040, 0.55, 'square', 0.16); },
  crash() { this.noise(0.35, 0.5, 600); this.tone(90, 0.25, 'sawtooth', 0.2, 40); },
  coin() { this.tone(1200, 0.07, 'square', 0.08); setTimeout(() => this.tone(1600, 0.12, 'square', 0.08), 60); },
  engine(pct, on) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, vol = (on && Save.d.sfx) ? 0.07 + 0.07 * pct : 0;
    this.engG.gain.setTargetAtTime(vol, t, 0.06);
    const gear = Math.floor(pct * 5), gp = (pct * 5) % 1, f = 46 + gp * 55 + pct * 80 + gear * 9;
    this.eng.frequency.setTargetAtTime(f, t, 0.05);
    this.eng2.frequency.setTargetAtTime(f * 0.5, t, 0.05);
    this.engF.frequency.setTargetAtTime(450 + pct * 1100, t, 0.08);
  },
  /* ലളിതമായ ബീറ്റ്: കിക്ക്, ഹാറ്റ്, ബാസ്, ലീഡ് */
  startMusic() {
    const c = this.ctx, bpm = 116, sd = 60 / bpm / 4;
    let next = c.currentTime + 0.15, step = 0;
    const bass = [0, 0, 7, 0, 5, 0, 7, 0, 3, 3, 10, 3, 5, 5, 7, 5];
    const lead = [12, -1, 15, -1, 19, -1, 15, 12, 10, -1, 14, -1, 17, -1, 14, 10];
    const hz = s => 110 * Math.pow(2, s / 12);
    const note = (f, t, d, type, v, dest) => {
      const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + 0.02);
    };
    setInterval(() => {
      if (!Save.d.music || c.state !== 'running') { next = c.currentTime + 0.1; return; }
      while (next < c.currentTime + 0.25) {
        const s = step % 16;
        if (s % 4 === 0) { // കിക്ക്
          const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(140, next);
          o.frequency.exponentialRampToValueAtTime(40, next + 0.15);
          g.gain.setValueAtTime(0.9, next); g.gain.exponentialRampToValueAtTime(0.0001, next + 0.18);
          o.connect(g); g.connect(this.musG); o.start(next); o.stop(next + 0.2);
        }
        if (s % 4 === 2 && this.noiseBuf) { // ഹാറ്റ്
          const n = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
          n.buffer = this.noiseBuf; f.type = 'highpass'; f.frequency.value = 6000;
          g.gain.setValueAtTime(0.25, next); g.gain.exponentialRampToValueAtTime(0.0001, next + 0.05);
          n.connect(f); f.connect(g); g.connect(this.musG); n.start(next); n.stop(next + 0.06);
        }
        note(hz(bass[s]) / 2, next, sd * 1.7, 'sawtooth', 0.3, this.musG);
        if (lead[s] >= 0) note(hz(lead[s]), next, sd * 1.6, 'triangle', 0.2, this.musG);
        next += sd; step++;
      }
    }, 50);
  }
};

function vibrate(ms) {
  if (!Save.d.vib) return;
  try { if (window.Android && Android.vibrate) Android.vibrate(ms); else if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { }
}
