// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Outdoor stairs (src/world/stairs.js): steps follow the ground, none of it shows through them, and landings stay level.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { landOf } from '../tools/rock.mjs'; import { Site } from '../src/world/site.js'; import { descent, flight, stairs } from '../src/world/stairs.js';
import { Terrain } from '../src/city/terrain.js'; import { jointsOf } from '../src/city/mouths.js'; import { Joints, lift } from '../src/city/joints.js'; import { U } from '../src/core/shared.js';

// 3 m up in 6 m, 2 m level, and again 1.5 m up in 3 m, with 4 m of level street before it
const hill = ([x]) => x < 4 ? 0 : x < 10 ? (x - 4) / 2 : x < 12 ? 3 : x < 15 ? 3 + (x - 12) / 2 : 4.5;

test('a flight begins at its first step, rises evenly, and has its landing where the ground is level', () => {
  const f = flight(hill, [0, 3, 0, 0, 18, 0]), gaps = f.risers.slice(1).map((d, i) => d - f.risers[i]); assert.equal(f.risers.length, 27); assert.ok(f.risers[0] > 3.4 && f.risers[0] < 4.2, `${f.risers[0]}`); assert.ok(f.L < 15.6);
  assert.equal(gaps.filter((g) => g > 1).length, 1); assert.ok(gaps.every((g) => g > .2)); assert.ok(Math.abs(f.z1 - 4.5) < .02);
  assert.deepEqual(flight(hill, [0, 3, 18, 0, 0, 0]).risers.map((d) => d.toFixed(2)), f.risers.map((d) => d.toFixed(2)), 'the way the line is drawn makes no difference');
  assert.equal(flight(() => 2, [0, 3, 0, 0, 9, 0]), null, 'no steps on level ground');
});

test('whoever walks up the stairs stands on them, not in them', () => {
  const s = new Site({ level: (x, y) => hill([x, y]) - .15 }); stairs(s, [[0, 3, 0, 0, 18, 0]]); let was = -1;
  assert.ok(s.tiles.length, 'the game takes the ground to walk on from the tiles of a model');
  for (let x = 4.2; x < 14.5; x += .1) { const z = s.land.at(x, .5, was + .5); assert.ok(z !== null && z >= was - .01, `${x}`); assert.ok(z > hill([x]) - .02 && z < hill([x]) + .4, `${x}: ${z}`); was = z; }
});

test('a flight up to a bridge climbs to the height it is given, not along the ground', () => {
  const s = new Site({ level: () => 12 }), [f] = stairs(s, [], [[0, 2.4, 1, 20, 12.2, 0, 0, 14, 0]]); assert.ok(Math.abs(f.z0 - 12.2) < .1 && Math.abs(f.z1 - 20) < .1, `${f.z0} to ${f.z1}`);
  const z = s.land.at(7, 0, 17); assert.ok(z > 15.5 && z < 16.8, `half way up one stands at ${z}`);
});

test('steps from the seawall go down to the shore, which the height of the land knows nothing about', () => {
  const s = new Site({ level: () => 4 }), [f] = stairs(s, [], [[0, 1.8, 3, 3.9, 2.4, 0, 0, 5, 0]]); assert.ok(f, 'they are drawn'); assert.ok(Math.abs(f.z1 - 4.15) < .02 && Math.abs(f.z0 - 2.4) < .02, `${f.z0} to ${f.z1}`);
  assert.deepEqual(f.at(f.L).map(Math.round), [0, 0], 'their upper end is at the path'); const z = s.land.at(2.5, 0, 3.8); assert.ok(z > 3 && z < 3.6, `half way down one stands at ${z}`);
  const d = new Site({ level: () => 4 }); for (const make of s.extra.flatMap((o) => o.userData.makes || [])) make(d); let low = 9; for (const p of d.kit.parts) { const a = (p.g || p.geometry || p).attributes?.position; if (a) for (let k = 0; k < a.count; k++) low = Math.min(low, a.getZ(k)); }
  assert.ok(low < 2, `the sides reach into the ground of the shore, not to ${low}`);
});

test('the lowest seaward riser closes the whole width down to the foot of both cheeks', () => {
  const s = new Site({ level: () => 4 }), panels = [], d = new Site({ level: () => 4 });
  stairs(s, [], [[0, 1.8, 3, 4, 2, 0, 0, 5, 0]]);
  d.panel = (a, b, c, e) => { panels.push([a, b, c, e]); return d; };
  for (const make of s.extra.flatMap((o) => o.userData.makes || [])) make(d);
  const face = panels.find((p) => p.every(([x]) => Math.abs(x - 5) < 1e-6));
  assert.ok(face);
  for (const side of [-.9, .9]) {
    const bottom = (p) => Math.min(...p.filter(([x, y]) => Math.abs(x - 5) < 1e-6 && Math.abs(y - side) < 1e-6).map((q) => q[2]));
    assert.equal(bottom(face), bottom(panels.flat()));
    assert.ok(bottom(face) < 1.2, 'the beach can fall away by 75 cm across the step');
  }
});

