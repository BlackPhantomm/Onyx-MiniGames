// Splice: tune your signal onto theirs. Created by BlckPhantom
// Their wave drifts. Yours follows the mouse: across for how tight, up for how
// tall. Keep the two on top of each other until the lock fills.
Minigames.add('splice', {
  title: 'Splice',
  how: 'Lay your wave over theirs and keep it there while it drifts.',
  hint: 'Mouse left and right: how tight the wave is. Up and down: how tall. <kbd>Esc</kbd> gives up.',
  defaults: { time: 35000, stages: 3, tolerance: 0.07, hold: 1400, drift: 1 },
  make(o, api) {
    const { W, H, C, rand, clamp, beep } = api, d = Minigames.draw;
    const n = clamp(Math.round(o.stages), 1, 6), tol = clamp(o.tolerance, 0.02, 0.3), hold = clamp(o.hold, 300, 8000) / 1000, drift = clamp(o.drift, 0, 3);
    const F0 = 1.2, F1 = 6.5, A0 = 0.12, A1 = 1, mid = H / 2, amp = 190;
    let done = 0, lock = 0, base, tick = 0, matched = false, tf = 0, ta = 0;
    const next = () => { base = { f: rand(1.8, 5.9), a: rand(0.25, 0.9), p1: rand(0, 6), p2: rand(0, 6) }; };
    next();
    const mine = () => ({ f: F0 + (api.mouse.x / W) * (F1 - F0), a: A0 + (1 - api.mouse.y / H) * (A1 - A0) });
    function wave(g, f, a, phase, color, width, dash) {
      g.strokeStyle = color; g.lineWidth = width; g.setLineDash(dash || []);
      g.beginPath();
      for (let x = 0; x <= W; x += 4) g[x ? 'lineTo' : 'moveTo'](x, mid + Math.sin(x / W * f * Math.PI * 2 + phase) * a * amp);
      g.stroke(); g.setLineDash([]);
    }
    return {
      state: () => ({ tf, ta, F0, F1, A0, A1 }),
      update(dt, t) {
        tf = clamp(base.f + Math.sin(t * 0.7 + base.p1) * 0.3 * drift, F0, F1);
        ta = clamp(base.a + Math.sin(t * 0.9 + base.p2) * 0.07 * drift, A0, A1);
        const m = mine();
        matched = Math.abs(m.f - tf) / (F1 - F0) < tol && Math.abs(m.a - ta) / (A1 - A0) < tol;
        lock = clamp(lock + (matched ? dt / hold : -dt * 0.5), 0, 1);
        tick -= dt;
        if (matched && tick <= 0) { tick = 0.12; beep(500 + lock * 500, 30, 'sine', 0.04); }
        if (lock >= 1) {
          done++; lock = 0; beep(900, 90, 'triangle');
          if (done >= n) return api.win();
          next();
        }
        api.pips(done, n);
      },
      draw(g, t) {
        d.grid(48);
        g.strokeStyle = C.dim; g.lineWidth = 1; g.beginPath(); g.moveTo(0, mid); g.lineTo(W, mid); g.stroke();
        const m = mine(), phase = -t * 3;
        wave(g, tf, ta, phase, C.amber, 3, [10, 8]);
        if (matched) d.glow(C.teal, 18);
        wave(g, m.f, m.a, phase, matched ? C.text : C.teal, 3);
        d.noGlow();
        // The lock.
        g.fillStyle = C.dim; g.fillRect(W / 2 - 160, H - 34, 320, 8);
        g.fillStyle = matched ? C.teal : C.muted; g.fillRect(W / 2 - 160, H - 34, 320 * lock, 8);
        d.text(matched ? 'ON SIGNAL' : 'SEARCHING', W / 2, H - 52, 12, matched ? C.teal : C.muted, 'center');
        d.text('THEIRS', 16, 20, 11, C.amber); d.text('YOURS', 16, 38, 11, C.teal);
      },
    };
  },
});
