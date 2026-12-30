// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Check the trees one at a time, so another trunk or a nearby wall can't answer for them.
// At each pond try the wheels and feet on the height grid, with the bridges and lookouts in place.
// usage: node tools/check-trunks.mjs [city]
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js';
import { landOf } from './rock.mjs';
import { Autopilot, close } from '../src/play/autopilot.js';
import { Rider } from '../src/play/rider.js';
import { radius } from '../src/play/trunks.js';
import { Swim } from '../src/play/swim.js';
import { Skyline } from '../src/world/skyline.js';
import { Site } from '../src/world/site.js';
import { planted } from '../src/world/greenery.js';
import { read, lakesOf, afloat } from '../src/world/trails.js';
import { lay, stand } from '../src/world/trailside.js';
import { whole } from '../src/core/bits.js';
import { Network } from '../src/life/network.js';
import { Streets } from '../src/play/streets.js';

// Index the routes by 16 m squares. At a bend check the whole segment between points.
function routes(net, streets, man, trails) {
  const cells = new Map(), key = (x, y) => x * 65536 + y;
  function add(kind, p, e, next) {
    for (let i = 2; i < p.length; i += 2) {
      const x = p[i - 2], y = p[i - 1], u = p[i], v = p[i + 1], s = { kind, e, next, x, y, dx: u - x, dy: v - y };
      for (let j = Math.floor((Math.min(y, v) - 3) / 16); j <= (Math.max(y, v) + 3) / 16; j++) for (let k = Math.floor((Math.min(x, u) - 3) / 16); k <= (Math.max(x, u) + 3) / 16; k++) {
        const id = key(k, j), l = cells.get(id); if (l) l.push(s); else cells.set(id, [s]);
      }
    }
  }
  for (const w of net.walks) add(['sidewalk', 'crossing', 'path'][w.kind], w.line.p);
  for (const p of streets.ways) add('bike or foot map', p);
  for (const q of man.quays || []) add('seawall', q.line.flat());
  for (const l of trails?.lines || []) add('trail', l.p.flat());
  for (const l of trails?.walks || []) add('named walk', l.p.flat());
  for (const e of net.edges) {
    if (e.inner) continue;
    const k = e.lanes - 1, p = [], q = {}, end = e.L - e.t1;
    for (let d = e.t0; d < end + 4; d += 4) { e.line.at(Math.min(d, end), net.lane(e, k), q); p.push(q.x, q.y); }
    add('automatic lane', p, e);
    for (const next of e.next) if (next.e.next.length && !next.e.link) add('automatic turn', net.turn(e, k, next.e, next.e.lanes - 1).line.p, e, next.e);
  }
  return { add, near: (x, y) => cells.get(key(Math.floor(x / 16), Math.floor(y / 16))) || [] };
}

// Start on the real incoming lane and ask for that turn. Isolate this trunk just as in the
// direct collision test. No traffic or red lights, and no recovery onto another street.
function passes(net, e, next, tree, man) {
  const [x, y] = tree, city = { man, version: 1, trees: { every: true }, near: () => [{ cars: [], trees: tree }], wallsNear: () => [] };
  const r = new Rider(city, { ground: () => 0, surface: () => 0 }), pilot = new Autopilot(r, { quays: [] }, net, { clock: 0 });
  pilot.start(); pilot.last = { e, k: e.lanes - 1 };
  const start = Math.max(e.t0, (next ? e.L - e.t1 : close(e.line, x, y).s) - 18);
  if (next) pilot.pick = (choices) => choices.find((q) => q.t.e === next) || choices[0];
  pilot.lay(start); pilot.gate = null;
  const way = pilot.way, q = {}, keys = { glance: [0, 0] }, end = close(way, x, y).s;
  way.at(0, 0, q); r.a = q.a; r.place(q.x, q.y); r.v = 3;
  for (let i = 0; i < 450; i++) {
    if (pilot.drive(1 / 30, keys) || pilot.tries) return false;
    r.update(1 / 30, keys);
    if (pilot.way !== way || pilot.s >= end + 3) return Math.hypot(x - r.x, y - r.y) > 1 && (!next || pilot.last.e === next || pilot.next?.e === next);
  }
  return false;
}

