// Bore: drill through a door without burning the bit. Created by BlckPhantom
// The bit wanders. Keep it on the vein, or it grinds and heats twice as fast.
// Let go to cool. Harder layers run hotter.
Minigames.add('bore', {
  title: 'Bore',
  how: 'Hold to drill and steer to stay on the amber vein. Let go before the bit burns out.',
  hint: 'Hold <kbd>Left mouse</kbd> to drill. Move left and right to follow the vein. <kbd>Esc</kbd> gives up.',
  defaults: { time: 30000, depth: 1, heat: 1, wander: 1 },
  make(o, api) {
    const { W, H, C, rand, clamp, beep } = api, d = Minigames.draw;
    const depth = clamp(o.depth, 0.3, 4), hot = clamp(o.heat, 0.3, 3), wander = clamp(o.wander, 0, 2);
    const layers = [{ to: 0.3, hard: 1, name: 'STEEL' }, { to: 0.65, hard: 1.6, name: 'HARDPLATE' }, { to: 1, hard: 1.25, name: 'COMPOSITE' }];
    const a = rand(0, 6), b = rand(0, 6), top = 110, tall = 330;
    let p = 0, heat = 0, drift = 0, on = false, tick = 0;
    const layer = () => layers.find((l) => p < l.to) || layers[2];
    const aim = () => clamp(api.mouse.x / W * 2 - 1, -1, 1);
    return {
      state: () => ({ p, heat, drift }),
      update(dt, t) {
        drift = (Math.sin(t * 0.9 + a) * 0.5 + Math.sin(t * 2.3 + b) * 0.22) * wander;
        on = Math.abs(aim() - drift) < 0.17;
        if (api.mouse.down) {
          const l = layer();
          if (on) p += 0.085 * dt / depth;
          heat += (on ? 0.4 : 0.85) * l.hard * hot * dt;
          tick -= dt; if (tick <= 0) { tick = 0.07; beep(on ? 90 + p * 60 : 240, 40, 'sawtooth', 0.025); }
        } else heat -= 0.55 * dt;
        heat = clamp(heat, 0, 1);
        if (heat >= 1) return api.lose('The bit burned out.');
        if (p >= 1) api.win();
      },
      draw(g, t) {
        d.grid();
        // The door, cut open.
        let from = 0;
        for (const l of layers) {
          g.fillStyle = `rgba(147,169,166,${0.06 + l.hard * 0.07})`; g.fillRect(180, top + from * tall, W - 360, (l.to - from) * tall);
          d.text(l.name, 196, top + (from + l.to) / 2 * tall, 11, C.muted);
          from = l.to;
        }
        g.strokeStyle = C.dim; g.lineWidth = 2; g.strokeRect(180, top, W - 360, tall);
        const span = (W - 360) / 2 - 60, vx = W / 2 + drift * span, bx = W / 2 + aim() * span, y = top + p * tall;
        // The vein ahead and the hole behind.
        g.strokeStyle = C.amber; g.lineWidth = 2; g.setLineDash([4, 6]); g.beginPath(); g.moveTo(vx, y); g.lineTo(vx, top + tall); g.stroke(); g.setLineDash([]);
        g.fillStyle = 'rgba(2,11,10,.95)'; g.fillRect(bx - 9, top, 18, p * tall);
        const drilling = api.mouse.down, shake = drilling ? (Math.random() - 0.5) * (on ? 2 : 7) : 0;
        d.glow(on ? C.teal : C.rose, drilling ? 16 : 6);
        g.fillStyle = on ? C.teal : C.rose; g.beginPath(); g.moveTo(bx - 9 + shake, y - 26); g.lineTo(bx + 9 + shake, y - 26); g.lineTo(bx + shake, y + 4); g.fill(); d.noGlow();
        g.fillStyle = C.muted; g.fillRect(bx - 5 + shake, top - 50, 10, y - 26 - top + 50);
        if (drilling && !on) for (let i = 0; i < 6; i++) { g.fillStyle = C.amber; g.fillRect(bx + (Math.random() - 0.5) * 50, y + (Math.random() - 0.5) * 30, 2, 2); }
        // Heat.
        g.fillStyle = C.dim; g.fillRect(W - 110, top, 14, tall);
        g.fillStyle = heat > 0.7 ? C.rose : C.amber; g.fillRect(W - 110, top + tall * (1 - heat), 14, tall * heat);
        d.text('HEAT', W - 103, top + tall + 18, 11, heat > 0.7 ? C.rose : C.muted, 'center');
        d.text(`${Math.floor(p * 100)}%`, W / 2, top + tall + 40, 16, C.text, 'center');
        if (heat > 0.7 && Math.sin(t * 20) > 0) d.text('LET GO', W / 2, 60, 18, C.rose, 'center');
      },
    };
  },
});
