// The games in a real browser with a made-up game around them. Needs Playwright,
// not FasterMP:
//   node --test tests/page.test.mjs
// PLAYWRIGHT=<path to the playwright module>, CHROME=<path to a browser> when
// they aren't found by themselves. SHOTS=<folder> also saves pictures.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const url = pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), '../onyx_minigames/ui/index.html')).href;
const shots = process.env.SHOTS;
let browser;
before(async () => {
  browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  if (shots) mkdirSync(shots, { recursive: true });
});
after(() => browser?.close());

// A page that keeps what the games tell the game's side, and can play them.
async function open() {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(() => {
    window.told = [];
    window.fetch = (path, init) => { window.told.push({ path, ...JSON.parse(init.body) }); return Promise.resolve({ ok: true }); };
  });
  await page.goto(url);
  await page.evaluate(() => {
    const v = document.getElementById('view');
    const mouse = (type, x, y, button = 0) => {
      const b = v.getBoundingClientRect();
      dispatchEvent(new MouseEvent(type, { clientX: b.left + x * b.width / 960, clientY: b.top + y * b.height / 540, button, bubbles: true }));
    };
    const key = (k) => { dispatchEvent(new KeyboardEvent('keydown', { key: k })); dispatchEvent(new KeyboardEvent('keyup', { key: k })); };
    // Calls play(state, hands, run) every frame while a game is on.
    window.bot = (play) => {
      const memory = {};
      const loop = () => {
        const r = Minigames.run;
        if (!r || r.over) return;
        if (r.intro <= 0) play(r.game.state(), { mouse, key, memory }, r);
        requestAnimationFrame(loop);
      };
      loop();
    };
  });
  const start = (name, options, id = 't1') => page.evaluate((m) => postMessage(m), { type: 'start', id, name, options });
  const told = async (ms = 30000) => {
    await page.waitForFunction(() => window.told.length > 0, null, { timeout: ms });
    return page.evaluate(() => window.told.shift());
  };
  return { page, errors, start, told };
}

