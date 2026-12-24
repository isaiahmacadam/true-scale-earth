// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Where a gull gets to in the real city: up onto benches and walls with a hop, onto cranes and balconies, and that a landmark is as solid
// for it as it is drawn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { around } from './world.js';
import { Rider } from '../src/play/rider.js';
import { soar, perch } from '../src/play/wings.js';
import { Site } from '../src/world/site.js';
import { Sites } from '../src/world/sites.js';
import { Skins, Skin, Shell } from '../src/world/skin.js';
import { Shelves } from '../src/world/shelves.js';
import { STEP } from '../src/world/balconies.js';
import { whole } from '../src/world/later.js';

const { cos, sin, hypot, abs, PI } = Math, root = new URL('../', import.meta.url), sites = JSON.parse(readFileSync(new URL('public/data/vancouver/sites.json', root))).sites;
const place = async (at, reach) => { const w = await around(at, [], reach); w.city.near = () => [...w.city.tiles.values()]; w.city.version = 1; return w; };
const gull = ({ T, city, sky }, x, y, a, skins) => { const r = new Rider(city, T); r.sky = sky; r.spec = { bird: true }; perch(r, x, y, a); r.kin = true; r.skins = skins; return r; };
const fly = (r, s, inp) => { for (let i = 0; i < s * 60; i++) { soar(r, 1 / 60, { go: 0, turn: 0, glance: [0, 0], ...inp }); } };
const drop = (r, z, v = 8) => { Object.assign(r, { z, v }); Object.assign(r.fl, { up: true, since: 2, wet: null, vz: 0 }); for (let i = 0; i < 60 * 12 && r.fl.up; i++) fly(r, 1 / 60, { go: -1 }); fly(r, .5, {}); };
const tap = (r) => { fly(r, .1, {}); fly(r, .08, { hop: true }); fly(r, 1.2, {}); };
const beach = await place({ x: -1560, y: 130 }, 160);

test('a short press hops onto what is in front of it, a long one takes off', () => {
  const { city, T } = beach, objs = [...city.tiles.values()].flatMap((t) => { const l = []; for (let i = 0, o = t.objs; i < o.length; i += 5) l.push(o.slice(i, i + 5)); return l; }), tried = {};
  for (const [k, name, h] of [[0, 'bench', .47], [1, 'hydrant', .75], [31, 'log', .65]]) {
    let n = 0, up = 0; for (const [x, y, z, a] of objs.filter((o) => o[4] === k && hypot(o[0] + 1560, o[1] - 130) < 200).slice(0, 12)) { const r = gull(beach, x + cos(a) * 1.2, y + sin(a) * 1.2, a + PI); if (abs(r.z - z) > .25) continue; n++; tap(r); assert.ok(!r.fl.up, `${name}: a hop is no flight`); if (abs(r.z - z - h) < .12) up++; }
    tried[name] = [up, n]; assert.ok(n > 2, `${name}: only ${n} to try`); assert.ok(up >= n * .8, `${name}: up ${up} of ${n} times`);
  }
  const r = gull(beach, -1654, 112, .6), z = r.z; tap(r); assert.ok(!r.fl.up && abs(r.z - T.shore(r.x, r.y)) < .3 && abs(r.z - z) < .4, 'on open sand it hops and is down again'); fly(r, 1.5, { hop: true }); assert.ok(r.fl.up && r.z > z + 2, 'held, it flies');
});

test('it sits down on every part of a crane, and flies off again', async () => {
  const i = 38, o = sites[i], w = await place({ x: o.b[0], y: o.b[1] }, 60), { T } = w, S = Object.create(Sites.prototype); S.list = sites.map((o) => ({ o })); S.ground = (x, y) => T.surface(x, y, T.ground(x, y) + 1);
  const name = `site ${i}`, all = S.models(), k = new Skins({ places: { [name]: all[name].at }, load: (n) => all[n], terrain: T }); k.shelves = new Shelves(w.city); await k.update(o.b[0], o.b[1], 50, 1); const skin = k.on.get(name), { lines } = skin; assert.ok(lines.length >= 4, 'arm, back, mast and tip');
  for (const l of lines) for (const u of [.3, .9]) { const [a, b] = l; const x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, h = Math.atan2(b[1] - a[1], b[0] - a[0]) + 1.3, r = gull(w, x - cos(h) * 6, y - sin(h) * 6, h, k); drop(r, a[2] + 4); assert.ok(!r.fl.up && abs(r.z - a[2]) < 1.8, `it is at ${r.z.toFixed(1)} m, the steel at ${a[2].toFixed(1)} m`); if (lines.indexOf(l) < 2) { const top = skin.top(r.x, r.y, r.z + .2, 2); assert.ok(abs(r.z - top) < .02, `its feet are ${((r.z - top) * 100).toFixed(0)} cm from the steel that is drawn`); } const z = r.z; fly(r, 1, { hop: true }); assert.ok(r.fl.up && r.z > z, 'and off again'); }
});

