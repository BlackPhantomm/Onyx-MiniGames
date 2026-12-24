// Mirror: bend the beam into the receiver. Created by BlckPhantom
// Every mirror turns the beam a quarter. Click one to flip it. Some mirrors
// are only in the way.
Minigames.add('mirror', {
  title: 'Mirror',
  how: 'Flip the mirrors until the beam reaches the amber receiver.',
  hint: 'Click a mirror to flip it. <kbd>Esc</kbd> gives up.',
  defaults: { time: 35000, cols: 8, rows: 5, turns: 4, decoys: 4 },
  make(o, api) {
    const { W, H, C, pick, clamp, beep } = api, d = Minigames.draw;
    const cols = clamp(Math.round(o.cols), 4, 12), rows = clamp(Math.round(o.rows), 3, 7);
    const turns = clamp(Math.round(o.turns), 1, 10), decoys = clamp(Math.round(o.decoys), 0, 12);
    const cell = Math.min((W - 160) / cols, (H - 90) / rows), ox = (W - cols * cell) / 2, oy = (H - rows * cell) / 2;
    const key = (x, y) => y * cols + x;
    let mirrors, row0, exit;
    // 1 is "/", -1 is "\". Follows the beam: the cells it crosses, the mirrors it hits, where it leaves.
    function trace(map) {
      let x = -1, y = row0, dx = 1, dy = 0;
      const line = [[x, y]], hit = [];
      for (let i = 0; i < 300; i++) {
        x += dx; y += dy;
        line.push([x, y]);
        if (x < 0 || y < 0 || x >= cols || y >= rows) return { line, hit, out: { x, y, dx, dy } };
        const m = map.get(key(x, y));
        if (m) { hit.push(key(x, y)); [dx, dy] = m === 1 ? [-dy, -dx] : [dy, dx]; }
      }
      return { line, hit, out: null };
    }
    for (;;) {
      mirrors = new Map(); row0 = pick(rows);
      for (let i = 0; i < turns + 3; i++) mirrors.set(key(pick(cols), pick(rows)), pick(2) ? 1 : -1);
      const t = trace(mirrors), used = new Set(t.hit);
      if (!t.out || used.size < turns || t.out.x < 0) continue;
      // Only the mirrors the beam uses stay, then some that are just in the way.
      for (const k of [...mirrors.keys()]) if (!used.has(k)) mirrors.delete(k);
      exit = t.out;
      const onLine = new Set(t.line.map(([x, y]) => key(x, y)));
      for (let i = 0, tries = 0; i < decoys && tries < 200; tries++) {
        const k = key(pick(cols), pick(rows));
        if (!onLine.has(k) && !mirrors.has(k)) { mirrors.set(k, pick(2) ? 1 : -1); i++; }
      }
      const list = [...used];
      for (let i = 0; i < Math.max(2, Math.ceil(list.length / 2)); i++) { const k = list[pick(list.length)]; mirrors.set(k, -mirrors.get(k)); }
      if (!solved()) break;
    }
    function solved() {
      const t = trace(mirrors);
      return !!t.out && t.out.x === exit.x && t.out.y === exit.y;
    }
    let flips = 0, won = 0;
    const px = (x) => ox + (x + 0.5) * cell, py = (y) => oy + (y + 0.5) * cell;
    return {
      state: () => ({ mirrors, exit, trace, cols, px, py }),
      update(dt) {
        if (won > 0) { won -= dt; if (won <= 0) api.win(); }
      },
      draw(g) {
        g.strokeStyle = 'rgba(46,230,200,.08)'; g.lineWidth = 1;
        for (let x = 0; x <= cols; x++) { g.beginPath(); g.moveTo(ox + x * cell, oy); g.lineTo(ox + x * cell, oy + rows * cell); g.stroke(); }
        for (let y = 0; y <= rows; y++) { g.beginPath(); g.moveTo(ox, oy + y * cell); g.lineTo(ox + cols * cell, oy + y * cell); g.stroke(); }
        const t = trace(mirrors), ok = solved();
        // The receiver and the emitter.
        g.fillStyle = C.amber; d.glow(C.amber, ok ? 26 : 10); d.hex(px(exit.x), py(exit.y), 15); g.fill(); d.noGlow();
        g.fillStyle = C.teal; d.hex(px(-1), py(row0), 13); g.fill();
        // The beam.
        g.strokeStyle = ok ? C.text : C.teal; g.lineWidth = 3; d.glow(C.teal, 14); g.lineJoin = 'round';
        g.beginPath(); t.line.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](px(x), py(y))); g.stroke(); d.noGlow();
        // The mirrors.
        const used = new Set(t.hit), r = cell * 0.34;
        for (const [k, m] of mirrors) {
          const x = px(k % cols), y = py(Math.floor(k / cols));
          g.strokeStyle = used.has(k) ? C.text : C.muted; g.lineWidth = 5; g.lineCap = 'round';
          g.beginPath(); g.moveTo(x - r, y + r * m); g.lineTo(x + r, y - r * m); g.stroke();
        }
        d.text(`FLIPS ${flips}`, W - 20, H - 18, 12, C.muted, 'right');
      },
      down(m, button) {
        if (button !== 0 || won > 0) return;
        const x = Math.floor((m.x - ox) / cell), y = Math.floor((m.y - oy) / cell);
        if (x < 0 || y < 0 || x >= cols || y >= rows) return;
        const k = key(x, y);
        if (!mirrors.has(k)) return;
        mirrors.set(k, -mirrors.get(k)); flips++; beep(420, 40, 'triangle');
        if (solved()) { won = 0.35; beep(880, 80, 'triangle'); }
      },
    };
  },
});