const bots = {
  tension: (s, { mouse, key }) => {
    const p = s.pins.find((q) => !q.set);
    if (!p) return;
    mouse('mousemove', p.x, 300);
    if (Math.abs(p.h - p.target) < s.band * 0.3) key(' ');
    else mouse(p.h < p.target ? 'mousedown' : 'mouseup', p.x, 300);
  },
  echo: (s, { mouse, memory }) => {
    if (memory.done !== s.done) { memory.done = s.done; memory.a = s.targets[s.done] - s.need * 0.8; }
    const to = s.targets[s.done];
    if (Math.abs(memory.a - to) > 0.03) memory.a += s.need * 0.03; else memory.a = to;
    mouse('mousemove', s.cx + Math.cos(memory.a) * 110, s.cy + Math.sin(memory.a) * 110);
  },
  splice: (s, { mouse }) => mouse('mousemove', (s.tf - s.F0) / (s.F1 - s.F0) * 960, (1 - (s.ta - s.A0) / (s.A1 - s.A0)) * 540),
  relay: (s, { mouse }) => {
    const here = s.path[s.path.length - 1], far = new Map([[s.goal, 0]]), todo = [s.goal];
    const next = (k) => s.edges.filter((e) => e.a === k || e.b === k).map((e) => [e, e.a === k ? e.b : e.a]).filter(([, o]) => !s.nodes[o].wall);
    while (todo.length) { const k = todo.shift(); for (const [, o] of next(k)) if (!far.has(o)) { far.set(o, far.get(k) + 1); todo.push(o); } }
    const step = next(here).find(([e, o]) => far.get(o) < far.get(here) && s.lit(e, s.clock));
    if (step) mouse('mousedown', s.nodes[step[1]].x, s.nodes[step[1]].y);
  },
  lift: (s, { mouse, memory }) => {
    const w = s.wallet;
    if (!memory.held) { memory.held = true; mouse('mousemove', w.x, w.y); return mouse('mousedown', w.x, w.y); }
    if (s.eye !== 'shut') return mouse('mousemove', w.x, w.y);
    const y = w.y - 14;
    mouse('mousemove', s.centre(Math.max(y, s.top)), y);
  },
  mirror: (s, { mouse, memory }) => {
    if (memory.plan) { const k = memory.plan.shift(); if (k !== undefined) mouse('mousedown', s.px(k % s.cols), s.py(Math.floor(k / s.cols))); return; }
    const keys = [...s.mirrors.keys()];
    const good = (flip) => {
      const map = new Map(s.mirrors); for (const k of flip) map.set(k, -map.get(k));
      const t = s.trace(map); return t.out && t.out.x === s.exit.x && t.out.y === s.exit.y;
    };
    const search = (flip, from, left) => {
      if (good(flip)) return flip;
      if (!left) return null;
      for (let i = from; i < keys.length; i++) { const f = search([...flip, keys[i]], i + 1, left - 1); if (f) return f; }
      return null;
    };
    for (let n = 1; n <= 6 && !memory.plan; n++) memory.plan = search([], 0, n);
  },
  overload: (s, { mouse }) => {
    const c = s.cells.find((q) => q.level > 0.78);
    if (c) mouse('mousedown', c.x, 200);
  },
  bore: (s, { mouse, memory }) => {
    mouse('mousemove', (s.drift + 1) / 2 * 960, 300);
    if (s.heat > 0.7) memory.cool = true; else if (s.heat < 0.25) memory.cool = false;
    mouse(memory.cool ? 'mouseup' : 'mousedown', (s.drift + 1) / 2 * 960, 300);
  },
  reels: (s, { key }) => {
    const r = s.reels.find((q) => !q.locked);
    if (r && ((Math.round(r.pos) % s.LEN) + s.LEN) % s.LEN === r.want && Math.abs(r.pos - Math.round(r.pos)) < 0.25) key(' ');
  },
  steady: (s, { mouse }) => mouse('mousemove', 480 + Math.max(-1, Math.min(1, (-4 * s.x - 3 * s.v - s.push) / 3)) * 300, 300),
  defuse: (s, { mouse, memory }) => {
    memory.n = (memory.n || 0) + 1;
    if (memory.n % 10 === 0) mouse('mousedown', 250, s.wires[s.order[s.done]].y);
  },
  sneak: (s, { mouse }) => {
    const safe = (x, y) => {
      for (let t = s.clock; t < s.clock + 0.5; t += 0.05) for (const l of s.lights) { const p = s.where(l, t); if (Math.hypot(p.x - x, p.y - y) < p.r + 16) return false; }
      return true;
    };
    const { x, y } = s.me;
    const way = [[1, 0], [1, -1], [1, 1], [0, 0], [0, -1], [0, 1], [-1, 0], [-1, -1], [-1, 1]].find(([dx, dy]) => y + dy * 30 > 20 && y + dy * 30 < 520 && safe(x + dx * 30, y + dy * 30));
    if (!way || (!way[0] && !way[1])) return mouse('mouseup', x, y);
    mouse('mousemove', x + way[0] * 80, y + way[1] * 80); mouse('mousedown', x + way[0] * 80, y + way[1] * 80);
  },
};

for (const [name, play] of Object.entries(bots)) {
  test(`${name}: shows, and can be won`, async () => {
    const { page, errors, start, told } = await open();
    // Some games have luck in them: the board, the links. Three tries.
    let result;
    for (let i = 0; i < 3 && !result?.success; i++) {
      await start(name, { intro: i > 0 ? false : undefined, sound: false }, `try${i}`);
      if (i === 0) {
        await page.waitForTimeout(1500);
        const drawn = await page.evaluate(() => {
          const d = document.getElementById('view').getContext('2d').getImageData(0, 0, 960, 540).data;
          let n = 0; for (let k = 3; k < d.length; k += 4) if (d[k]) n++;
          return n;
        });
        assert.ok(drawn > 2000, `${name} drew almost nothing (${drawn})`);
        if (shots) await page.screenshot({ path: join(shots, `${name}.png`) });
      }
      await page.evaluate((code) => window.bot(eval(`(${code})`)), play.toString());
      result = await told(60000);
      assert.equal(result.id, `try${i}`);
      await page.waitForFunction(() => !Minigames.run);
    }
    assert.equal(result.success, true, `${name} wasn't won: ${JSON.stringify(result)}`);
    assert.ok(result.ms > 0);
    assert.deepEqual(errors, []);
    await page.close();
  });
}

