// Relay: hop through the network before the trace reaches you. Created by BlckPhantom
// Links switch on and off. You can only hop along one that is on. The trace
// follows your exact path, so every wait costs you.
Minigames.add('relay', {
  title: 'Relay',
  how: 'Hop from node to node to the amber core. Links only carry you while they are lit. The red trace follows your path.',
  hint: 'Click a node next to yours when the link to it is lit. Red nodes are firewalls. <kbd>Esc</kbd> gives up.',
  defaults: { time: 30000, cols: 6, rows: 4, walls: 3, traceDelay: 2500, traceStep: 650, pulse: 1 },
  make(o, api) {
    const { W, H, C, rand, pick, clamp, beep } = api, d = Minigames.draw;
    const cols = clamp(Math.round(o.cols), 3, 9), rows = clamp(Math.round(o.rows), 2, 5);
    const delay = clamp(o.traceDelay, 0, 20000) / 1000, step = clamp(o.traceStep, 150, 5000) / 1000, pulse = clamp(o.pulse, 0.3, 3);
    const id = (c, r) => c * rows + r;
    let nodes, edges, start, goal;
    function build(walls) {
      nodes = []; edges = [];
      for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
        nodes.push({ c, r, x: 110 + c * (W - 220) / (cols - 1), y: 80 + (r + (c % 2 ? 0.5 : 0)) * (H - 190) / Math.max(1, rows - 0.5), wall: false });
      }
      const link = (a, b) => edges.push({ a, b, p: rand(1.5, 2.7) / pulse, ph: rand(0, 1), duty: rand(0.5, 0.62) });
      for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
        if (r + 1 < rows) link(id(c, r), id(c, r + 1));
        if (c + 1 < cols) {
          link(id(c, r), id(c + 1, r));
          const o2 = c % 2 ? r + 1 : r - 1;
          if (o2 >= 0 && o2 < rows) link(id(c, r), id(c + 1, o2));
        }
      }
      start = id(0, pick(rows)); goal = id(cols - 1, pick(rows));
      for (let i = 0; i < walls; i++) { const k = pick(nodes.length); if (k !== start && k !== goal) nodes[k].wall = true; }
      // Is there a way through?
      const seen = new Set([start]), todo = [start];
      while (todo.length) {
        const k = todo.pop();
        for (const e of edges) {
          const other = e.a === k ? e.b : e.b === k ? e.a : -1;
          if (other >= 0 && !seen.has(other) && !nodes[other].wall) { seen.add(other); todo.push(other); }
        }
      }
      return seen.has(goal);
    }
    let walls = clamp(Math.round(o.walls), 0, Math.floor(cols * rows / 3));
    for (let tries = 0; !build(walls); tries++) if (tries % 20 === 19 && walls > 0) walls--;
    const path = [start];
    let trace = -1, clock = 0, deny = 0, denied = -1;
    const lit = (e, t) => ((t / e.p + e.ph) % 1) < e.duty;
    const edge = (a, b) => edges.find((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a));
    return {
      // For the tests.
      state: () => ({ nodes, edges, path, goal, clock, lit }),
      update(dt, t) {
        clock = t; deny = Math.max(0, deny - dt);
        const at = t < delay ? -1 : Math.floor((t - delay) / step);
        if (at > trace) { trace = at; beep(120, 40, 'square', 0.03); }
        if (trace >= path.length - 1) api.lose('The trace found you.');
      },
      draw(g, t) {
        d.grid();
        const here = path[path.length - 1];
        for (const e of edges) {
          const a = nodes[e.a], b = nodes[e.b], on = lit(e, t) && !a.wall && !b.wall, mine = e.a === here || e.b === here;
          g.strokeStyle = on ? C.teal : C.dim; g.globalAlpha = on ? (mine ? 1 : 0.4) : 0.5; g.lineWidth = on && mine ? 4 : 1.5;
          if (on && mine) d.glow(C.teal, 10);
          g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); d.noGlow();
        }
        g.globalAlpha = 1;
        // Where the trace has been.
        const shown = Math.min(trace, path.length - 1);
        if (shown >= 0) {
          g.strokeStyle = C.rose; g.lineWidth = 5; d.glow(C.rose, 12); g.beginPath();
          for (let i = 0; i <= shown; i++) g[i ? 'lineTo' : 'moveTo'](nodes[path[i]].x, nodes[path[i]].y);
          g.stroke(); d.noGlow();
        }
        nodes.forEach((nd, k) => {
          const isGoal = k === goal, isHere = k === here;
          const color = nd.wall ? C.rose : isGoal ? C.amber : isHere ? C.teal : C.muted;
          if (isHere || isGoal) d.glow(color, 16);
          g.fillStyle = isHere ? C.teal : 'rgba(2,11,10,.95)'; g.strokeStyle = color; g.lineWidth = 2.5;
          d.hex(nd.x, nd.y, isHere ? 21 : isGoal ? 20 : 15, t * (isGoal ? 0.8 : 0)); g.fill(); g.stroke(); d.noGlow();
          if (nd.wall) { g.beginPath(); g.moveTo(nd.x - 6, nd.y - 6); g.lineTo(nd.x + 6, nd.y + 6); g.moveTo(nd.x + 6, nd.y - 6); g.lineTo(nd.x - 6, nd.y + 6); g.stroke(); }
          if (k === denied && deny > 0) { g.strokeStyle = C.rose; d.hex(nd.x, nd.y, 26); g.stroke(); }
        });
        const left = delay - t;
        d.text(left > 0 ? `TRACE IN ${left.toFixed(1)}` : `TRACE ${Math.max(0, path.length - 1 - trace)} BEHIND`, W / 2, H - 26, 13, left > 0 ? C.muted : C.rose, 'center');
      },
      down(m, button) {
        if (button !== 0) return;
        const k = nodes.findIndex((nd) => Math.hypot(nd.x - m.x, nd.y - m.y) < 30);
        const here = path[path.length - 1];
        if (k < 0 || k === here) return;
        const e = edge(here, k);
        if (!e) return;
        if (nodes[k].wall || !lit(e, clock)) { deny = 0.25; denied = k; return beep(180, 60, 'square', 0.03); }
        path.push(k); beep(520 + path.length * 30, 50, 'triangle');
        if (k === goal) api.win();
      },
    };
  },
});