test('a balcony has a floor and a railing: it sits on the one, hops down to the other, and flies through neither', () => {
  const { T, city } = beach, all = [...city.tiles.values()].flatMap((t) => { const l = []; for (let i = 0, b = t.balc || []; i < b.length; i += STEP) if (b[i + 5] !== 2 && b[i + 2] > T.ground(b[i], b[i + 1]) + 6) l.push(b.slice(i, i + 6)); return l; }); assert.ok(all.length > 100, `${all.length} balconies`); let sat = 0, hopped = 0, through = 0; const n = 24;
  for (let q = 0; q < n; q++) {
    const [x, y, z, a, wide] = all[Math.floor((q * .618034 % 1) * all.length)], make = (d) => { const k = new Skins({ places: {}, load() {}, terrain: T }); k.shelves = new Shelves(city); return gull(beach, x + cos(a) * (1.55 + d), y + sin(a) * (1.55 + d), a + PI, k); };
    const f = make(8); Object.assign(f, { z: z + .6, v: 8 }); Object.assign(f.fl, { up: true, since: 2, wet: null }); for (let i = 0; i < 120; i++) { fly(f, 1 / 60, { go: 1 }); const u = (f.x - x) * cos(a) + (f.y - y) * sin(a), v = (f.x - x) * sin(a) - (f.y - y) * cos(a); if (u > .1 && u < 1.4 && abs(v) < wide / 2 - .1 && f.z > z + .1 && f.z < z + .9) { through++; break; } }
    const r = make(3); drop(r, z + 1.6); if (abs(r.z - z - 1.1) > .06) continue; sat++; r.a = a + PI; tap(r); if (abs(r.z - z - .07) < .1) hopped++;
  }
  assert.equal(through, 0, 'through no railing'); assert.ok(sat >= n * .9, `on the railing ${sat} of ${n} times`); assert.ok(hopped >= sat * .7, `down onto the floor ${hopped} of ${sat} times`);
});

test('without colours and shading a landmark has the very same surfaces', async () => {
  for (const name of ['canada-place', 'science-world', 'art-gallery']) {
    const { build } = await import(`../cities/vancouver/models/${name}.js`), a = new Site(beach.T), b = new Shell(beach.T); build(a); build(b); whole(a); for (const f of b.later || []) for (const w = f(b); !w.next().done;); const t = []; for (const kit of [a.kit, a.glass, a.thin, a.lace]) for (const g of kit.parts) { const p = g.attributes.position.array, ix = g.index?.array; for (let i = 0; i < (ix || p).length / (ix ? 1 : 3); i++) { const k = (ix ? ix[i] : i) * 3; t.push(p[k], p[k + 1], p[k + 2]); } }
    const one = new Skin(b), two = new Skin({ t }), box = (s) => s.box.map((v) => v.toFixed(2)).join(); assert.ok(one.t.length > 9000, name); let n = 0; for (let i = 0; i < 1500; i++) { const [x0, y0, , x1, y1, z1] = one.box, x = x0 + (x1 - x0) * (i * .618034 % 1), y = y0 + (y1 - y0) * (i * .754877 % 1), p = one.top(x, y, z1 + 1, 400), q = two.top(x, y, z1 + 1, 400); if (p > -1e9) n++; assert.ok(p === q || abs(p - q) < .35, `${name}: ${p} instead of ${q} at ${x.toFixed(1)}, ${y.toFixed(1)}`); }
    assert.ok(n > 100, `${name}: looked at ${n} places`); assert.equal(box(one).split(',').length, 6);
  }
});
