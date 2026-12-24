// Overload: keep every cell in the band while they charge. Created by BlckPhantom
// Cells fill at their own pace, and the pace changes. Vent one too early and it
// drops out of the band. Let one fill and it blows.
Minigames.add('overload', {
  title: 'Overload',
  how: 'Keep every cell between the lines. Vent a cell before it blows, but not so early that it drops out.',
  hint: 'Click a cell, or press its number, to vent it. <kbd>Esc</kbd> gives up.',
  defaults: { time: 30000, cells: 4, hold: 9000, lives: 2, speed: 1 },
  make(o, api) {
    const { W, C, rand, clamp, beep } = api, d = Minigames.draw;
    const n = clamp(Math.round(o.cells), 2, 6), hold = clamp(o.hold, 1000, 60000) / 1000, speed = clamp(o.speed, 0.3, 3), maxLives = clamp(Math.round(o.lives), 1, 5);
    const LOW = 0.35, HIGH = 0.85, top = 70, tall = 360, gap = 130, left = W / 2 - (n - 1) * gap / 2;
    const cells = Array.from({ length: n }, (_, i) => ({ x: left + i * gap, level: rand(0.42, 0.7), rate: rand(0.1, 0.22), next: rand(2, 4), flash: 0 }));
    let lives = maxLives, kept = 0, stable = false;
    function vent(i) {
      const c = cells[i]; if (!c) return;
      c.level = Math.max(0, c.level - 0.4); c.flash = 0.2; beep(300, 60, 'sawtooth', 0.04);
    }
    return {
      state: () => ({ cells, top, tall }),
      update(dt) {
        stable = true;
        for (const c of cells) {
          c.next -= dt; c.flash = Math.max(0, c.flash - dt);
          if (c.next <= 0) { c.rate = rand(0.08, 0.26); c.next = rand(1.5, 3.5); }
          c.level += c.rate * speed * dt;
          if (c.level >= 1) {
            c.level = 0.5; lives--; beep(110, 300, 'square', 0.05); c.flash = 0.5;
            if (lives <= 0) return api.lose('A cell blew.');
          }
          if (c.level < LOW || c.level > HIGH) stable = false;
        }
        if (stable) kept += dt;
        if (kept >= hold) return api.win();
        api.pips(0, 0, lives, maxLives);
      },
      draw(g) {
        d.grid();
        cells.forEach((c, i) => {
          const ok = c.level >= LOW && c.level <= HIGH, color = c.level > HIGH ? C.rose : ok ? C.teal : C.muted;
          g.fillStyle = 'rgba(147,169,166,.07)'; g.strokeStyle = c.flash ? C.text : C.dim; g.lineWidth = 2;
          g.beginPath(); g.roundRect(c.x - 34, top, 68, tall, 8); g.fill(); g.stroke();
          d.glow(color, ok ? 12 : c.level > HIGH ? 22 : 0);
          g.fillStyle = color; g.beginPath(); g.roundRect(c.x - 26, top + tall - 8 - (tall - 16) * c.level, 52, (tall - 16) * c.level, 5); g.fill(); d.noGlow();
          d.text(String(i + 1), c.x, top + tall + 26, 16, C.muted, 'center');
        });
        g.strokeStyle = C.amber; g.setLineDash([8, 6]); g.lineWidth = 2;
        for (const v of [LOW, HIGH]) { const y = top + tall - 8 - (tall - 16) * v; g.beginPath(); g.moveTo(left - 70, y); g.lineTo(left + (n - 1) * gap + 70, y); g.stroke(); }
        g.setLineDash([]);
        g.fillStyle = C.dim; g.fillRect(W / 2 - 200, 500, 400, 8);
        g.fillStyle = stable ? C.teal : C.muted; g.fillRect(W / 2 - 200, 500, 400 * clamp(kept / hold, 0, 1), 8);
        d.text(stable ? 'STABLE' : 'OUT OF BAND', W / 2, 484, 12, stable ? C.teal : C.rose, 'center');
      },
      down(m, button) { if (button === 0) vent(cells.findIndex((c) => Math.abs(m.x - c.x) < 44 && m.y > top - 10 && m.y < top + tall + 40)); },
      key(k, isDown) { if (isDown && k >= '1' && k <= '9') vent(Number(k) - 1); },
    };
  },
});
