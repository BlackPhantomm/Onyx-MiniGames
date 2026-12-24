// Lift: ease a wallet out of a pocket. Created by BlckPhantom
// The pocket sways as they walk. Touch the cloth and they feel it. Move while
// they are looking and they notice. They stop walking to look, so you can hold still.
Minigames.add('lift', {
  title: 'Lift',
  how: 'Drag the wallet up and out. Do not touch the cloth, and hold still while the eye is open.',
  hint: 'Hold <kbd>Left mouse</kbd> on the wallet and drag it out the top. Freeze when the eye opens. <kbd>Esc</kbd> gives up.',
  defaults: { time: 25000, sway: 1, watch: 1, width: 40 },
  make(o, api) {
    const { W, H, C, rand, clamp, beep } = api, d = Minigames.draw;
    const sway = clamp(o.sway, 0, 3), watch = clamp(o.watch, 0.3, 3), half = clamp(o.width, 24, 80);
    const top = 120, bottom = 480, size = 17;
    const wallet = { x: 0, y: bottom - 30 };
    let phase = rand(0, 6), held = false, noticed = 0, moved = 0, touch = false, walk = 1, stride = 0;
    // The eye: shut, then a flutter of warning, then open.
    let eye = 'shut', eyeLeft = rand(1.2, 2.2) / watch, tick = 0;
    const centre = (y) => {
      const s = (bottom - y) / (bottom - top);
      return W / 2 + Math.sin(s * 5.6 + phase) * 120 * (1 - s * 0.25) + Math.sin(stride) * 26 * sway * (0.3 + s);
    };
    const wide = (y) => half + ((y - top) / (bottom - top)) * 14;
    wallet.x = centre(wallet.y);
    return {
      state: () => ({ wallet, eye, centre, top, held }),
      update(dt) {
        // They slow down and stop to look around.
        walk += ((eye === 'shut' ? 1 : 0) - walk) * Math.min(1, dt * 5);
        stride += dt * 1.4 * walk;
        eyeLeft -= dt;
        if (eyeLeft <= 0) {
          if (eye === 'shut') { eye = 'warn'; eyeLeft = 0.55; beep(700, 50, 'sine', 0.05); }
          else if (eye === 'warn') { eye = 'open'; eyeLeft = rand(0.9, 1.7); }
          else { eye = 'shut'; eyeLeft = rand(1.4, 2.8) / watch; }
        }
        const before = { x: wallet.x, y: wallet.y };
        if (held) {
          wallet.x += clamp(api.mouse.x - wallet.x, -520 * dt, 520 * dt);
          wallet.y += clamp(api.mouse.y - wallet.y, -520 * dt, 520 * dt);
        } else {
          // Let go, and it slides back in with the cloth.
          wallet.y = Math.min(bottom - 30, wallet.y + 26 * dt);
          wallet.x += (centre(wallet.y) - wallet.x) * Math.min(1, dt * 6);
        }
        wallet.y = clamp(wallet.y, top - 40, bottom - 20);
        moved = Math.hypot(wallet.x - before.x, wallet.y - before.y) / Math.max(dt, 0.001);
        const off = Math.abs(wallet.x - centre(wallet.y)), room = wide(wallet.y) - size;
        touch = wallet.y > top && off > room;
        if (touch) {
          noticed += 0.85 * dt;
          const c = centre(wallet.y);
          wallet.x = c + clamp(wallet.x - c, -room - 6, room + 6);
          tick -= dt; if (tick <= 0) { tick = 0.12; beep(210, 30, 'sawtooth', 0.03); }
        }
        if (eye === 'open' && held && moved > 14) noticed += 1.5 * dt;
        noticed = clamp(noticed - 0.06 * dt, 0, 1);
        if (noticed >= 1) return api.lose('They felt it.');
        if (wallet.y <= top - 26) api.win();
      },
      draw(g, t) {
        // Cloth.
        g.fillStyle = 'rgba(147,169,166,.06)'; g.fillRect(0, 0, W, H);
        g.strokeStyle = 'rgba(147,169,166,.07)'; g.lineWidth = 1;
        for (let x = -H; x < W; x += 14) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + H, H); g.stroke(); }
        // The pocket.
        g.beginPath();
        for (let y = top; y <= bottom; y += 6) g[y === top ? 'moveTo' : 'lineTo'](centre(y) - wide(y), y);
        for (let y = bottom; y >= top; y -= 6) g.lineTo(centre(y) + wide(y), y);
        g.closePath();
        g.fillStyle = 'rgba(2,11,10,.96)'; g.fill();
        g.strokeStyle = touch ? C.rose : C.dim; g.lineWidth = 3; if (touch) d.glow(C.rose, 14); g.stroke(); d.noGlow();
        g.setLineDash([5, 7]); g.strokeStyle = C.teal; g.lineWidth = 2;
        g.beginPath(); g.moveTo(centre(top) - wide(top) - 30, top); g.lineTo(centre(top) + wide(top) + 30, top); g.stroke(); g.setLineDash([]);
        // The wallet.
        g.save(); g.translate(wallet.x, wallet.y);
        d.glow(held ? C.amber : C.teal, 14);
        g.fillStyle = held ? C.amber : C.teal; g.beginPath(); g.roundRect(-size, -size * 0.75, size * 2, size * 1.5, 4); g.fill(); d.noGlow();
        g.strokeStyle = C.ink; g.lineWidth = 2; g.beginPath(); g.moveTo(-size, -2); g.lineTo(size, -2); g.stroke();
        g.restore();
        // The eye.
        const ex = W - 120, ey = 78, open = eye === 'open' ? 1 : eye === 'warn' ? 0.25 + Math.abs(Math.sin(t * 28)) * 0.3 : 0.06;
        const ec = eye === 'open' ? C.rose : eye === 'warn' ? C.amber : C.muted;
        g.strokeStyle = ec; g.lineWidth = 3; if (eye !== 'shut') d.glow(ec, 14);
        g.beginPath(); g.moveTo(ex - 46, ey); g.quadraticCurveTo(ex, ey - 44 * open, ex + 46, ey); g.quadraticCurveTo(ex, ey + 44 * open, ex - 46, ey); g.stroke();
        if (open > 0.2) { g.fillStyle = ec; g.beginPath(); g.arc(ex, ey, 11 * open, 0, 7); g.fill(); }
        d.noGlow();
        d.text(eye === 'open' ? 'LOOKING' : eye === 'warn' ? 'TURNING' : 'AWAY', ex, ey + 44, 12, ec, 'center');
        // How much they have noticed.
        g.fillStyle = C.dim; g.fillRect(40, 60, 12, 380);
        g.fillStyle = noticed > 0.66 ? C.rose : C.amber; g.fillRect(40, 440 - 380 * noticed, 12, 380 * noticed);
        d.text('NOTICED', 46, 460, 11, C.muted, 'center');
      },
      down(m, button) { if (button === 0 && Math.hypot(m.x - wallet.x, m.y - wallet.y) < 46) held = true; },
      up(_, button) { if (button === 0) held = false; },
    };
  },
});
