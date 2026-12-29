// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The Stanley Park seawall as it is published: a level and smooth path, a wall without holes, and one line along it.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { landOf } from '../tools/rock.mjs'; import { humps } from '../tools/check-humps.mjs'; import { checkWaves, sayWaves, waves } from '../tools/check-waves.mjs'; import { Seawall, runsOf, stops, wallShape, TALL, KERB } from '../src/world/seawall.js'; import { Solid } from '../src/world/solid.js';
import { checkRailings, sayRailing } from '../tools/check-railings.mjs'; import { Crags } from '../src/city/profile.js'; import { Land } from '../src/city/land.js'; import { edgeModels } from '../src/world/edges.js';

const base = new URL('../public/data/vancouver/', import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const man = JSON.parse(readFileSync(new URL('city.json', base))), T = landOf(raw('terrain.bin'), man, base), P = T.path, { walls, lines } = runsOf(raw('seawall.bin'));

test('the path is level from side to side and never bumpy', () => {
  assert.ok(P, 'the map has paths with heights of their own'); let tilted = 0, bumpy = 0, steep = 0, n = 0;
  for (let i = 0; i + 2 < P.x.length; i++) {
    if (P.kind[i] > 1 || P.last[i] || P.last[i + 1] || P.f[i] < 63 || (P.f[i] & 63) < 63 || (P.f[i + 1] & 63) < 63 || (P.f[i + 2] & 63) < 63) continue; n++;
    const dx = P.x[i + 1] - P.x[i], dy = P.y[i + 1] - P.y[i], L = Math.hypot(dx, dy) || 1, z = (o) => T.level(P.x[i] - dy / L * o, P.y[i] + dx / L * o), a = z(0), b = T.level(P.x[i + 1], P.y[i + 1]), c = T.level(P.x[i + 2], P.y[i + 2]);
    if (Math.abs(z(1.2) - z(-1.2)) > .12) tilted++; if (Math.abs(a - 2 * b + c) > .12) bumpy++; if (Math.abs(b - a) / L > .12) steep++;
  }
  assert.ok(n > 2000, `${n} points`); assert.ok(tilted / n < .02, `${tilted} of ${n} points lean`); assert.ok(bumpy / n < .005, `${bumpy} of ${n} points bump`); assert.ok(steep / n < .01, `${steep} of ${n} points are steep`);
});

// the same for all other paths of the city (kind 2, pipeline/camber.py). They climb hills, so they may be steep, but they never lean or jolt
test('every other built path is level from side to side as well', { skip: !P?.kind.includes(2) && 'this map was made before pipeline/camber.py' }, () => {
  let tilted = 0, bumpy = 0, n = 0;
  for (let i = 0; i + 2 < P.x.length; i++) {
    if (P.kind[i] !== 2 || P.last[i] || P.last[i + 1] || [0, 1, 2].some((k) => (P.f[i + k] & 63) < 63)) continue; n++;
    const dx = P.x[i + 1] - P.x[i], dy = P.y[i + 1] - P.y[i], L = Math.hypot(dx, dy) || 1, z = (o) => T.level(P.x[i] - dy / L * o, P.y[i] + dx / L * o); if (Math.abs(z(1) - z(-1)) > .1) tilted++; if (Math.abs(P.z[i] - 2 * P.z[i + 1] + P.z[i + 2]) > .3) bumpy++;
  }
  assert.ok(n > 5000, `${n} points`); assert.ok(tilted / n < .04, `${tilted} of ${n} points lean`); assert.ok(bumpy / n < .02, `${bumpy} of ${n} points jolt`);
});

test('the granite wall has no holes, stands on its foot and follows the path', () => {
  let long = 0; assert.ok(walls.length > 5);
  for (const w of walls) for (let i = 1; i < w.length; i++) {
    const [ax, ay] = w[i - 1], [x, y, path, foot, cap] = w[i], L = Math.hypot(x - ax, y - ay); long += L; assert.ok(L > .3 && L < 3.4, `a slab of ${L} m at ${x}, ${y}`); assert.ok(path > foot && Math.abs(cap - path) < .4, `the wall at ${x}, ${y}: path ${path}, foot ${foot}, top ${cap}`);
  }
  assert.ok(long > 4000, `${long} m of wall`); const g = wallShape(walls[0].slice(0, 6), 0, 5, [0, 2, 4, 6, 8, 10]), pos = g.attributes.position; let top = -99; for (let i = 0; i < pos.count; i++) { assert.ok(Number.isFinite(pos.getX(i) + pos.getY(i) + pos.getZ(i))); top = Math.max(top, pos.getY(i)); }
  // its faces look outwards: the tops of the slabs up, the blocks towards the water, which is on the right of the run
  const nor = g.attributes.normal, st = g.attributes.stone, [a, b] = walls[0], l = Math.hypot(b[0] - a[0], b[1] - a[1]), out = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; let up = 0, down = 0;
  for (let i = 0; i < pos.count; i++) { if (st.getZ(i) === 0 && nor.getY(i) > .9) up++; if (st.getZ(i) === 0 && nor.getY(i) < -.9) down++; } assert.ok(up > 8 && down <= up, `${up} corners look up, ${down} down`);
  const first = [...Array(pos.count).keys()].filter((i) => st.getZ(i) === 1 && Math.abs(nor.getX(i) * out[0] - nor.getZ(i) * out[1]) > .5); assert.ok(first.length && first.every((i) => nor.getX(i) * out[0] - nor.getZ(i) * out[1] > 0), 'the blocks look at the water');
  assert.ok(top > walls[0][0][2] + KERB && top < walls[0][0][2] + KERB + TALL + .5);
});

test('the stone below a slab also faces a lower path on the land side', () => {
  const wall = [[0, 0, 3, .5, 3], [2, 0, 3, .5, 3]], back = (level) => {
    const g = wallShape(wall, 0, 1, [0, 2], { level }), { position, normal, stone } = g.attributes, z = [];
    for (let i = 0; i < position.count; i++) if (stone.getZ(i) === 1 && normal.getZ(i) < -.9) z.push(position.getY(i));
    g.dispose(); return z;
  };
  assert.deepEqual(back(() => 3), []);
  const slab = wallShape(wall, 0, 1, [0, 2], { level: () => 2.95 }), { position, normal } = slab.attributes;
  const innerEdge = Array.from({ length: position.count }, (_, i) => i).filter((i) => normal.getZ(i) < -.9);
  assert.ok(Math.min(...innerEdge.map((i) => position.getY(i))) <= 2.95, 'the cap ends above the bare ground');
  slab.dispose();
  const inner = back((x) => 2 + (x - 1) ** 2);
  assert.equal(inner.length, 4);
  assert.ok(Math.min(...inner) <= .5 && Math.max(...inner) >= 3 + KERB - .081);
});

test('one line divides riders and walkers, in long runs and not in pieces', () => { const all = lines.reduce((a, l) => a + l.points.length, 0); assert.ok(lines.length < 40, `${lines.length} pieces`); assert.ok(all / lines.length > 40, `${all / lines.length} points in each`); });

test('a hump is found, and neither a slope nor a step is one', () => {
  const line = (f) => Array.from({ length: 100 }, (_, i) => f(i * 2)), peak = (s) => 3 + 6 * Math.exp(-(((s - 90) / 6) ** 2));
  assert.deepEqual(humps(line(peak)).map(([i]) => i), [45]); assert.equal(humps(line((s) => 3 + s * .12)).length, 0); assert.equal(humps(line((s) => (s > 100 ? 7 : 3))).length, 0); assert.equal(humps(line((s) => 3 + .6 * Math.sin(s / 9))).length, 0);
});

test('the walks along the quays are flat: they neither wave nor lean, least of all at the marina in Coal Harbour', () => {
  const all = checkWaves(), marina = all.find((q) => q.name === 'Coal Harbour marina'), sum = (k) => all.reduce((a, q) => a + q[k].length, 0); assert.ok(all.length > 8, `${all.length} walks`);
  assert.equal(marina.wave.length + marina.lean.length, 0, sayWaves([marina])); assert.ok(marina.high - marina.low < .3, sayWaves([marina])); assert.ok(sum('wave') < 120 && sum('lean') < 150, sayWaves(all));
  const line = Array.from({ length: 80 }, (_, i) => [i, 0]); assert.ok(waves(line, (x) => 3 + .3 * Math.sin(x / 4)).wave.length > 20); assert.equal(waves(line, (x) => 3 + x * .05).wave.length, 0); assert.ok(waves(line, (x, y) => 3 + y * .1).lean.length > 60);
});

test('no railing stands across a path, and the sides of footbridges have no corners', () => {
  const { pieces, sides, wrong } = checkRailings('vancouver'); assert.ok(pieces > 3000, `${pieces} pieces of railing`); assert.ok(sides > 300, `${sides} m of footbridge sides`);
  assert.equal(wrong.length, 0, wrong.map(sayRailing).join('; '));
});

test('the granite wall is open where a pier begins', () => {
  const { wharves } = JSON.parse(readFileSync(new URL('../cities/vancouver/models/wharves.json', import.meta.url))), within = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }; let open = 0;
  for (const w of walls) for (let i = 1; i < w.length; i++) { const [ax, ay, path, , cap] = w[i - 1], [bx, by] = w[i], x = (ax + bx) / 2, y = (ay + by) / 2; if (!wharves.some(([, p]) => within(p, x, y))) continue; open++; assert.ok(cap + TALL < path + .12, `a slab across the pier at ${x.toFixed(1)}, ${y.toFixed(1)}`); }
  assert.ok(open > 2, `${open} slabs at a pier`);
});

