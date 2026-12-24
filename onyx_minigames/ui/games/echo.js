// Echo: a safe opened by ear. Created by BlckPhantom
// The dial pings. The closer you are to the number, the higher the echo comes
// back. Each number has to be reached turning the other way, like a real safe.
Minigames.add('echo', {
  title: 'Echo',
  how: 'Turn the dial and listen. A higher echo means closer. Come at each number from the side the arrow shows, and hold.',
  hint: 'Move the mouse around the dial to turn it. Hold still on the number. <kbd>Esc</kbd> gives up.',
  defaults: { time: 40000, numbers: 3, tolerance: 9, hold: 700 },
  make(o, api) {
    const { W, H, C, rand, clamp, beep } = api, d = Minigames.draw;
    const cx = W / 2, cy = H / 2 + 6, R = 170, TAU = Math.PI * 2;
    const n = clamp(Math.round(o.numbers), 1, 6), tol = clamp(o.tolerance, 3, 30) * Math.PI / 180, hold = clamp(o.hold, 200, 5000) / 1000;
    const diff = (a, b) => { let x = (a - b) % TAU; if (x > Math.PI) x -= TAU; if (x < -Math.PI) x += TAU; return x; };
    const targets = [];
    while (targets.length < n) {
      const a = rand(0, TAU), last = targets[targets.length - 1];
      if (last === undefined || Math.abs(diff(a, last)) > 1.1) targets.push(a);
    }
    let angle = -Math.PI / 2, done = 0, held = 0, ping = 0, inside = false, entry = 0, wrong = 0, dir = 0;
    const rings = [];
    const need = () => (done % 2 ? -1 : 1); // 1 is clockwise
    return {
      state: () => ({ targets, done, need: need(), cx, cy, angle }),
      update(dt) {
        const m = api.mouse;
        if (Math.hypot(m.x - cx, m.y - cy) > 24) {
          const a = Math.atan2(m.y - cy, m.x - cx), turn = diff(a, angle);
          if (Math.abs(turn) > 0.004) dir = Math.sign(turn);
          angle = a;
        }
        const off = Math.abs(diff(angle, targets[done])), now = off <= tol;
        if (now && !inside) entry = dir;
        inside = now;
        wrong = Math.max(0, wrong - dt);
        if (inside && entry === need()) {
          held += dt;
          if (held >= hold) {
            done++; held = 0; inside = false; beep(900, 90, 'triangle');
            if (done >= n) return api.win();
          }
        } else {
          if (inside && wrong <= 0) wrong = 0.5;
          held = Math.max(0, held - dt * 2);
        }
        ping -= dt;
        if (ping <= 0) {
          const c = 1 - Math.min(off, Math.PI / 2) / (Math.PI / 2);
          ping = 0.5 - c * 0.22;
          const bad = inside && entry !== need();
          beep(bad ? 150 : 200 + c * c * 760, 70, bad ? 'square' : 'sine', 0.05);
          rings.push({ r: 20, c, bad });
        }
        for (const r of rings) r.r += dt * 240;
        while (rings.length && rings[0].r > 330) rings.shift();
        api.pips(done, n);
      },
      draw(g) {
        d.grid();
        for (const r of rings) {
          g.strokeStyle = r.bad ? C.rose : C.teal; g.globalAlpha = (1 - r.r / 330) * (0.12 + r.c * r.c * 0.88); g.lineWidth = 1 + r.c * 4;
          g.beginPath(); g.arc(cx, cy, r.r, 0, TAU); g.stroke();
        }
        g.globalAlpha = 1;
        g.fillStyle = 'rgba(147,169,166,.07)'; g.strokeStyle = C.dim; g.lineWidth = 2;
        g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill(); g.stroke();
        for (let i = 0; i < 60; i++) {
          const a = i * TAU / 60, big = i % 5 === 0;
          g.strokeStyle = big ? C.muted : C.dim; g.lineWidth = big ? 2 : 1;
          g.beginPath(); g.moveTo(cx + Math.cos(a) * (R - (big ? 18 : 9)), cy + Math.sin(a) * (R - (big ? 18 : 9))); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke();
        }
        // The pointer, and how long it has been held.
        const bad = inside && entry !== need();
        const color = bad ? C.rose : inside ? C.amber : C.text;
        d.glow(color, inside ? 16 : 0);
        g.strokeStyle = color; g.lineWidth = 5; g.lineCap = 'round';
        g.beginPath(); g.moveTo(cx + Math.cos(angle) * 40, cy + Math.sin(angle) * 40); g.lineTo(cx + Math.cos(angle) * (R - 24), cy + Math.sin(angle) * (R - 24)); g.stroke();
        d.noGlow();
        g.strokeStyle = C.teal; g.lineWidth = 6;
        g.beginPath(); g.arc(cx, cy, 30, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(held / hold, 0, 1)); g.stroke();
        // Which way to come from.
        const cw = need() === 1;
        g.strokeStyle = C.amber; g.lineWidth = 3;
        g.beginPath(); g.arc(cx, cy, R + 26, cw ? -2.2 : -0.94, cw ? -0.94 : -2.2, !cw); g.stroke();
        const ea = cw ? -0.94 : -2.2, ex = cx + Math.cos(ea) * (R + 26), ey = cy + Math.sin(ea) * (R + 26), ta = ea + (cw ? 1 : -1) * Math.PI / 2;
        g.fillStyle = C.amber; g.beginPath();
        g.moveTo(ex + Math.cos(ta) * 12, ey + Math.sin(ta) * 12); g.lineTo(ex + Math.cos(ta + 2.5) * 10, ey + Math.sin(ta + 2.5) * 10); g.lineTo(ex + Math.cos(ta - 2.5) * 10, ey + Math.sin(ta - 2.5) * 10); g.fill();
        d.text(cw ? 'TURN RIGHT' : 'TURN LEFT', cx, cy - R - 52, 13, C.amber, 'center');
        if (bad) d.text('WRONG WAY: GO PAST IT AND COME BACK', cx, cy + R + 44, 13, C.rose, 'center');
      },
    };
  },
});
