// Onyx Minigames: the part every game shares. Created by BlckPhantom
// It shows the panel, runs the clock, hands the mouse and keys to the game that
// is on, and tells the game's side of the resource how it ended. Nothing runs
// while no game is on.
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const stage = $('stage'), panel = $('panel'), view = $('view'), g = view.getContext('2d');
  const W = view.width, H = view.height;
  const C = { teal: '#2ee6c8', amber: '#ffb547', rose: '#ff5d7d', text: '#e9f3f1', muted: '#93a9a6', dim: 'rgba(147,169,166,.25)', ink: '#03110e' };
  const games = {};
  let run = null; // the game that is on
  let audio = null;

  const fit = () => {
    const s = Math.min(innerWidth / 1600, innerHeight / 900);
    stage.style.transform = `scale(${s}) translate(-50%, -50%)`;
  };
  addEventListener('resize', fit); fit();

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (n) => Math.floor(Math.random() * n);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function beep(freq, ms = 60, type = 'sine', vol = 0.06) {
    if (!run || run.silent) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const o = audio.createOscillator(), v = audio.createGain(), t = audio.currentTime;
      o.type = type; o.frequency.value = freq;
      v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
      o.connect(v).connect(audio.destination); o.start(t); o.stop(t + ms / 1000 + 0.02);
    } catch { /* no sound on this PC: the games work without it */ }
  }

  function pips(done, total, lives, maxLives) {
    let html = '';
    for (let i = 0; i < total; i++) html += `<i class="${i < done ? 'on' : ''}"></i>`;
    if (maxLives) {
      html += '<i style="visibility:hidden"></i>';
      for (let i = 0; i < maxLives; i++) html += `<i class="${i < lives ? 'life' : 'gone'}"></i>`;
    }
    if ($('pips').innerHTML !== html) $('pips').innerHTML = html;
  }

  function tell(success, reason) {
    const r = run; if (!r || r.told) return; r.told = true;
    fetch('/done', { method: 'POST', body: JSON.stringify({ id: r.id, success, reason, ms: Math.round(r.played * 1000) }) }).catch(() => {});
  }

  function end(success, reason) {
    const r = run; if (!r || r.over) return;
    r.over = true; r.success = success; r.reason = reason; r.left = 0.9;
    panel.className = success ? 'won' : 'lost';
    $('cardTitle').textContent = success ? 'Done' : (reason === 'time' ? 'Too slow' : reason === 'cancel' ? 'Left it' : 'Failed');
    $('cardText').textContent = success ? '' : (r.why || '');
    $('card').hidden = false;
    if (success) { beep(660, 90, 'triangle'); setTimeout(() => beep(990, 160, 'triangle'), 90); } else beep(140, 320, 'sawtooth', 0.05);
    tell(success, reason);
  }

  function close() {
    run = null; stage.hidden = true; panel.className = ''; $('card').hidden = true;
  }

  function frame(at) {
    const r = run; if (!r) return;
    const dt = Math.min(0.05, (at - r.last) / 1000 || 0); r.last = at;
    if (r.over) {
      r.left -= dt;
      if (r.left <= 0) return close();
    } else if (r.intro > 0) {
      r.intro -= dt;
      if (r.intro <= 0) $('card').hidden = true;
    } else {
      r.played += dt;
      r.game.update(dt, r.played);
      const left = 1 - r.played / r.time;
      $('timer').firstElementChild.style.transform = `scaleX(${clamp(left, 0, 1)})`;
      $('timer').classList.toggle('low', left < 0.25);
      if (left <= 0 && !r.over) end(false, 'time');
    }
    g.clearRect(0, 0, W, H);
    r.game.draw(g, r.played);
    requestAnimationFrame(frame);
  }

  function start(m) {
    const def = games[m.name];
    if (!def) return fetch('/done', { method: 'POST', body: JSON.stringify({ id: m.id, success: false, reason: 'unknown' }) }).catch(() => {});
    const o = Object.assign({}, def.defaults, m.options && typeof m.options === 'object' ? m.options : {});
    for (const k of Object.keys(def.defaults)) if (typeof def.defaults[k] === 'number' && !(typeof o[k] === 'number' && isFinite(o[k]))) o[k] = def.defaults[k];
    run = { id: m.id, name: m.name, time: clamp(o.time, 3000, 600000) / 1000, played: 0, intro: o.intro === false ? 0 : 1.1, last: performance.now(), silent: o.sound === false, mouse: { x: W / 2, y: H / 2, down: false }, why: '' };
    const api = {
      W, H, C, rand, pick, clamp, beep, mouse: run.mouse,
      win: () => end(true, 'won'),
      lose: (why) => { if (run) run.why = why || ''; end(false, 'failed'); },
      pips,
    };
    $('title').textContent = o.title || def.title;
    $('hint').innerHTML = def.hint;
    $('cardTitle').textContent = o.title || def.title; $('cardText').textContent = def.how;
    $('card').hidden = run.intro <= 0; panel.className = ''; pips(0, 0);
    $('timer').firstElementChild.style.transform = 'scaleX(1)';
    run.game = def.make(o, api);
    stage.hidden = false;
    panel.style.animation = 'none'; void panel.offsetWidth; panel.style.animation = '';
    requestAnimationFrame(frame);
  }

  const live = () => run && !run.over && run.intro <= 0;
  function at(e) {
    const b = view.getBoundingClientRect();
    run.mouse.x = clamp((e.clientX - b.left) * W / b.width, 0, W);
    run.mouse.y = clamp((e.clientY - b.top) * H / b.height, 0, H);
  }
  addEventListener('mousemove', (e) => { if (run) { at(e); if (live()) run.game.move?.(run.mouse); } });
  addEventListener('mousedown', (e) => { if (!run) return; at(e); if (e.button === 0) run.mouse.down = true; if (live()) run.game.down?.(run.mouse, e.button); });
  addEventListener('mouseup', (e) => { if (!run) return; at(e); if (e.button === 0) run.mouse.down = false; if (live()) run.game.up?.(run.mouse, e.button); });
  addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('keydown', (e) => {
    if (!run) return;
    if (e.key === 'Escape') { if (!run.over) end(false, 'cancel'); return; }
    if (e.key === ' ' || e.key.startsWith('Arrow')) e.preventDefault();
    if (live() && !e.repeat) run.game.key?.(e.key.length === 1 ? e.key.toLowerCase() : e.key, true);
  });
  addEventListener('keyup', (e) => { if (live()) run.game.key?.(e.key.length === 1 ? e.key.toLowerCase() : e.key, false); });
  addEventListener('blur', () => { if (run) run.mouse.down = false; });

  addEventListener('message', (e) => {
    const m = e.data; if (!m || typeof m !== 'object') return;
    if (m.type === 'start') { if (run) { tell(false, 'replaced'); close(); } start(m); }
    else if (m.type === 'stop' && run) { run.told = true; close(); }
  });

  // Small drawing helpers the games share.
  const draw = {
    glow(color, blur) { g.shadowColor = color; g.shadowBlur = blur; },
    noGlow() { g.shadowBlur = 0; },
    hex(x, y, r, rot = 0) {
      g.beginPath();
      for (let i = 0; i < 6; i++) { const a = rot + i * Math.PI / 3; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); }
      g.closePath();
    },
    grid(step = 40, color = 'rgba(46,230,200,.05)') {
      g.strokeStyle = color; g.lineWidth = 1; g.beginPath();
      for (let x = step; x < W; x += step) { g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, H); }
      for (let y = step; y < H; y += step) { g.moveTo(0, y + 0.5); g.lineTo(W, y + 0.5); }
      g.stroke();
    },
    text(s, x, y, size = 14, color = C.muted, align = 'left', mono = true) {
      g.font = `${size}px ${mono ? '"Cascadia Code", Consolas, monospace' : '"Bahnschrift", "Segoe UI", sans-serif'}`;
      g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y);
    },
  };

  window.Minigames = {
    add(name, def) { games[name] = def; },
    draw, C, W, H,
    // For the tests: what is on, and the list.
    get run() { return run; },
    get names() { return Object.keys(games); },
  };
})();