// Cross the widest open span on scan lines through each pond. Follow it from dry bank to dry bank
// in both directions and ask the real rider at intervals along the entire line, even beyond the first splash.
function crossings(sky, t, man, note) {
  const floors = t.floors, r = new Rider({ man, near: () => [], wallsNear: () => [], version: 1 }, t); r.sky = sky; r.swim = new Swim(r);
  const keys = { go: 1, turn: 0 };
  for (const l of sky.ponds) {
    const [x0, y0, x1, y1] = l.b, p = l.p; let longest = 0, left, right, y, dry = false;
    t.floors = floors.filter((f) => f.x0 <= x1 + 4 && f.y0 <= y1 + 4 && f.x1 >= x0 - 4 && f.y1 >= y0 - 4);
    for (let row = 0; row < 21; row++) {
      const v = y0 + (y1 - y0) * (row + .5) / 21, hits = [];
      for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > v) !== (p[j + 1] > v)) hits.push(p[i] + (p[j] - p[i]) * (v - p[i + 1]) / (p[j + 1] - p[i + 1]));
      hits.sort((a, b) => a - b);
      for (let i = 1; i < hits.length; i += 2) if (!dry || hits[i] - hits[i - 1] > longest) {
        const mid = (hits[i - 1] + hits[i]) / 2;
        const built = t.surface(mid, v, Infinity, true);
        if (sky.ford(l, mid, v) || built >= l.z && built !== t.ponds?.at(mid, v)) continue;
        // Two outlines may share an edge. A start in the next pond tests that pond's
        // depth instead of the approach from land. Prefer a span with two dry banks.
        const banks = sky.lake(hits[i - 1] - .5, v, sky.ponds) === null && sky.lake(hits[i] + .5, v, sky.ponds) === null;
        if (!banks && (dry || hits[i] - hits[i - 1] <= longest)) continue;
        left = hits[i - 1]; right = hits[i]; longest = right - left; y = v; dry = banks;
      }
    }
    if (!longest) { note('untested', x0, y0); continue; }
    const n = Math.ceil(longest / .5);
    for (const walk of [false, true]) {
      const kind = walk ? 'walk' : 'ride'; let failed = false, wet = false;
      const safe = () => walk ? r.swim.afloat || (!sky.swimming.includes(l) && r.lost?.wet) : r.lost?.wet && !r.swim.on;
      for (let i = 0; i < n; i++) {
        const x = left + longest * (i + .5) / n;
        const built = t.surface(x, y, Infinity, true);
        if (sky.ford(l, x, y) || built >= l.z && built !== t.ponds?.at(x, y)) continue;
        wet = true; r.lost = null; r.walk = walk; r.place(x, y); r.good = [left - 1, y, 0]; r.a = 0; r.update(1 / 60, keys);
        if (!safe() && !failed) { note(kind, x, y); failed = true; }
      }
      if (!wet) note('untested', left, y);
      for (const sign of [1, -1]) {
        const start = sign > 0 ? left - .5 : right + .5;
        r.walk = walk; r.place(start, y); r.a = sign > 0 ? 0 : Math.PI; r.v = 3; r.good = [start, y, r.a]; r.lost = null;
        for (let i = 0; i < 120 && !r.lost && !r.swim.afloat && sign * (r.x - start) < longest + 1; i++) r.update(1 / 30, keys);
        if (!safe()) note(kind + ' entry', start, y);
      }
    }
    note('sampled', left, y);
  }
  t.floors = floors;
}

// Measure the path inside each water outline before the crossing makes it dry.
// A bridge or other floor already above the water contributes nothing.
export function opened(city, sky, note) {
  for (const [i, lake] of sky.ponds.entries()) {
    if (!lake.fords) continue;
    const outline = [lake];
    let length = 0, at;
    for (const { x, y, dx, dy } of lake.fords) {
      const span = Math.hypot(dx, dy), n = Math.ceil(span * 10);
      let wet = 0;
      for (let j = 0; j < n; j++) {
        const u = (j + .5) / n, a = x + dx * u, b = y + dy * u;
        if (sky.lake(a, b, outline) === null || sky.t.surface(a, b, Infinity, true) >= lake.z || sky.t.deck?.(a, b) != null) continue;
        wet++; at ||= [a, b];
      }
      if (wet) length += span * wet / n;
    }
    // Vancouver pond 29 has 164.6 m of path inside its outline, sampled every 10 cm.
    if (length > (city === 'vancouver' && i === 29 ? 168.5 : 3)) note('long ford', ...at);
  }
}

// Follow every forest trail, named walk and timber bridge, including the gaps cut out
// of water outlines for fords. Check the tops of the landing platforms as well.
function footways(trails, net, streets, sky, note) {
  const check = (x, y) => {
    if (sky.pond(x, y, Infinity) !== null) note('path in water', x, y);
  };
  function follow(line) {
    for (let i = 2; i < line.length; i += 2) {
      const x = line[i - 2], y = line[i - 1], dx = line[i] - x, dy = line[i + 1] - y, n = Math.ceil(Math.hypot(dx, dy) * 2);
      for (let j = 0; j < n; j++) check(x + dx * j / n, y + dy * j / n);
    }
    check(line.at(-2), line.at(-1));
  }
  for (const w of net.walks) follow(w.line.p);
  for (const p of streets.ways) follow(p);
  if (!trails) return;
  for (const l of [...trails.lines, ...trails.walks]) follow(l.p.flat());
  for (const q of trails.things) {
    if (q.kind === 'bridge') follow(q.line.flat());
    if (q.kind === 'deck') check(...q.at);
  }
}

