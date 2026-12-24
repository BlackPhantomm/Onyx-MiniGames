// Tension: a lock picked by feel. Created by BlckPhantom
// Each pin has one height where it binds. You can't see it: the pin trembles and
// ticks as you get near. Lift, feel, set.
Minigames.add('tension', {
  title: 'Tension',
  how: 'Every pin binds at one height. Lift it until it trembles, then set it.',
  hint: 'Move under a pin. Hold <kbd>Left mouse</kbd> to lift. <kbd>Space</kbd> or <kbd>Right mouse</kbd> sets it. <kbd>Esc</kbd> gives up.',
  defaults: { time: 30000, pins: 4, lives: 3, band: 0.15, showCuts: false },
  make(o, api) {
    const { W, C, rand, clamp, beep } = api, d = Minigames.draw;
    const n = clamp(Math.round(o.pins), 2, 7), maxLives = clamp(Math.round(o.lives), 1, 6);
    const gap = 92, left = W / 2 - (n - 1) * gap / 2, top = 150, travel = 190;
    const pins = Array.from({ length: n }, (_, i) => ({ x: left + i * gap, h: 0, target: rand(0.3, 0.88), set: false, fall: rand(0.9, 1.7), tick: 0 }));
    let lives = maxLives, band = clamp(o.band, 0.04, 0.4), shake = 0;
    const over = () => pins.find((p) => !p.set && Math.abs(api.mouse.x - p.x) < gap / 2);
    const near = (p) => clamp(1 - Math.abs(p.h - p.target) / band, 0, 1); // 1 right on it, 0 a band away
    function attempt() {
      const p = over(); if (!p) return;
      if (Math.abs(p.h - p.target) <= band / 2) {
        p.set = true; p.h = p.target; band *= 0.9; beep(880, 70, 'triangle');
        if (pins.every((q) => q.set)) api.win();
      } else {
        lives--; shake = 0.25; beep(160, 180, 'square', 0.04);
        const back = pins.filter((q) => q.set);
        if (back.length) { const q = back[api.pick(back.length)]; q.set = false; }
        if (lives <= 0) api.lose('The pick snapped.');
      }
    }
    return {
      state: () => ({ pins, band }),
      update(dt) {
        shake = Math.max(0, shake - dt);
        const p = over();
        for (const q of pins) {
          if (q.set) continue;
          if (q === p && api.mouse.down) q.h = clamp(q.h + 0.62 * dt, 0, 1);
          else q.h = clamp(q.h - q.fall * dt, 0, 1);
          const c = near(q);
          q.tick -= dt;
          if (q === p && c > 0 && q.tick <= 0) { q.tick = 0.26 - c * 0.2; beep(300 + c * 500, 22, 'square', 0.02 + c * 0.03); }
        }
        api.pips(pins.filter((q) => q.set).length, n, lives, maxLives);
      },
      draw(g, t) {
        d.grid();
        const sx = shake ? Math.sin(t * 90) * shake * 20 : 0;
        g.save(); g.translate(sx, 0);
        // The lock body.
        g.fillStyle = 'rgba(147,169,166,.08)'; g.strokeStyle = C.dim; g.lineWidth = 2;
        g.beginPath(); g.roundRect(left - 80, top - 60, (n - 1) * gap + 160, travel + 170, 10); g.fill(); g.stroke();
        g.strokeStyle = 'rgba(255,181,71,.35)'; g.setLineDash([6, 6]);
        g.beginPath(); g.moveTo(left - 70, top + 60); g.lineTo(left + (n - 1) * gap + 70, top + 60); g.stroke(); g.setLineDash([]);
        const cur = over();
        for (const p of pins) {
          const c = p.set ? 0 : near(p);
          const jitter = !p.set && p === cur ? (Math.random() - 0.5) * c * 7 : 0;
          const y = top + travel + 40 - p.h * travel;
          g.fillStyle = 'rgba(2,11,10,.9)'; g.fillRect(p.x - 20, top - 40, 40, travel + 120);
          // Spring.
          g.strokeStyle = C.dim; g.lineWidth = 2; g.beginPath();
          for (let i = 0; i <= 10; i++) g.lineTo(p.x + (i % 2 ? 12 : -12), top - 36 + (y - 80 - top + 36) * i / 10);
          g.stroke();
          const color = p.set ? C.teal : p === cur ? C.text : C.muted;
          if (p.set) d.glow(C.teal, 18); else if (c > 0.5 && p === cur) d.glow(C.amber, 10 * c);
          g.fillStyle = color; g.beginPath(); g.roundRect(p.x - 15 + jitter, y - 80, 30, 80, 5); g.fill();
          d.noGlow();
          // The easy setting: a mark where the top of the pin has to be.
          if (o.showCuts && !p.set) { g.fillStyle = C.amber; g.fillRect(p.x - 20, top + travel - 40 - p.target * travel - 1, 40, 2); }
        }
        // The pick.
        const px = clamp(api.mouse.x, left - 60, left + (n - 1) * gap + 60);
        const lifted = cur && api.mouse.down ? cur.h * travel : 0;
        const tip = top + travel + 52 - lifted;
        g.strokeStyle = C.amber; g.lineWidth = 5; g.lineCap = 'round';
        g.beginPath(); g.moveTo(left - 150, top + travel + 80); g.lineTo(px - 14, top + travel + 80); g.lineTo(px, tip); g.stroke();
        g.restore();
        d.text('SHEAR LINE', left + (n - 1) * gap + 90, top + 60, 11, 'rgba(255,181,71,.6)');
      },
      down(_, button) { if (button === 2) attempt(); },
      key(k, isDown) { if (isDown && k === ' ') attempt(); },
    };
  },
});