test('the rail clears the cap at the sides of a shore stair and every post joins a tread to the rail', () => {
  // One flight with deeper treads than the 30 cm beyond the last nose, one with shallower treads.
  for (const length of [5.3, 2.5]) {
    const s = new Site({ level: () => 3 }), rods = [], [f] = stairs(s, [], [[0, 1.8, 3, 3, 1.7, length, 0, 0, 0]]);
    for (const make of s.extra.flatMap((o) => o.userData.makes || [])) make({ panel() {}, rod(a, b, r) { rods.push([a, b, r]); } });
    const [[a, b, radius]] = rods.filter(([p, q]) => q[0] > p[0]);
    assert.ok(b[0] <= f.L && Math.abs(a[1]) + radius < f.wide / 2 + .1 - .3);
    const posts = rods.filter(([p, q]) => p[0] === q[0]); assert.ok(posts.length >= 3);
    for (const [[x, y, z], top] of posts) {
      const tread = f.z0 + f.risers.filter((d) => d <= x + 1e-6).length * f.rise;
      assert.ok(z <= tread && z >= tread - .03);
      assert.equal(y, a[1]);
      assert.ok(Math.abs(top[2] - (a[2] + (b[2] - a[2]) * x / b[0])) < 1e-6);
    }
  }
});

test('every flight that the seawall opens for is built, over its whole length', () => {
  const cases = JSON.parse(readFileSync(new URL('./steps-down.json', import.meta.url))).cases; let n = 0;
  for (const { what, line, wide, top, foot, steps, long } of cases) { if (!steps) continue; n++;
    const [a, b] = [line[0], line.at(-1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = (long ?? L) / L, end = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    for (const off of [0, -.3, .3]) {      // the land of the game differs a little from the scan
      const s = new Site({ level: () => top + off }), made = stairs(s, [], [[0, wide, 3, top, foot, ...a, ...end]]); assert.equal(made.length, 1, what); const [f] = made; assert.ok(f.rise < .2, `${what}: steps of ${f.rise.toFixed(3)} m with the land ${off} m off`); if (!off) assert.equal(f.risers.length, steps, what);
      const d = new Site({ level: () => top + off }); for (const make of s.extra.flatMap((o) => o.userData.makes || [])) make(d); assert.ok(d.kit.parts.length, `${what}: drawn`);
      for (const t of [.02, .25, .5, .75, .98]) { const p = f.at(f.L * t), z = s.land.at(p[0], p[1], foot + (top + off + .15 - foot) * t + .5); assert.ok(z !== null && Math.abs(z - foot - (top + off + .15 - foot) * t) < .35, `${what}: one stands at ${z}, ${t} of the way up`); } }
  }
  assert.ok(n > 3); const f = descent(1, 2, [0, 2, 0, 0, 3, 0]); assert.ok(f.rise > 0 && f.risers.length >= 2, 'also where the land of the game is lower than it should be');
  for (let top = 1.3; top < 6; top += .01) { const f = descent(top, 1, [0, 2, 0, 0, 9, 0]); assert.ok(f.rise < .2, `${top.toFixed(2)}: ${f.rise}`); }
});

test('a flight that another model stands on by the time you come back is left out, and nothing breaks', () => {
  let built = false; const land = { level: (x, y) => built && x > 6 && x < 9 ? 20 : hill([x, y]) - .15 }, s = new Site(land); assert.equal(stairs(s, [[0, 3, 0, 0, 18, 0]]).length, 1);
  const makes = s.extra.flatMap((o) => o.userData.makes || []), parts = () => { const d = new Site(land); for (const make of makes) make(d); return d.kit.parts.length; };
  assert.ok(parts() > 0, 'it is drawn while there is room for it'); built = true; assert.equal(parts(), 0);
});

test('a folded ramp is walked up run by run, and its railings stop whoever leaves it', () => {
  const plates = [[[0, 0, 10], [10, 0, 10.5], [10, 2, 10.5], [0, 2, 10]], [[0, 2, 11], [10, 2, 10.5], [10, 4, 10.5], [0, 4, 11]]], s = new Site({ level: () => 8 }); stairs(s, [], [], [{ plates, rails: [[[0, 0, 10], [10, 0, 10.5]]] }]);
  assert.ok(Math.abs(s.land.at(5, 1, 10.6) - 10.25) < .02); assert.ok(Math.abs(s.land.at(5, 3, 11) - 10.75) < .02, 'the run beside it lies higher'); assert.ok(s.rails.length, 'a railing to bump into');
});

test('in the city no ground shows through the steps', () => {
  const base = new URL('../public/data/vancouver/', import.meta.url), man = JSON.parse(readFileSync(new URL('city.json', base))), b = gunzipSync(readFileSync(new URL('terrain.bin', base))), s = new Site(landOf(parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), man, base)), h = ([x, y]) => s.height([x, y]);
  const list = JSON.parse(readFileSync(new URL('../cities/vancouver/models/outdoor-stairs.json', import.meta.url))).flights, made = list.map((r) => flight(h, r)).filter(Boolean); assert.ok(made.length > 200, `${made.length} flights`);
  for (const f of made) f.risers.forEach((d, k) => { const e = f.risers[k + 1] ?? f.L; for (const t of [.1, .5, .9]) for (const u of [-.45, 0, .45]) { const p = f.at(d + (e - d) * t, u * f.wide); assert.ok(h(p) < f.z0 + (k + 1) * f.rise + .12, `step ${k + 1} at ${p.map((v) => v.toFixed(1))}`); } });
});

test('in the city every opening of the seawall has its steps, no steeper than stairs are', (t) => {
  const { up } = JSON.parse(readFileSync(new URL('../cities/vancouver/models/outdoor-stairs.json', import.meta.url))), down = up.filter((q) => q[2] === 3), root = new URL('../public/data/vancouver/', import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, root))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
  if (!down.length) return t.skip('the map that is here was built before the seawall opened for steps, so there are none to look at'); const made = stairs(new Site(landOf(raw('terrain.bin'), JSON.parse(readFileSync(new URL('city.json', root))), root)), [], down); assert.equal(made.length, down.length);
  for (const [i, f] of made.entries()) { assert.ok(f.rise < .2 && f.z1 - f.z0 > .3, `${down[i]}: ${f.rise}`); assert.equal(f.z0, down[i][4]); }
});