export async function checkTrunks(city) {
  const base = new URL(`../public/data/${city}/`, import.meta.url), json = (u) => JSON.parse(readFileSync(u)), man = json(new URL('city.json', base));
  const raw = (file) => { const b = gunzipSync(readFileSync(new URL(file, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
  const t = landOf(raw('terrain.bin'), man, base), sky = new Skyline(t, raw('maps.bin'), man);
  const trails = existsSync(new URL('trails.bin', base)) && read(raw('trails.bin')), extra = [];
  for (const name of man.models) {
    const s = new Site(t); (await import(`../cities/${city}/models/${name}.js`)).build(s);
    if (s.tiles.length) t.addLand(s.tiles); for (const f of s.floors) t.addFloor(f); extra.push(...s.planted);
  }
  const file = new URL(`../cities/${city}/greenery.json`, import.meta.url);
  if (existsSync(file)) extra.push(...planted(json(file), () => 0).filter((p) => p[5] == null));
  if (trails) stand(whole(lay(trails, { terrain: t, water: afloat(lakesOf(man)) })), { terrain: t, city: { addWalls() {} } });
  const tree = new Float32Array(6), tile = { trees: tree, cars: [] }, world = { man, trees: { every: true }, near: () => [tile], wallsNear: () => [] };
  const r = new Rider(world, { surface: () => 0 }), swaps = extra.filter((p) => p[6]), faults = {}, counts = {};
  const net = new Network(raw('network.bin')), streets = new Streets(raw('streets.bin')), paths = routes(net, streets, man, trails);
  sky.fords(streets.ways); sky.fords(net.walks);
  const note = (k, x, y) => { counts[k] = (counts[k] || 0) + 1; if (counts[k] <= 5 || !['other', 'listed', 'optional', 'young', 'sampled'].includes(k)) (faults[k] ||= []).push([+x.toFixed(2), +y.toFixed(2)]); };
  function probe(x, y, h, w, k) {
    if (h < 2 || w < .8) return note('young', x, y);
    tree.set([x, y, 0, h, w, k]); r.x = tree[0] + 3; r.y = tree[1]; world.version = (world.version || 0) + 1; r.gather();
    const kind = k & 64 ? 'optional' : k & 16 ? 'listed' : 'other';
    note(kind, x, y);
    const width = radius(tree[3], tree[4], tree[5]);
    if (Math.abs(r.collide(tree[0] + .3, r.y, .34)[0] - .04 - width) > 1e-5) note('through', x, y);
    if (k & 64) {
      world.trees.every = false; r.gather();
      if (r.collide(tree[0] + .3, r.y, .34)[0]) note('hidden', x, y);
      world.trees.every = true;
    }
    const hit = new Set(), tested = new Set();
    for (const s of paths.near(x, y)) {
      const dx = x - s.x, dy = y - s.y, a = Math.min(1, Math.max(0, (dx * s.dx + dy * s.dy) / (s.dx * s.dx + s.dy * s.dy || 1)));
      if ((dx - a * s.dx) ** 2 + (dy - a * s.dy) ** 2 >= (width + .36) ** 2) continue;
      hit.add(s.kind);
      if (s.e) {
        const id = `${s.e.id}/${s.next?.id}`;
        if (!tested.has(id) && !passes(net, s.e, s.next, tree, man)) note('blocked', x, y);
        tested.add(id);
      }
    }
    for (const kind of hit) note(kind, x, y);
    if (hit.size) {
      note(k & 64 ? 'onOptional' : 'onUsual', x, y);
      (faults.routes ||= []).push({ x, y, h, w, k, radius: width, paths: [...hit] });
    }
  }
  const packed = [];
  for (const [i, j] of man.tiles) {
    const d = raw(`tiles/${i}_${j}.bin`);
    for (let m = 0, o = 0; m < d.markn.length; o += d.markn[m++] * 2) {
      if (!(d.markk[m] & 32) || !(d.markk[m] & 15)) continue;
      paths.add('bike marking', Array.from(d.mark.subarray(o, o + d.markn[m] * 2), (v, k) => v / 50 + (k % 2 ? d.meta.y : d.meta.x)));
    }
    packed.push({ meta: d.meta, txy: d.txy.slice(), th: d.th.slice(), tr: d.tr.slice(), tk: d.tk.slice() });
  }
  for (const d of packed) {
    for (let k = 0; k < d.th.length; k++) {
      const x = d.meta.x + d.txy[k * 2] / 50, y = d.meta.y + d.txy[k * 2 + 1] / 50;
      if (!swaps.some(([a, b, , , , , radius]) => Math.hypot(a - x, b - y) < radius)) probe(x, y, d.th[k] / 10, d.tr[k] / 20, d.tk[k]);
    }
  }
  for (const p of extra) probe(...p);
  crossings(sky, t, man, note);
  opened(city, sky, note);
  footways(trails, net, streets, sky, note);
  const errors = ['through', 'hidden', 'blocked', 'long ford', 'path in water', 'walk', 'ride', 'walk entry', 'ride entry', 'untested'].filter((k) => counts[k]);
  return { counts, faults, errors };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { counts, faults, errors } = await checkTrunks(process.argv[2] || 'vancouver');
  console.log(counts); for (const [k, v] of Object.entries(faults)) if (k === 'routes') { for (const p of v) console.log(p.x, p.y, p.paths.join(', ')); } else console.log(k, v.slice(0, 5));
  if (errors.length) process.exitCode = 1;
}
