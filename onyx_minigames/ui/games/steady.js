// Steady: keep the charge on the beam. Created by BlckPhantom
// The beam tilts with your hand and the floor shakes under you. Hold out.
Minigames.add('steady', {
  title: 'Steady',
  how: 'Tilt the beam to keep the charge from rolling off until the bar fills.',
  hint: 'Move the mouse left and right to tilt the beam. <kbd>Esc</kbd> gives up.',
  defaults: { time: 25000, survive: 12000, gust: 1 },
  make(o, api) {
    const { W, H, C, rand, clamp, beep } = api, d = Minigames.draw;
    const need = clamp(o.survive, 2000, 120000) / 1000, gust = clamp(o.gust, 0, 3);
    const a = rand(0, 6), b = rand(0, 6), half = 300, cy = H / 2 + 40;
    let x = 0, v = 0, push = 0, tilt = 0, shove = 0, nextShove = rand(2, 4), tick = 0;
    return {
      state: () => ({ x, v, push }),
      update(dt, t) {
        tilt = clamp((api.mouse.x - W / 2) / 300, -1, 1);
        nextShove -= dt; shove *= Math.max(0, 1 - dt * 3);
        if (nextShove <= 0) { nextShove = rand(1.8, 3.6); shove = (Math.random() < 0.5 ? -1 : 1) * rand(1.2, 2.2) * gust; beep(120, 90, 'square', 0.04); }
        push = (Math.sin(t * 1.1 + a) * 0.8 + Math.sin(t * 2.7 + b) * 0.45) * gust + shove;
        v += (tilt * 3 + push) * dt; v *= Math.max(0, 1 - 0.6 * dt); x += v * dt;
        tick -= dt; if (Math.abs(x) > 0.7 && tick <= 0) { tick = 0.15; beep(500 + Math.abs(x) * 400, 30, 'sine', 0.04); }
        if (Math.abs(x) > 1) return api.lose('It rolled off.');
        if (t >= need) api.win();
      },
      draw(g, t) {
        d.grid();
        const ang = tilt * 0.22;
        g.save(); g.translate(W / 2, cy); g.rotate(ang);
        g.fillStyle = 'rgba(255,93,125,.18)'; g.fillRect(-half, -8, half * 0.3, 16); g.fillRect(half * 0.7, -8, half * 0.3, 16);
        g.strokeStyle = C.muted; g.lineWidth = 4; g.strokeRect(-half, -8, half * 2, 16);
        const danger = Math.abs(x) > 0.7, color = danger ? C.rose : C.teal;
        d.glow(color, 20); g.fillStyle = color; d.hex(x * half, -30, 22, x * half / 22); g.fill(); d.noGlow();
        g.restore();
        g.fillStyle = C.muted; g.beginPath(); g.moveTo(W / 2, cy + 10); g.lineTo(W / 2 - 34, cy + 80); g.lineTo(W / 2 + 34, cy + 80); g.fill();
        // The push on it right now.
        const px = W / 2 + clamp(push, -2.5, 2.5) * 70;
        g.strokeStyle = C.amber; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(W / 2, 90); g.lineTo(px, 90); g.stroke();
        g.fillStyle = C.amber; g.beginPath(); g.arc(px, 90, 6, 0, 7); g.fill();
        d.text('SHAKE', W / 2, 66, 11, C.muted, 'center');
        g.fillStyle = C.dim; g.fillRect(W / 2 - 200, H - 40, 400, 8);
        g.fillStyle = C.teal; g.fillRect(W / 2 - 200, H - 40, 400 * clamp(t / need, 0, 1), 8);
      },
    };
  },
});
