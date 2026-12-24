// Reels: stop each reel on the code. Created by BlckPhantom
// Every reel spins faster than the last, and every other one runs backwards.
Minigames.add('reels', {
  title: 'Reels',
  how: 'Stop each reel when its code sign is on the line. Each one is faster.',
  hint: '<kbd>Space</kbd> or <kbd>Left mouse</kbd> stops the lit reel. <kbd>Esc</kbd> gives up.',
  defaults: { time: 30000, reels: 4, lives: 3, speed: 1 },
  make(o, api) {
    const { W, H, C, pick, clamp, beep } = api, d = Minigames.draw;
    const n = clamp(Math.round(o.reels), 2, 7), maxLives = clamp(Math.round(o.lives), 1, 6), speed = clamp(o.speed, 0.3, 3);
    const SIGNS = 'ABCDEFGHJKLMNPRSTUVWXYZ23456789', LEN = 10, gap = 104, left = W / 2 - (n - 1) * gap / 2, mid = H / 2 + 30, row = 62;
    const reels = Array.from({ length: n }, (_, i) => {
      const strip = []; while (strip.length < LEN) { const s = SIGNS[pick(SIGNS.length)]; if (!strip.includes(s)) strip.push(s); }
      return { x: left + i * gap, strip, want: pick(LEN), pos: pick(LEN) + 0.5, v: (2.6 + i * 0.9) * speed * (i % 2 ? -1 : 1), locked: false, miss: 0 };
    });
    let lives = maxLives;
    const active = () => reels.find((r) => !r.locked);
    const at = (r) => ((Math.round(r.pos) % LEN) + LEN) % LEN;
    function stop() {
      const r = active(); if (!r) return;
      if (at(r) === r.want) {
        r.locked = true; r.pos = r.want; beep(700 + reels.indexOf(r) * 80, 70, 'triangle');
        if (!active()) api.win();
      } else {
        lives--; r.miss = 0.3; beep(150, 160, 'square', 0.04);
        if (lives <= 0) api.lose('Locked out.');
      }
    }
    return {
      state: () => ({ reels, LEN }),
      update(dt) {
        for (const r of reels) { if (!r.locked) r.pos += r.v * dt; r.miss = Math.max(0, r.miss - dt); }
        api.pips(reels.filter((r) => r.locked).length, n, lives, maxLives);
      },
      draw(g) {
        d.grid();
        const cur = active();
        for (const r of reels) {
          g.fillStyle = 'rgba(147,169,166,.06)'; g.strokeStyle = r.miss ? C.rose : r === cur ? C.teal : C.dim; g.lineWidth = r === cur ? 2.5 : 1.5;
          g.beginPath(); g.roundRect(r.x - 40, mid - 150, 80, 300, 8); g.fill(); g.stroke();
          g.save(); g.beginPath(); g.rect(r.x - 40, mid - 148, 80, 296); g.clip();
          const base = Math.round(r.pos);
          for (let k = -3; k <= 3; k++) {
            const i = (((base + k) % LEN) + LEN) % LEN, y = mid + (base + k - r.pos) * row, centre = k === 0;
            const color = r.locked ? (centre ? C.teal : 'rgba(147,169,166,.25)') : centre && r === cur ? C.text : C.muted;
            if (r.locked && centre) d.glow(C.teal, 16);
            g.globalAlpha = r === cur || r.locked ? 1 : 0.45;
            d.text(r.strip[i], r.x, y, centre ? 40 : 28, color, 'center'); d.noGlow();
          }
          g.restore(); g.globalAlpha = 1;
          // The code.
          g.fillStyle = r.locked ? 'rgba(46,230,200,.16)' : 'rgba(255,181,71,.12)'; g.fillRect(r.x - 30, 48, 60, 54);
          d.text(r.strip[r.want], r.x, 76, 34, r.locked ? C.teal : C.amber, 'center');
        }
        g.strokeStyle = C.amber; g.lineWidth = 2; g.beginPath(); g.moveTo(left - 70, mid - row / 2); g.lineTo(left + (n - 1) * gap + 70, mid - row / 2); g.moveTo(left - 70, mid + row / 2); g.lineTo(left + (n - 1) * gap + 70, mid + row / 2); g.stroke();
        d.text('CODE', left - 76, 76, 11, C.muted, 'right');
      },
      down(_, button) { if (button === 0) stop(); },
      key(k, isDown) { if (isDown && k === ' ') stop(); },
    };
  },
});
