// Defuse: work out the order from the notes, then cut. Created by BlckPhantom
// The notes fit exactly one order. Read first.
Minigames.add('defuse', {
  title: 'Defuse',
  how: 'The notes fit exactly one order. Work it out, then cut the wires in that order.',
  hint: 'Click a wire to cut it. A wrong cut costs a life. <kbd>Esc</kbd> gives up.',
  defaults: { time: 45000, wires: 4, lives: 2 },
  make(o, api) {
    const { W, C, pick, clamp, beep } = api, d = Minigames.draw;
    const n = clamp(Math.round(o.wires), 3, 6), maxLives = clamp(Math.round(o.lives), 1, 5);
    const ALL = [['TEAL', C.teal], ['AMBER', C.amber], ['ROSE', C.rose], ['WHITE', C.text], ['VIOLET', '#b48cff'], ['BLUE', '#5db2ff']];
    const wires = ALL.slice().sort(() => Math.random() - 0.5).slice(0, n).map(([name, color], i) => ({ name, color, y: 90 + i * (360 / (n - 1)), cut: false, bad: 0 }));
    const order = wires.map((_, i) => i).sort(() => Math.random() - 0.5); // order[k] is cut k-th
    const place = (perm) => { const at = []; perm.forEach((w, k) => { at[w] = k; }); return at; };
    const NTH = ['first', 'second', 'third', 'fourth', 'fifth', 'last'];
    const nth = (k) => (k === n - 1 ? 'last' : NTH[k]);
    // Every true thing that could be said, then just enough of them.
    const at = place(order), pool = [];
    for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) {
      if (x === y) continue;
      if (at[x] < at[y]) pool.push({ text: `${wires[x].name} goes before ${wires[y].name}.`, ok: (p) => p[x] < p[y] });
      if (at[x] === at[y] + 1) pool.push({ text: `${wires[x].name} goes right after ${wires[y].name}.`, ok: (p) => p[x] === p[y] + 1 });
    }
    for (let x = 0; x < n; x++) for (let k = 0; k < n; k++) if (at[x] !== k) pool.push({ text: `${wires[x].name} is not ${nth(k)}.`, ok: (p) => p[x] !== k });
    pool.sort(() => Math.random() - 0.5);
    const perms = [];
    (function all(rest, got) { if (!rest.length) return perms.push(place(got)); rest.forEach((w, i) => all(rest.filter((_, j) => j !== i), [...got, w])); })(wires.map((_, i) => i), []);
    const fits = (list) => perms.filter((p) => list.every((c) => c.ok(p))).length;
    let notes = [];
    for (const c of pool) { if (fits(notes) === 1) break; if (fits([...notes, c]) < fits(notes)) notes.push(c); }
    for (let i = notes.length - 1; i >= 0; i--) { const less = notes.filter((_, j) => j !== i); if (fits(less) === 1) notes = less; }
    let lives = maxLives, done = 0;
    return {
      state: () => ({ wires, order, done }),
      update(dt) { for (const w of wires) w.bad = Math.max(0, w.bad - dt); api.pips(done, n, lives, maxLives); },
      draw(g) {
        d.grid();
        for (const w of wires) {
          g.strokeStyle = w.bad ? C.text : w.color; g.lineWidth = 7; g.lineCap = 'round'; g.globalAlpha = w.cut ? 0.35 : 1;
          if (!w.cut) d.glow(w.color, 8);
          g.beginPath();
          if (w.cut) { g.moveTo(60, w.y); g.lineTo(230, w.y); g.moveTo(270, w.y + 10); g.lineTo(440, w.y); } else { g.moveTo(60, w.y); g.bezierCurveTo(180, w.y - 14, 320, w.y + 14, 440, w.y); }
          g.stroke(); d.noGlow(); g.globalAlpha = 1;
          d.text(w.name, 60, w.y - 22, 12, w.color);
        }
        g.fillStyle = 'rgba(147,169,166,.07)'; g.strokeStyle = C.dim; g.lineWidth = 1.5; g.beginPath(); g.roundRect(500, 60, 410, 420, 8); g.fill(); g.stroke();
        d.text('NOTES', 524, 90, 12, C.amber);
        notes.forEach((c, i) => d.text(c.text, 524, 130 + i * 34, 17, C.text, 'left', false));
        d.text(`CUT ${done + 1} OF ${n}`, 524, 452, 12, C.muted);
      },
      down(m, button) {
        if (button !== 0 || m.x > 470) return;
        const i = wires.findIndex((w) => !w.cut && Math.abs(m.y - w.y) < 24);
        if (i < 0) return;
        if (order[done] === i) {
          wires[i].cut = true; done++; beep(600 + done * 90, 60, 'triangle');
          if (done >= n) api.win();
        } else {
          lives--; wires[i].bad = 0.3; beep(140, 220, 'square', 0.05);
          if (lives <= 0) api.lose('Wrong wire.');
        }
      },
    };
  },
});