test('what stops a rider at the granite slabs stays at the slabs, and never runs across the city', () => {
  const W = new Solid(), all = new Set(); new Seawall({ add() {} }, raw('seawall.bin'), { city: W }); for (const l of W.walls.values()) for (const w of l) all.add(w);
  assert.ok(all.size > 500, `${all.size} pieces`); for (const w of all) { assert.ok(Math.hypot(w.bx - w.ax, w.by - w.ay) < 20, `from ${w.ax}, ${w.ay} to ${w.bx}, ${w.by}`); assert.ok(w.top - w.bot > .3 && w.top - w.bot < 6, `from ${w.bot} up to ${w.top}`); }
  assert.equal(stops(walls).length % 6, 0); assert.throws(() => W.addWalls(new Float32Array(5), 'x', 2)); assert.throws(() => W.addWalls(new Float32Array(6), 'x', 0)); const said = console.error; console.error = () => {}; try { W.addWalls(new Float32Array([0, 0, 900, 0, 3]), 'slipped', 0); } finally { console.error = said; } assert.ok(![...W.walls.values()].flat().some((w) => w.id === 'slipped'));
});

test('a planted bank keeps its height and says that it is no cliff', () => {
  const N = 401, make = (bank) => { const c = new Crags(), d = new Uint16Array(N * N); for (let j = 0; j < N; j++) for (let i = 0, a = 0; i < N; i++) { const h = 2300 + i * 2 + (bank ? 32768 : 0); d[j * N + i] = h - a & 65535; a = h; } c.add(400, 800, d); return c; }, cliff = make(false), bank = make(true);
  for (const [x, y] of [[410, 810], [600.5, 900.25], [799, 1199]]) { assert.ok(Math.abs(cliff.at(x, y) - bank.at(x, y)) < 1e-9); assert.ok(Math.abs(bank.at(x, y) - (3 + (x - 400) * .02)) < .011); assert.equal(bank.bank, true); assert.equal(cliff.bank, false); }
});

