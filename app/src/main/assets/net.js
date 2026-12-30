'use strict';
/* ===== ഓൺലൈൻ മൾട്ടിപ്ലെയർ ക്ലയന്റ് (WebSocket) ===== */
const Net = {
  ws: null, state: 'idle',           // idle | connecting | open
  busy: false, busyMsg: '',
  you: 0, code: '', hostId: 0, players: [],
  onGo: null, onState: null, onFin: null, onLeft: null, onRoomClosed: null, onError: null, onLobby: null,
  pending: null, pingT: null, timeoutT: null, _gen: 0,

  normalize(u) {
    u = (u || '').trim(); if (!u) return '';
    if (/^wss?:\/\//i.test(u)) return u;
    if (/^https:\/\//i.test(u)) return 'wss://' + u.slice(8);
    if (/^http:\/\//i.test(u)) return 'ws://' + u.slice(7);
    if (/^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?(\/|$)/i.test(u)) return 'ws://' + u;
    return 'wss://' + u;
  },
  hasServer() { return !!this.normalize(Save.d.server); },

  /* സെർവറിലേക്ക് കണക്ട് ചെയ്യുന്നു; ശേഷം cb() വിളിക്കുന്നു */
  open(cb) {
    const url = this.normalize(Save.d.server);
    if (!url) { Toast.show('Server address not set (Settings > Server)'); return; }
    if (this.ws && this.state === 'open') { cb(); return; }
    this.close(true);
    const gen = ++this._gen;
    this.state = 'connecting'; this.busy = true; this.busyMsg = 'Connecting to server…';
    let ws;
    try { ws = new WebSocket(url); } catch (e) { this.fail('Invalid server address'); return; }
    this.ws = ws;
    this.timeoutT = setTimeout(() => { if (gen === this._gen && this.state === 'connecting') this.fail('Could not connect (timeout)'); }, 60000);
    this.slowT = setTimeout(() => { if (gen === this._gen && this.state === 'connecting') this.busyMsg = 'Waking up server… please wait'; }, 5000);
    ws.onopen = () => {
      if (gen !== this._gen) return;
      clearTimeout(this.timeoutT); clearTimeout(this.slowT);
      this.state = 'open'; this.busy = false;
      this.pingT = setInterval(() => this.send({ t: 'ping' }), 20000);
      cb();
    };
    ws.onmessage = ev => { if (gen === this._gen) { try { this.handle(JSON.parse(ev.data)); } catch (e) { } } };
    ws.onerror = () => { };
    ws.onclose = () => {
      if (gen !== this._gen) return;
      const was = this.state;
      this.cleanup();
      if (was === 'connecting') this.fail('Could not connect to server');
      else { this.busy = false; if (this.onRoomClosed) this.onRoomClosed('Disconnected from server'); }
    };
  },
  fail(msg) { this.cleanup(); this.busy = false; Toast.show(msg, 3500); },
  cleanup() {
    clearTimeout(this.timeoutT); clearTimeout(this.slowT); clearInterval(this.pingT);
    this.state = 'idle'; this.ws = null; this.code = ''; this.players = []; this.hostId = 0;
  },
  close(silent) {
    this._gen++;
    const ws = this.ws;
    this.cleanup(); this.busy = false;
    try { if (ws) ws.close(); } catch (e) { }
  },
  send(o) { if (this.ws && this.state === 'open') { try { this.ws.send(JSON.stringify(o)); } catch (e) { } } },

  create() { this.open(() => { this.busy = true; this.busyMsg = 'Creating room…'; this.send({ t: 'create', name: Save.d.name, car: Save.d.car }); }); },
  join(code) { this.open(() => { this.busy = true; this.busyMsg = 'Joining room…'; this.send({ t: 'join', code: code, name: Save.d.name, car: Save.d.car }); }); },
  leave() { this.send({ t: 'leave' }); this.close(); },
  start() { this.send({ t: 'start' }); },
  isHost() { return this.you && this.you === this.hostId; },

  handle(m) {
    switch (m.t) {
      case 'created': case 'joined':
        this.busy = false; this.you = m.you; this.code = m.code; this.hostId = m.host; this.players = m.players;
        Scr.go('lobby'); Snd.ok(); break;
      case 'players':
        this.players = m.players; this.hostId = m.host; break;
      case 'err':
        this.busy = false; Snd.err(); Toast.show(m.msg || 'Error', 3500);
        if (m.fatal) this.close(); break;
      case 'go': if (this.onGo) this.onGo(m); break;
      case 's': if (this.onState) this.onState(m); break;
      case 'fin': if (this.onFin) this.onFin(m); break;
      case 'left': if (this.onLeft) this.onLeft(m); break;
      case 'lobby': if (this.onLobby) this.onLobby(m); break;
      case 'pong': break;
    }
  }
};

/* ചെറിയ അറിയിപ്പ് (Toast) */
const Toast = {
  msg: '', t: 0,
  show(m, ms) { this.msg = m; this.t = (ms || 2500) / 1000; },
  draw(c, W, H, dt) {
    if (this.t <= 0) return;
    this.t -= dt;
    const a = clamp(this.t * 3, 0, 1);
    c.globalAlpha = a; c.font = '700 26px ' + FONT;
    const w = Math.min(W - 80, c.measureText(this.msg).width + 70);
    c.fillStyle = 'rgba(10,14,30,0.92)'; rr(c, W / 2 - w / 2, H - 120, w, 58, 29); c.fill();
    c.strokeStyle = '#4fa3ff'; c.lineWidth = 2; c.stroke();
    txt(c, this.msg, W / 2, H - 91, 26, '#fff', { weight: 700 });
    c.globalAlpha = 1;
  }
};