test('every game in the page is one the scripts know, and the other way round', async () => {
  const { page } = await open();
  const { readFileSync } = await import('node:fs');
  const here = dirname(fileURLToPath(import.meta.url));
  const luau = readFileSync(join(here, '../onyx_minigames/games.luau'), 'utf8');
  const known = [...luau.matchAll(/^\s{4}(\w+) = \{ time = (\d+)/gm)].map((m) => [m[1], Number(m[2])]);
  const inPage = await page.evaluate(() => Minigames.names);
  assert.deepEqual(known.map((k) => k[0]).sort(), [...inPage].sort());
  // The same time on both sides.
  for (const [name, time] of known) {
    await page.evaluate((m) => postMessage(m), { type: 'start', id: 'x', name, options: { sound: false } });
    await page.waitForFunction((n) => Minigames.run?.name === n, name);
    assert.equal(await page.evaluate(() => Minigames.run.time), time / 1000, name);
  }
  const manifest = readFileSync(join(here, '../onyx_minigames/resource.toml'), 'utf8');
  for (const name of inPage) assert.ok(manifest.includes(`"ui/games/${name}.js"`), `${name}.js isn't in resource.toml`);
  await page.close();
});

test('time runs out, Esc gives up, an unknown game, a second start, stop', async () => {
  const { page, errors, start, told } = await open();
  await start('splice', { time: 3000, intro: false, sound: false });
  const slow = await told();
  assert.equal(slow.id, 't1'); assert.equal(slow.success, false); assert.equal(slow.reason, 'time');
  assert.ok(slow.ms >= 3000 && slow.ms < 3200, String(slow.ms));
  await page.waitForFunction(() => !Minigames.run);
  assert.equal(await page.isHidden('#stage'), true);

  await start('mirror', { sound: false }, 't2');
  await page.waitForTimeout(300);
  await page.keyboard.press('Escape');
  const left = await told();
  assert.equal(left.id, 't2'); assert.equal(left.success, false); assert.equal(left.reason, 'cancel');
  await page.waitForFunction(() => !Minigames.run);

  await start('nothing', null, 't3');
  assert.deepEqual(await told(), { path: '/done', id: 't3', success: false, reason: 'unknown' });

  // A second one while one is on: the first is told as lost.
  await start('relay', { sound: false }, 't4');
  await page.waitForTimeout(200);
  await start('lift', { sound: false }, 't5');
  const replaced = await told();
  assert.equal(replaced.id, 't4'); assert.equal(replaced.success, false); assert.equal(replaced.reason, 'replaced');
  assert.equal(await page.evaluate(() => Minigames.run.name), 'lift');

  // Stopped from the game's side: the page says nothing, that side knows.
  await page.evaluate(() => postMessage({ type: 'stop' }));
  await page.waitForFunction(() => !Minigames.run);
  assert.equal(await page.evaluate(() => window.told.length), 0);

  // Options that make no sense fall back to the game's own.
  await start('tension', { pins: 'many', time: 'soon', sound: false }, 't6');
  await page.waitForFunction(() => Minigames.run?.name === 'tension');
  assert.equal(await page.evaluate(() => Minigames.run.game.state().pins.length), 4);
  assert.equal(await page.evaluate(() => Minigames.run.time), 30);
  assert.deepEqual(errors, []);
  await page.close();
});