test('rock is kept in small patches, with every height as the file has it', () => {
  const N = 401, h = new Uint16Array(N * N), d = new Uint16Array(N * N), put = (x0, y0, w) => { for (let j = y0; j <= y0 + w; j++) for (let i = x0; i <= x0 + w; i++) h[j * N + i] = 2000 + (i * 37 + j * 91) % 900 + (i % 3 ? 0 : 32768); }; put(0, 0, 5); put(13, 60, 9); put(394, 394, 6); h[200 * N + 200] = 2500;
  for (let j = 0; j < N; j++) for (let i = 0, a = 0; i < N; i++) { d[j * N + i] = h[j * N + i] - a & 65535; a = h[j * N + i]; } const c = new Crags(); c.add(-800, 400, d); let size = 0; for (const t of c.tiles.values()) size += t.at.byteLength + t.z.byteLength; assert.ok(size < 7000, `${size} bytes`); let n = 0;
  for (let j = 0; j < 400; j++) for (let i = 0; i < 400; i++) { const k = j * N + i, z = [k, k + 1, k + N, k + N + 1].map((q) => h[q] & 32767), at = c.at(-800 + i + .25, 400 + j + .5); if (!z.every(Boolean)) { assert.equal(at, null); continue; } n++; assert.ok(Math.abs(at - (((z[0] * .75 + z[1] * .25) * .5 + (z[2] * .75 + z[3] * .25) * .5) / 100 - 20)) < 1e-9, `${i}, ${j}`); assert.equal(c.bank, h[k] > 32767); }
  assert.equal(n, 25 + 81 + 36);
});

