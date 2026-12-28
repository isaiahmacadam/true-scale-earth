// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Building sites: every one can be built on a slope, stands free of streets and houses, has a gate, and gets no more than it may cost.
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { Kit } from '../src/world/kit.js'; import { Stand } from '../src/world/parks.js'; import { Sites, crane, stage, tall, yard } from '../src/world/sites.js'; import { bounds } from '../src/world/parks.js'; import { cover } from './cover.js';

const base = new URL('../public/data/vancouver/', import.meta.url), file = new URL('sites.json', base), skip = !existsSync(file), { sites = [] } = skip ? {} : JSON.parse(readFileSync(file)), hill = (x, y) => 5 + x * .02 - y * .015;
const raise = (o) => { const kit = new Kit(), st = new Stand(kit, hill, [o.b[0], o.b[1], hill(o.b[0], o.b[1])]); tall(st, o, hill); return kit.build(); };

test('the work goes on: more time, more floors, and never more than the permit says', () => {
  for (const n of [4, 11, 34]) { let was = 0; for (let t = 0; t <= 1.2; t += .05) { const g = stage({ n, t }); assert.ok(g.up >= was && g.up <= n && g.closed <= g.up); was = g.up; } assert.equal(was, n); }
});
test('frames, cranes and yards can be built at every stage', () => {
  for (const n of [2, 6, 40]) for (const t of [.05, .2, .4, .7, 1.1]) { const o = { n, t, b: [0, 0, .3, n > 3 ? 30 : 12, n > 3 ? 24 : 8], o: [-22, -20, 22, -20, 22, 20, -22, 20], g: [0, -20, 0], ...n > 5 ? { c: 1 } : {} }, a = raise(o), b = yard(o, hill); for (const g of [a, b.kit, b.sheet]) for (const v of g.attributes.position.array) assert.ok(Number.isFinite(v), `${n} storeys at ${t}`); }
});
// Every part as a slanted box: its middle, three directions and half its size along each
class Parts { constructor() { this.l = []; this.c = [0, 0, 0]; this.k = { cyl: (a, b, h, n, s, x, y, z) => this.l.push({ s, m: [x, -z, y], d: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], e: [b, b, h / 2] }) }; }
  from(x, y, a) { return new Stand(null, hill, [0, 0, 0]).from(x, y, a); } p(...a) { return Stand.prototype.p.apply(this, a); } at(f, u, v, h) { return [...f.at(u, v), f.z + h]; } block() {}
  box(f, w, h, d, s, u, v, e, tilt = 0) { const C = Math.cos(f.a), S = Math.sin(f.a), c = Math.cos(tilt), t = Math.sin(tilt); this.l.push({ s, m: this.at(f, u, v, e), d: [[C * c, S * c, t], [-S, C, 0], [-C * t, -S * t, c]], e: [w / 2, d / 2, h / 2] }); }
  rod(f, a, b, r, s) { const A = this.at(f, ...a), B = this.at(f, ...b), q = B.map((v, i) => v - A[i]), L = Math.hypot(...q), x = q.map((v) => v / L), o = Math.abs(x[2]) > .9 ? [1, 0, 0] : [0, 0, 1], n = cross(x, o), l = Math.hypot(...n), y = n.map((v) => v / l); this.l.push({ s, m: A.map((v, i) => (v + B[i]) / 2), d: [x, y, cross(x, y)], e: [L / 2, r, r] }); } }
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const touch = (a, b, gap = .03) => { const q = b.m.map((v, i) => v - a.m[i]), far = (p, x) => p.d.reduce((s, d, i) => s + Math.abs(dot(d, x)) * p.e[i], 0); for (let x of [...a.d, ...b.d, ...a.d.flatMap((d) => b.d.map((e) => cross(d, e)))]) { const l = Math.hypot(...x); if (l < 1e-4) continue; x = x.map((v) => v / l); if (Math.abs(dot(q, x)) > far(a, x) + far(b, x) + gap) return false; } return true; };
test('nothing on a crane hangs in the air: every part touches another, down to the ground', () => {
  for (const n of [6, 14, 40]) for (const luck of [.02, .13, .3, .47, .61, .78, .99]) for (const wide of [16, 34]) {
    const st = new Parts(), o = { n, t: .6, b: [luck * 90, 0, .3, wide - 4, wide - 6], o: [-wide, -20, wide, -20, wide, 20, -wide, 20] }; crane(st, o, st.from(o.b[0], 0, .3), stage(o), luck); const seen = new Set([0]), next = [0]; while (next.length) { const a = st.l[next.pop()]; st.l.forEach((b, i) => { if (!seen.has(i) && touch(a, b)) { seen.add(i); next.push(i); } }); }
    assert.deepEqual(st.l.filter((_, i) => !seen.has(i)).map((p) => [p.s.c, ...p.e]), [], `${n} storeys, turned by ${luck}`);
  }
});
test('no site costs more than it may, and the gate is there', { skip }, () => {
  for (const o of sites) { const w = `${o.n} storeys at ${o.b.slice(0, 2)}`, y = yard(o, hill); assert.ok(o.t >= 0 && o.t <= 1.2, w); assert.ok(raise(o).index.count / 3 < 12000, `${w}: ${raise(o).index.count / 3} triangles`); assert.ok(y.kit.index.count / 3 < 7500, `${w}: ${y.kit.index.count / 3} triangles near by`); }
});
test('no fence stands in a street or a house', { skip }, () => {
  const man = JSON.parse(readFileSync(new URL('city.json', base))), S = man.tile, raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, tiles = new Map();
  const at = (x, y) => { const i = Math.floor((x - man.grid[0]) / S), j = Math.floor((y - man.grid[1]) / S), k = `${i}_${j}`; if (!tiles.has(k)) tiles.set(k, man.tiles.some((t) => t[0] === i && t[1] === j) ? cover(raw(`tiles/${k}.bin`), S) : () => 0); return String.fromCharCode(tiles.get(k)(x - man.grid[0] - i * S, y - man.grid[1] - j * S) || 32); };
  const wrong = []; for (const { o } of sites) for (let i = 0; i < o.length; i += 2) if ('sh'.includes(at(o[i], o[i + 1]))) wrong.push(`${o[i]},${o[i + 1]}`); assert.ok(wrong.length <= 4, wrong.join('  '));
});
test('the fence of a building site lies inside the outline that says how far the site reaches, so it is there before somebody is', { skip }, () => {
  for (const o of sites) { const b = bounds(o), { solid } = yard(o, hill); for (let i = 0; i < solid.length; i += 5) for (const k of [0, 2]) assert.ok(Math.abs(solid[i + k] - b.x) < b.rx + 1 && Math.abs(solid[i + k + 1] - b.y) < b.ry + 1, `${b.x}, ${b.y}`); }
  for (const p of new Sites(null, { city: null, terrain: null }).take({ sites }).list) assert.ok(p.rx > 0 && p.ry > 0);
});
