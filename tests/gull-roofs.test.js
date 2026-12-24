// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A roof carries the gull, whatever house it belongs to: with a box for the elevator on it, pitched, in steps, in the harbour, or part of a
// model made by hand. It comes down on many of them, swooping and slowly, and is never found inside the house.
import test from 'node:test';
import assert from 'node:assert/strict';
import { around, man } from './world.js';
import { Rider } from '../src/play/rider.js';
import { soar, perch } from '../src/play/wings.js';
import { Skins } from '../src/world/skin.js';

const { cos, sin, abs, min, max, PI } = Math, SWOOP = { go: 0, fast: true }, SLOW = { go: -1 };
const dice = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const gull = ({ T, city, sky }, x, y, a, z, skins) => { const r = new Rider(city, T); r.sky = sky; r.spec = { bird: true }; r.skins = skins; perch(r, x, y, a, z); r.kin = true; Object.assign(r.fl, { up: true, since: 3, wet: null }); r.v = 9; return r; };
const place = async (x, y, reach = 60, models = []) => { const w = await around({ x, y }, models, reach); w.city.near = () => [...w.city.tiles.values()]; w.city.version = 1; w.city.high = true; return w; };

// the houses around a point, each once: its middle, the height of its roof there, and the ground
function houses({ city, T, sky }, x, y, rnd, n) {
  const found = new Set(); for (let i = 0; i < 2500; i++) for (const f of city.roofsAt(x + (rnd() - .5) * 360, y + (rnd() - .5) * 360)) found.add(f);
  const all = [...found].map((f) => { const r = f.rings[0], X = r.filter((_, i) => i % 2 === 0), Y = r.filter((_, i) => i % 2), o = { x: X.reduce((a, b) => a + b) / X.length, y: Y.reduce((a, b) => a + b) / Y.length, w: min(max(...X) - min(...X), max(...Y) - min(...Y)) }; o.h = city.roof(o.x, o.y, 1e3); o.g = T.ground(o.x, o.y); return o; }).filter((o) => o.h > o.g + 3 && o.w > 8 && !sky.deck(o.x, o.y));
  const out = []; while (out.length < n && all.length) out.push(all.splice(Math.floor(rnd() * all.length), 1)[0]); return out;
}

// a tower whose walls begin further up stands on columns there: it may fly through below
const hangs = (city, r, top) => { const l = [...city.wallsNear(r.x, r.y)].filter((w) => abs(w.top - top) < 1); return l.length > 0 && l.every((w) => w.bot > r.z); };

for (const [name, x, y] of [['the West End', -900, 900], ['downtown', 252, 300], ['Coal Harbour', -1480, 150], ['pitched roofs in Kitsilano', -2600, -1500]]) test(`it never gets under a roof: ${name}`, async () => {
  const w = await place(x, y, 160), { city } = w, rnd = dice(11), inside = []; let landed = 0, slow = 0, swoops = 0;
  for (const o of houses(w, x, y, rnd, 45)) for (const [inp, fps, back, above] of [[SWOOP, 18, 22, 11], [SWOOP, 30, 22, 11], [SWOOP, 60, 22, 11], [SLOW, 30, 7, 2.5]]) {
    const a = rnd() * 2 * PI, r = gull(w, o.x - cos(a) * back, o.y - sin(a) * back, a, o.h + above); if (city.roof(r.x, r.y, 1e3) > r.z || r.collide(r.x, r.y, .5).some((v) => abs(v) > .01)) continue; inp === SLOW ? slow++ : swoops++;
    for (let t = 0; t < (inp === SLOW ? 7 : 4) && (r.fl.up || inp !== SLOW); t += 1 / fps) { soar(r, 1 / fps, { turn: 0, glance: [0, 0], ...inp }); const top = city.roof(r.x, r.y, 1e3); if (top > r.z + .3 && top > o.g + 3 && !hangs(city, r, top)) { inside.push(`${inp === SLOW ? 'slow' : 'swoop'} at ${fps} pictures, ${r.x.toFixed(1)} ${r.y.toFixed(1)}: ${(top - r.z).toFixed(1)} m under the roof`); break; } }
    if (inp === SLOW && !r.fl.up && r.z > o.g + 2.5) landed++;
  }
  assert.ok(swoops > 40 && slow > 20, `${swoops} swoops and ${slow} slow landings`); assert.deepEqual(inside, []); assert.ok(landed > slow * .75, `${landed} of ${slow} slow landings end on a roof`);
});

// does the short way from a to b go through a face of the model? (Moller and Trumbore) Slats and ornaments smaller than half a square metre don't count
function through(s, a, b) {
  const T = s.t, d = [0, 1, 2].map((i) => b[i] - a[i]), sub = (i, j) => [T[i] - T[j], T[i + 1] - T[j + 1], T[i + 2] - T[j + 2]], x = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  for (const [, l] of s.cells) for (const i of l) { if (max(T[i], T[i + 3], T[i + 6]) < min(a[0], b[0]) || min(T[i], T[i + 3], T[i + 6]) > max(a[0], b[0]) || max(T[i + 1], T[i + 4], T[i + 7]) < min(a[1], b[1]) || min(T[i + 1], T[i + 4], T[i + 7]) > max(a[1], b[1])) continue; const u = sub(i + 3, i), v = sub(i + 6, i), p = x(d, v), k = dot(u, p); if (abs(k) < 1e-9 || Math.hypot(...x(u, v)) < 1) continue; const o = [a[0] - T[i], a[1] - T[i + 1], a[2] - T[i + 2]], q = x(o, u), e = dot(o, p) / k, g = dot(d, q) / k, t = dot(v, q) / k; if (e >= 0 && g >= 0 && e + g <= 1 && t >= 0 && t <= 1) return true; }
  return false;
}

