// Sneak: cross the floor between the lights. Created by BlckPhantom
// You only move while you hold the button, and never fast. Stand in a light too
// long and you are seen.
Minigames.add('sneak', {
  title: 'Sneak',
  how: 'Lead the marker across to the amber line. Stay out of the lights.',
  hint: 'Hold <kbd>Left mouse</kbd>: the marker walks toward the pointer. Let go to stand still. <kbd>Esc</kbd> gives up.',
  defaults: { time: 30000, lights: 4, speed: 1, radius: 62 },
  make(o, api) {
    const { W, H, C, rand, clamp, beep } = api, d = Minigames.draw;
    const n = clamp(Math.round(o.lights), 1, 8), speed = clamp(o.speed, 0.3, 3), radius = clamp(o.radius, 30, 120);
    const lights = Array.from({ length: n }, (_, i) => ({ bx: 210 + (i + 0.5) * (W - 420) / n, ax: rand(30, 80), ay: rand(120, 190), wx: rand(0.5, 1.1) * speed, wy: rand(0.7, 1.4) * speed, px: rand(0, 6), py: rand(0, 6), r: radius * rand(0.85, 1.15) }));
    const where = (l, t) => ({ x: l.bx + Math.sin(t * l.wx + l.px) * l.ax, y: H / 2 + Math.sin(t * l.wy + l.py) * l.ay, r: l.r });
    const me = { x: 50, y: H / 2 };
    let seen = 0, clock = 0, lit = false, tick = 0;
    return {
      state: () => ({ me, lights, where, clock }),
      update(dt, t) {
        clock = t;
        if (api.mouse.down) {
          const dx = api.mouse.x - me.x, dy = api.mouse.y - me.y, far = Math.hypot(dx, dy), step = Math.min(far, 175 * dt);
          if (far > 1) { me.x += dx / far * step; me.y += dy / far * step; }
        }
        me.x = clamp(me.x, 14, W - 14); me.y = clamp(me.y, 14, H - 14);
        lit = lights.some((l) => { const p = where(l, t); return Math.hypot(p.x - me.x, p.y - me.y) < p.r; });
        seen = clamp(seen + (lit ? 1.7 : -0.3) * dt, 0, 1);
        tick -= dt; if (lit && tick <= 0) { tick = 0.14; beep(400 + seen * 500, 30, 'square', 0.03); }
        if (seen >= 1) return api.lose('You were seen.');
        if (me.x >= W - 60) api.win();
      },
      draw(g, t) {
        d.grid();
        g.fillStyle = 'rgba(46,230,200,.07)'; g.fillRect(0, 0, 100, H);
        g.strokeStyle = C.amber; g.lineWidth = 3; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(W - 60, 0); g.lineTo(W - 60, H); g.stroke(); g.setLineDash([]);
        for (const l of lights) {
          const p = where(l, t), glow = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
          glow.addColorStop(0, 'rgba(255,240,200,.5)'); glow.addColorStop(0.8, 'rgba(255,240,200,.22)'); glow.addColorStop(1, 'rgba(255,240,200,0)');
          g.fillStyle = glow; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill();
        }
        const color = lit ? C.rose : C.teal;
        d.glow(color, 16); g.fillStyle = color; d.hex(me.x, me.y, 11); g.fill(); d.noGlow();
        g.strokeStyle = color; g.lineWidth = 3; g.beginPath(); g.arc(me.x, me.y, 19, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * seen); g.stroke();
        d.text(lit ? 'IN THE LIGHT' : 'DARK', W / 2, H - 20, 12, lit ? C.rose : C.muted, 'center');
      },
    };
  },
});