test('seat walls add no step to the paving behind them', () => {
  // Compare with the same walk without its steep banks. A step already present where two walks meet is independent of the wall.
  const open = new Land(T.parts(), man.extent); open.crags = T.crags;
  open.path.f = P.f.map((f, i) => P.kind[i] === 0 && (f & 192) === 192 ? f & 63 : f);
  let pieces = 0, held = 0;
  for (const [i, j] of man.tiles) {
    const d = raw(`tiles/${i}_${j}.bin`);
    for (let k = 0, o = 0; k < d.dedgen.length; o += d.dedgen[k++] * 2) {
      if ((d.dedgek[k] & 63) !== 5) continue;
      for (let q = o; q + 2 < o + d.dedgen[k] * 2; q += 2) {
        const x = d.meta.x + d.dedge[q] / 50, y = d.meta.y + d.dedge[q + 1] / 50;
        const dx = (d.dedge[q + 2] - d.dedge[q]) / 50, dy = (d.dedge[q + 3] - d.dedge[q + 1]) / 50, L = Math.hypot(dx, dy);
        if (!L) continue; pieces++;
        // The land is on the left. Include both ends, with no more than 5 cm between samples.
        for (const off of [.35, .5, .75, 1, 1.25, 1.5, 1.75, 2]) {
          let last, plain;
          for (let n = 0; n <= Math.ceil(L / .05); n++) {
            const s = Math.min(L, n * .05), a = x + (dx * s - dy * off) / L, b = y + (dy * s + dx * off) / L;
            const z = T.level(a, b), h = open.level(a, b);
            if (Math.abs(z - h) > .01) held++;
            if (n && (z !== h || last !== plain)) assert.ok(Math.abs(z - last) < .08, `step at ${a}, ${b} from ${last} to ${z}`);
            last = z; plain = h;
          }
        }
      }
    }
  }
  assert.ok(pieces > 0, 'no seat walls in the tiles');
  assert.ok(held > 0, 'no bank held by a seat wall');
});

test('where a low wall holds the lawn beside a quay, the walk is level right up to it', () => {
  let n = 0, off = 0; for (let i = 0; i + 1 < P.x.length; i++) {
    if (P.kind[i] > 1 || P.last[i] || (P.f[i] & 192) !== 192 || (P.f[i + 1] & 192) !== 192 || (P.f[i] & 63) < 63 || (P.f[i + 1] & 63) < 63) continue; n++;
    const dx = P.x[i + 1] - P.x[i], dy = P.y[i + 1] - P.y[i], L = Math.hypot(dx, dy) || 1, z = (o) => T.level(P.x[i] + dx / 2 - dy / L * o, P.y[i] + dy / 2 + dx / L * o); if (Math.abs(z(2.4) - z(-2.4)) > .12) off++;
  }
  assert.ok(n > 100, `${n} pieces beside a seat wall`); assert.ok(off / n < .04, `${off} of ${n} lean`);      // 115 since the marina walk in Yaletown is paved up to its trees, 2 of them lean
});

test('a boat shed or an office on a dock stands on the water, not on the sea bed', () => {
  const low = []; for (const f of readdirSync(new URL('tiles/', base)).filter((n) => n.endsWith('.bin'))) { const d = raw(`tiles/${f}`); for (let i = 0; i < (d.bz?.length || 0); i += 4) { const z = d.bz[i] / 100 - 20; if (z < man.seaLevel) low.push(`${f} ${z.toFixed(1)}`); } }
  assert.deepEqual(low.slice(0, 5), [], `${low.length} of them`);
});

test('the map knows how far every boulder reaches, seen from above', () => {
  const text = readFileSync(new URL('../pipeline/seams.py', import.meta.url), 'utf8').match(/OUTLINE = \{[^\n]*\n([\s\S]*?)\}\n/)[1], models = edgeModels();
  for (const [kind, name] of [[34, 'rockSmall'], [35, 'rock'], [36, 'rockBig'], [37, 'riprap']]) {
    const line = [...text.match(new RegExp(`${kind}: \\[(.*?)\\]`))[1].matchAll(/\((-?[\d.]+), (-?[\d.]+)\)/g)].map((m) => [+m[1], +m[2]]), m = models[name], turn = Math.sign(line.reduce((n, [x, y], i) => { const [u, v] = line[(i + 1) % line.length]; return n + x * v - u * y; }, 0));
    const seen = [m, m.userData.near(), m.userData.mid()].flatMap((g) => { const p = g.attributes.position; return Array.from({ length: p.count }, (_, i) => [p.getX(i), -p.getZ(i)]); }); assert.ok(line.length > 6 && seen.length > 300, name);
    line.forEach((a, i) => { const b = line[(i + 1) % line.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const out = Math.max(...seen.map(([x, y]) => -turn * ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / L)); assert.ok(Math.abs(out) < .035, `${name}: its side ${i} is ${(out * 100).toFixed(0)} cm off`); });
  }
});