test('nor through the roof or the walls of a landmark', async () => {
  const w = await place(0, 0, 1), { T } = w, rnd = dice(5), out = []; w.city.near = () => []; let n = 0, landed = 0;
  for (const name of ['sun-tower', 'carrall-street-hotel', 'cordova-street-gore', 'english-bay-bathhouse', 'churches', 'museum-of-vancouver'].filter((m) => man.models.includes(m))) {
    const m = await import(`../cities/vancouver/models/${name}.js`), at = Array.isArray(m.at) ? m.at : [m.at.x, m.at.y], k = new Skins({ places: { [name]: [at[0], at[1], 60] }, load: () => m, gone: () => false, terrain: T }); for (let i = 0; i < 60 && !k.on.get(name)?.top; i++) await k.update(at[0], at[1], 50, 1); const s = k.on.get(name); assert.ok(s?.top, name);
    for (let i = 0, c = 0; i < 200 && c < 6; i++) { const x = at[0] + (rnd() - .5) * 40, y = at[1] + (rnd() - .5) * 40, h = k.top(x, y, 1e3, 1e3); if (!(h > T.ground(x, y) + 4)) continue; c++; for (const inp of [SWOOP, SLOW]) {
      const a = rnd() * 2 * PI, d = inp === SLOW ? 8 : 20, r = gull(w, x - cos(a) * d, y - sin(a) * d, a, h + (inp === SLOW ? 3 : 10), k); if (k.top(r.x, r.y, 1e3, 1e3) > r.z || k.push([r.x, r.y, r.z + .14], .5)) continue; n++;
      for (let i = 0; i < 540 && r.fl.up; i++) { const o = [r.x, r.y, r.z + .14]; soar(r, 1 / 90, { turn: 0, glance: [0, 0], ...inp }); if (r.fl.up && s.over(r.x, r.y, 1) && through(s, o, [r.x, r.y, r.z + .14])) { out.push(`${name} at ${r.x.toFixed(1)} ${r.y.toFixed(1)}, ${(r.z - T.ground(r.x, r.y)).toFixed(1)} m up`); break; } } if (!r.fl.up) landed++;
    } }
  }
  assert.ok(n > 30 && landed > 15, `${landed} of ${n} landed`); assert.deepEqual(out, []);
});

test('a house that stands in the harbour has a roof for it, not water', async () => {
  const w = await place(-413, 720.8, 60, ['marina-buildings']), { city } = w, h = city.roof(-413, 720.8, 1e3); let n = 0;
  for (const back of [4, 6, 8, 10]) { const r = gull(w, -413 - cos(1.44) * back, 720.8 - sin(1.44) * back, 1.44, h + 5); for (let i = 0; i < 400 && r.fl.up; i++) soar(r, 1 / 30, { turn: 0, glance: [0, 0], ...SLOW }); assert.ok(!r.fl.up && abs(r.z - h) < .1 && r.fl.wet === null, `it stands at ${r.z.toFixed(1)} m, the roof is at ${h.toFixed(1)} m`); n++; } assert.equal(n, 4);
});

test('the gable of a house is closed: level flight at a height between eaves and ridge ends in front of it or on the roof', async () => {
  const w = await place(-2600, -1500, 160), { city } = w, rnd = dice(11), found = new Set(), inside = []; for (let i = 0; i < 4000; i++) for (const f of city.roofsAt(-2600 + (rnd() - .5) * 360, -1500 + (rnd() - .5) * 360)) if (f.tri) found.add(f); let n = 0;
  for (const f of found) {
    const q = f.rings[0], x = q.filter((_, i) => i % 2 === 0).reduce((a, b) => a + b) * 2 / q.length, y = q.filter((_, i) => i % 2).reduce((a, b) => a + b) * 2 / q.length, up = f.tri.filter((_, i) => i % 3 === 2), low = min(...up), high = max(...up); if (high - low < 1.8) continue;
    for (const side of [0, 1, 2, 3]) for (const u of [.35, .65]) for (const fps of [18, 60]) {
      const a = Math.atan2(q[3] - q[1], q[2] - q[0]) + side * PI / 2, r = gull(w, x - cos(a) * 18, y - sin(a) * 18, a, low + (high - low) * u); if (city.roof(r.x, r.y, 1e3) > r.z || r.collide(r.x, r.y, .5).some((v) => abs(v) > .01)) continue; n++;
      for (let t = 0; t < 3.5 && r.fl.up; t += 1 / fps) { soar(r, 1 / fps, { go: 1, turn: 0, glance: [0, 0] }); const top = city.roof(r.x, r.y, 1e3); if (top > r.z + .35 && !hangs(city, r, top)) { inside.push(`${r.x.toFixed(1)} ${r.y.toFixed(1)}: ${(top - r.z).toFixed(1)} m under the roof`); break; } }
    }
  }
  assert.ok(n > 60, `${n} flights`); assert.deepEqual(inside, []);
});