test('stairs that stood before the exact ground came are made anew with it, for the eye and for feet: at Bridge Street and at a cliff', () => {
  const base = new URL('../public/data/vancouver/', import.meta.url), man = JSON.parse(readFileSync(new URL('city.json', base))), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, all = JSON.parse(readFileSync(new URL('../cities/vancouver/models/outdoor-stairs.json', import.meta.url))).flights;
  const land = raw('terrain.bin'), parts = new Terrain(land, man.extent).parts(), [x0, y0] = man.grid, c = landOf(raw('terrain.bin'), man, base);
  for (const [x, y] of [[-931.9, 4456.4], [-4539.2, -1301.4]]) {
    const list = all.filter((r) => Math.hypot(r[2] - x, r[3] - y) < 40), ids = new Set(list.flatMap((r) => r.slice(2).flatMap((v, k, p) => k % 2 ? [] : [`${Math.floor((v - x0) / 400)}_${Math.floor((p[k + 1] - y0) / 400)}`]))); assert.ok(list.length);      // a flight can lie in two tiles
    const tiles = [...ids].map((id) => { const d = raw(`tiles/${id}.bin`), T = new Terrain(parts, man.extent), { x: ox, y: oy } = d.meta; T.crags.add(ox, oy, d.crag); return [ox, oy, d.crag, jointsOf(d, T, ox, oy, lift)]; });
    const place = () => { const t = new Terrain(parts, man.extent), s = new Site(t), come = () => { t.joints = new Joints(); for (const [ox, oy, rock, joints] of tiles) { t.crags.add(ox, oy, rock); t.joints.add(ox, oy, joints); } }, ready = () => { stairs(s, list); t.addLand(s.tiles); }, look = () => { for (const f of s.moving) f(0, { x, y }); return s.extra.map((g) => g.children.map((q) => { const out = []; q.traverse((o) => { if (o.geometry) out.push([...o.geometry.attributes.position.array].map((v) => v.toFixed(3)).join()); }); return out.join('|'); }).join('|')).join('/'); }; return { t, come, ready, look }; };
    U.uEye.value.set(x, 5, -y); const a = place(); a.come(); a.ready(); const want = a.look(), b = place(); b.ready(); const early = b.look(); assert.notEqual(early, want, 'the exact ground matters here'); b.come(); b.look(); assert.equal(b.look(), want, `drawn otherwise at ${x}, ${y}`);
    const built = new Site(c); stairs(built, list); c.addLand(built.tiles);      // the checks lay them once, before any tile
    let n = 0; for (const r of list) { const f = flight((p) => a.t.level(...p) + .15, r); if (!f) continue; for (let e = 0; e < f.L; e += .1) for (const u of [-.4, 0, .4]) { const p = f.at(e, u * f.wide), z = a.t.surface(...p, f.z1); n++; assert.ok(Math.abs(c.surface(...p, f.z1) - z) < 1e-6, `the checks walk at ${c.surface(...p, f.z1).toFixed(2)} instead of ${z.toFixed(2)}`); assert.ok(Math.abs(b.t.surface(...p, f.z1) - z) < 1e-6, `feet at ${b.t.surface(...p, f.z1).toFixed(2)} instead of ${z.toFixed(2)}, ${p.map((v) => v.toFixed(1))}`); } } assert.ok(n > 100);
  }
});
