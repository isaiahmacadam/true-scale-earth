// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The edges of flat roofs and what stands on them: src/city/flats.js, on made-up buildings and on what the game draws
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { THICK, UP, brim, inset, rims, seated, shift, skirts, stepped, upOf } from '../src/city/flats.js'; import earcut from '../src/city/earcut.js'; import { parse } from '../src/city/format.js'; import '../src/city/terrain.js';

const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], part = (ring, z0, z1, more = {}) => ({ rings: [ring], z0, z1, b: 0, front: 0, pitched: false, up: UP, fh: 3.5, gh: 4.5, ...more });

test('a wall that stands back stands on the roof, one that is flush goes on in the wall below', () => {
  const [low, top] = seated([part(box(0, 0, 40, 30), 0, 20), part(box(0, 5, 30, 25), 20, 40)]);
  assert.deepEqual(top.feet[0], [[[0, 1]], [[0, 1]], [[0, 1]], []], 'its west wall goes on in the wall below, the others reach the roof');
  assert.deepEqual(low.rim[0].map((l) => l.length), [1, 1, 1, 2]); const [[, a], [b]] = low.rim[0][3]; assert.ok(Math.abs(a * 30 - 5) < .2 && Math.abs(b * 30 - 25) < .2, 'the parapet stops at the wall that goes on');
});
test('no edge where the next storey stands on the whole wall, also below an overhang', () => {
  const [low, top] = seated([part(box(0, 0, 40, 30), 0, 20), part(box(0, -6, 40, 25), 20, 40)]); assert.equal(low.rim[0][0].length, 0); assert.deepEqual(low.rim[0][2], [[0, 1]]); assert.deepEqual(top.feet[0][0], []);
});
test('a wall reaches down only where no other wall lies in its plane, and only as far as the roof below has gone', () => {
  const [, , a] = seated([part(box(0, 0, 40, 30), 0, 20), part(box(40, 0, 60, 30), 0, 20), part(box(20, 10, 40, 20), 20, 40)]); assert.deepEqual(a.feet[0].map((l) => l.length), [1, 0, 1, 1], 'the wall between the two lower parts lies below its east wall');
  const [, b] = seated([part([[0, 0], [40, 0], [40, 30], [22, 30], [22, 14], [18, 14], [18, 30], [0, 30]], 0, 20), part(box(5, 5, 35, 25), 20, 40)]), l = b.feet[0][2]; assert.equal(l.length, 2, 'the north wall crosses a notch'); assert.ok(Math.abs(l[0][1] * 30 - 13) < .2 && Math.abs(l[1][0] * 30 - 17) < .2);
  const st = { front: 0, rgb: [90, 90, 90] }, draw = (d) => { const P = { n: 0 }, z = [], idx = []; skirts([{ p: a, st, unit: 2 }], (n) => (n < 2 ? d : 0), { V: (x, y, h) => { P.n += 3; return z.push(h); }, I: { push: (...l) => idx.push(...l) }, P }, []); return [z, idx]; };
  assert.equal(draw(0)[0].length, 0, 'nothing to do where the roof below stayed'); const [z, idx] = draw(.24); assert.equal(idx.length, 3 * 6); assert.equal(Math.max(...z), 20); assert.ok(Math.min(...z) < 20 - .24 && Math.min(...z) > 19.7, 'down to where that roof is now');
});
test('a thin roof that apart() lowers takes its underside and the feet of its walls along', () => {
  const p = { ...part(box(0, 0, 9, 9), 5, 5.2), feet: [[]] }, P = { a: [0, 5, 0, 9, 5, 0, 9, 5.2, 0, 0, 5.2, 0, ...box(0, 0, 9, 9).flatMap(([x, y]) => [x, 5, -y])], n: 24 }, list = [{ p, unit: 0, under: 4 }], go = (m) => { skirts(list, () => m, { P }, [{ unit: 0, k: 0 }]); return [0, 1, 2, 3, 4, 5, 6, 7].map((i) => +P.a[i * 3 + 1].toFixed(2)); };
  assert.deepEqual(go(0), [5, 5, 5.2, 5.2, 5, 5, 5, 5]); assert.deepEqual(go(.4), [4.6, 4.6, 5.2, 5.2, 4.6, 4.6, 4.6, 4.6]);
});
test('small and flat parts on a roof are no storeys, whatever comes before them in the list', () => {
  const list = [part(box(0, 0, 60, 40), 0, 20), part(box(50, 30, 54, 34), 20, 23), part(box(10, 10, 14, 15), 20, 29), part(box(20, 10, 45, 30), 20, 22.2), part(box(2, 2, 40, 9), 20, 26)]; seated(list);
  assert.deepEqual(list.map((p) => !!p.room), [false, true, true, true, true]); assert.ok(!seated([part(box(0, 0, 30, 30), 0, 20), part(box(2, 2, 26, 26), 20, 24)])[1].room);
});
test('a wall round the machines has no windows, also a high one, but a storey round a court has', () => {
  const ring = (d, h, z = 20) => { const a = part(box(5, 5, 35, 25), z, z + h); a.rings.push(box(5 + d, 5 + d, 35 - d, 25 - d).reverse()); return seated([part(box(0, 0, 40, 30), 0, 20), a])[1].screen; };
  assert.deepEqual([[1, 5], [1, 8.2], [4, 5], [4, 8.2], [6, 5], [1, 20], [1, 5, 4]].map((v) => ring(...v)), [true, true, true, false, false, false, false]); assert.ok(!seated([part(box(0, 0, 9, 9), 20, 25)])[0].screen);
});
test('the outer wall of a building that the map holds twice, 5 cm thin, is left out, and nothing changes beside it', () => {
  const twice = part(box(0, 0, 40, 30), 0, 20); twice.rings.push(box(.05, .05, 39.95, 29.95).reverse()); const parts = () => [part(box(0, 0, 40, 30), 0, 20), part(box(5, 5, 35, 25), 20, 40)], [low, top] = seated(parts()), [a, b, c] = seated([...parts(), twice]);
  assert.deepEqual([a, b, c].map((p) => p.shell), [false, false, true]); assert.deepEqual([a.rim, b.feet, b.low], [low.rim, top.feet, top.low]); const thin = part(box(0, 0, 40, 30), 20, 24); thin.rings.push(box(.3, .3, 39.7, 29.7).reverse()); assert.ok(!seated([thin])[0].shell, 'a real wall round a roof stays');
});
test('a storey that stands back has whole windows: one of its floors begins at the roof', () => {
  for (const z of [17.1, 18.3, 19.9, 21.4]) { const [, a] = seated([part(box(0, 0, 40, 30), 0, z), part(box(5, 5, 35, 25), z, z + 14)]), n = (z - a.front - a.gh) / a.fh; assert.ok(Math.abs(n - Math.round(n)) < 1e-6 && Math.abs(a.front) <= a.fh / 2 + 1e-6, `${a.front}`); }
});
test('no parapet where the scan shows none', () => {
  const [a, b] = seated([part(box(0, 0, 40, 30), 0, 20, { up: 0 }), part(box(50, 0, 90, 30), 0, 20, { up: 1.1 })]); assert.equal(a.rim, undefined); assert.equal(b.rim.flat().length, 4);
  const P = [], put = (x, y, z) => P.push(z) - 1; rims([a, b].map((p) => ({ p, unit: 0, st: { rgb: [90, 90, 90], roof: [80, 80, 80] } })), () => 0, put, []); assert.equal(P.length, 12); assert.ok(Math.abs(Math.max(...P) - 21.1) < 1e-9);
});
test('measured without an edge, measured with one and not measured are three things', () => {
  const pe = Uint8Array.of(0, 22, 255), tops = (pe) => [0, 1, 2].map((p) => { const [a] = seated([part(box(0, 0, 40, 30), 0, 20, { up: upOf(pe, p) })]), z = [20]; rims([{ p: a, unit: 0, st: { rgb: [90, 90, 90], roof: [80, 80, 80] } }], () => 0, (x, y, h) => z.push(h) - 1, []); return +(Math.max(...z) - 20).toFixed(3); });
  assert.deepEqual(tops(pe), [0, 1.1, UP]); assert.deepEqual(tops(undefined), [UP, UP, UP], 'a map without the field');
});
test('nothing lies in the plane of its neighbour: no parapet under the eaves, no roof board on the roof next door, and a skirt behind its wall', () => {
  const up = (top) => seated([part(box(0, 0, 40, 30), 0, 20), part(box(20, 0, 40, 30), 20, 20.05, { pitched: true, top })])[0].rim[0].map((l) => l.length); assert.deepEqual(up(23), [1, 0, 1, 1]); assert.deepEqual(up(20.05), [1, 1, 1, 1], 'a low cover leaves the edge as it is');
  const row = (z) => { const [a] = seated([part(box(0, 0, 8, 19), 0, 8, { bare: true }), part(box(7.5, 0, 15, 19), 0, z, { bare: true })]), I = []; brim({ V() {}, I: { push: (...l) => I.push(...l) }, P: { n: 0 } }, { seed: 4, paint: 0 }, a.rings[0], 8, [0, 0, 0], a.shut); return I.length / 18; };
  assert.deepEqual([8.1, 7.9, 12, 6].map(row), [3, 3, 3, 4], 'the board goes on over a lower neighbour'); assert.equal(seated([part(box(0, 0, 8, 19), 0, 8, { bare: true })])[0].shut, undefined);
  const [, b] = seated([part(box(0, 0, 40, 30), 0, 20), part(box(5, 5, 35, 25), 20, 40)]), y = [], P = { n: 0 }; skirts([{ p: b, st: { front: 0, rgb: [] }, unit: 1 }], (n) => (n ? 0 : .24), { V: (u, v) => { P.n += 3; y.push(v); }, I: { push() {} }, P }, []); assert.ok(Math.abs(y[0] - 5.02) < 1e-9);
});
test('an outline that moves in keeps its walls straight, and gives up before one turns round', () => {
  const R = inset(box(0, 0, 10, 6), .25); assert.ok(R.flat().every((v, i) => Math.abs(v - [.25, .25, 9.75, .25, 9.75, 5.75, .25, 5.75][i]) < 1e-9)); assert.equal(inset(box(0, 0, 10, .4), .25), null);
});
const turn = (R) => R.reduce((n, v, i) => { const w = R[(i + 1) % R.length]; return n + v[0] * w[1] - w[0] * v[1]; }, 0) / 2, gap = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
// what shift() makes of a building that steps back by m: the walls by their two ends, the triangles of the roof and of the underside, and the outline that stops a player
const back = (R, m, pieces = [[0, 1]]) => {
  const to = [], stops = [], P = { a: [] }, I = { a: [], push: (...l) => I.a.push(...l) }, faces = [], v = (x, y, z) => P.a.push(x, z, -y) / 3 - 1, tri = earcut(R.flat()), lay = (z) => { const k = P.a.length / 3; for (const [x, y] of R) v(x, y, z); const from = I.a.length; I.push(...tri.map((i) => i + k)); return [k, from]; };
  R.forEach((a, i) => { const b = R[(i + 1) % R.length], L = gap(a, b); if (L < .05) return; for (const [f, g] of pieces) { const at = (s, z) => v(a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, z); faces.push({ unit: 0, r: R, i, u: f * L, w: g * L, L, k: at(f, 0), n: 4, nx: (b[1] - a[1]) / L, ny: (a[0] - b[0]) / L }); if (!f) { stops.push({ unit: 0, r: R, i, to, at: to.length }); to.push(...a, ...b, 9); } at(g, 0); at(g, 9); at(f, 9); } });
  const [k, from] = lay(9), [under, below] = lay(3), solid = [9, 1, R.length, ...R.flat(), 0], e = { p: { rings: [R] }, unit: 0, at: 0, under, below, room: tri.length }, walls = faces.slice(); faces.push({ unit: 0, rings: [R], k, n: R.length, tri, from }); shift(faces, [e], stops, () => m, { P, I, earcut }, solid, 0, 0);
  const p = (i) => [P.a[i * 3], -P.a[i * 3 + 2], P.a[i * 3 + 1]], flat = [[], []]; for (let i = 0; i < I.a.length; i += 3) { const t = [0, 1, 2].map((j) => p(I.a[i + j])); flat[+(t[0][2] < 5)].push(turn(t)); } return { ends: walls.map((f) => [p(f.k), p(f.k + 1)]), flat, solid, e, to };
};
const sums = (l) => l.reduce((n, v) => n + v, 0), sound = (R, m, name) => {
  const { ends, flat, solid, e, to } = back(R, m), O = e.out[0]; assert.ok(turn(O) < turn(R), name); ends.forEach(([a, b], i) => assert.ok(gap(a, to.slice(i * 5)) < 1e-9 && gap(b, to.slice(i * 5 + 2)) < 1e-9, `${name}: a player stops beside the wall`)); ends.forEach(([, b], i) => assert.ok(gap(b, ends[(i + 1) % ends.length][0]) < .002, `${name}: a corner is open`));
  assert.ok(flat[0].every((v) => v > -1e-6) && flat[1].every((v) => v < 1e-6), `${name}: a triangle looks the wrong way`); for (const [k, way] of [[0, 1], [1, -1]]) assert.ok(Math.abs(sums(flat[k]) * way - turn(O)) < .02, `${name}: ${sums(flat[k])} of ${turn(O)} m²`); assert.equal(solid[0], 9 - m); assert.deepEqual(solid.slice(3, 3 + R.length * 2), O.flat(), 'the player stands on the roof that is drawn');
};
test('a building that steps back keeps its corners closed, its roof whole, and stops a player where it is drawn', () => {
  const L = [[0, 0], [20, 0], [20, 8], [12, 8], [12, 14], [6, 18], [0, 14]]; assert.deepEqual(stepped([L], .4)[0].map((v) => v.map((n) => +n.toFixed(6))), inset(L, .4).map((v) => v.map((n) => +n.toFixed(6))), 'as inset() where nothing turns round');
  const shapes = { L, 'a sharp corner': [[0, 0], [20, 0], [0, 4]], 'a wall shorter than the step': [[0, 0], [20, 0], [20, 10], [.2, 10], [0, 9.8]], 'a notch as wide as a hand': [[0, 0], [9, 0], [9, 6], [5, 6], [5, 4], [4.9, 4], [4.9, 6], [0, 6]], 'a spike': [[3.48, 5.1], [.3, 5.18], [.16, .1], [3.54, 0], [3.74, 7.42]] };
  for (const [name, R] of Object.entries(shapes)) for (const m of [.08, .24, .56]) sound(R, m, `${name}, ${m} m`);
  const { ends } = back(L, .4, [[0, .3], [.3, 1]]); assert.ok(gap(ends[0][1], ends[1][0]) < 1e-9 && Math.abs(ends[0][1][0] - 6) < 1e-9, 'a piece in the middle of a wall only steps back'); assert.ok(gap(ends[1][1], ends[2][0]) < 1e-9);
  const thin = box(0, 0, 9, .1), yard = [box(0, 0, 9, 9), box(.5, .5, 8.5, 8.5).reverse()], net = (m) => sums(stepped(yard, m).map(turn)); assert.deepEqual(stepped([thin], .4), [thin], 'nothing would be left, so it stays');
  assert.ok(Math.abs(net(.2) - (8.6 ** 2 - 8.4 ** 2)) < 1e-6); for (const m of [.3, .56, 9]) assert.ok(net(m) > 0 && stepped(yard, m)[1].every((v) => has({ rings: [stepped(yard, m)[0]] }, ...v)), 'a courtyard and the street side do not cross');
  const [street, court] = stepped([box(0, 0, 20, 20), box(.05, .05, 19.95, 19.95).reverse()], .4); assert.ok(Math.abs(street[0][0] - .4) < 1e-9 && Math.abs(Math.min(...court.flat()) - .45) < 1e-9, 'a thin band moves as a whole');
  const near = stepped([box(0, 0, 40, 40), box(20, .3, 24, 9).reverse()], .4)[0]; assert.ok(Math.abs(near[2][0] - 39.6) < 1e-9 && Math.abs(near[2][1] - 39.6) < 1e-9, 'only the walls beside a narrow place move less');
});
test('on the map no building folds or closes its courtyard, however far it steps back', () => {
  for (const id of ['3_5', '11_13', '5_2', '6_3']) {
    const b = gunzipSync(readFileSync(new URL(`../public/data/vancouver/tiles/${id}.bin`, import.meta.url))), d = parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); let q = 0, o = 0, less = 0, all = 0;
    for (let p = 0; p < d.pb.length; p++) {
      const rings = []; for (let r = 0; r < d.pr[p]; r++) { const R = []; for (let n = d.rn[q++]; n > 0; n--, o += 2) R.push([d.xy[o] / 50, d.xy[o + 1] / 50]); rings.push(R); }
      for (let k = 1; k < 8; k++) { const O = stepped(rings, k * .08), flat = O.flat(), holes = []; all++; const net = sums(O.map(turn)), long = sums(rings.map((R) => sums(R.map((v, i) => gap(v, R[(i + 1) % R.length]))))); if (sums(rings.map(turn)) - net < long * k * .04) less++; for (let r = 1, n = O[0].length; r < O.length; n += O[r].length, r++) holes.push(n); const tri = earcut(flat.flat(), holes); let area = 0; for (let i = 0; i < tri.length; i += 3) area += Math.abs(turn([0, 1, 2].map((j) => flat[tri[i + j]]))); assert.ok(Math.abs(area - net) < .02 + net * .001, `${id}:${p}, step ${k}: ${area} of ${net} m²`); }
    }
    if (process.env.COUNT) console.log('LESS', id, less, all); assert.ok(less / all < .05, `${id}: ${less} of ${all} do not get half as far as they should`);
  }
});
test('the edge has a top that faces up and a side that faces the roof, and both meet', () => {
  const p = part(box(0, 0, 20, 10), 0, 12), [a] = seated([p]), P = [], idx = [], put = (x, y, z) => P.push([x, y, z]) - 1; rims([{ p: a, unit: 0, st: { rgb: [90, 90, 90], roof: [80, 80, 80] } }], () => 0, put, idx); assert.equal(idx.length, 4 * 4 * 3); assert.equal(P.length, 12);
  for (let i = 0; i < idx.length; i += 3) {
    const [u, v, w] = [0, 1, 2].map((k) => P[idx[i + k]]), e = [0, 1, 2].map((k) => v[k] - u[k]), f = [0, 1, 2].map((k) => w[k] - u[k]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], m = [0, 1, 2].map((k) => (u[k] + v[k] + w[k]) / 3);
    if (Math.abs(n[2]) > 1e-9) assert.ok(n[2] > 0 && Math.abs(m[2] - 12 - UP) < 1e-9); else assert.ok(n[0] * (10 - m[0]) + n[1] * (5 - m[1]) > 0, 'it looks inwards');
  }
  assert.ok(Math.min(...P.map((v) => v[2])) < 12 && THICK < UP);
});

const has = (p, x, y) => p.rings.reduce((on, r) => { for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) on = !on; return on; }, false);
const CORNERS = { '-4_0': [[403.245, 338.352, 25.375]], '7_4': [[47.206, 66.608, 156.455]] }, STANDS = { '10_2': [[166.15333, 338.98667]], '-4_0': [[408.69333, 346.54667]], '3_5': [[42.697, 270.233]], '11_13': [[215.617, 117.143]] }, WALKS = { '7_2': [[71.226, 255.069, 73.1, 256.72, 14.82]] }, ONCE = { '5_2': [[235.58, 60.96667, 32.14]] };
// what the game draws: a wall that rises above a high flat roof has an inner side, and under a storey on a roof there is no slit
test('in the city, high flat roofs have closed edges and nothing floats above them', async () => {
  const base = new URL('../public/data/vancouver/', import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base)));
  let got; const send = globalThis.postMessage, real = globalThis.fetch; globalThis.postMessage = (o) => { got = o; }; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: raw('terrain.bin'), extent: man.extent, sea: man.seaLevel, shops: raw('shops.bin'), rooms: JSON.parse(readFileSync(new URL('../cities/vancouver/rooms.json', import.meta.url))).rooms } } });
  let edges = 0, open = 0, steps = 0, slits = 0, below = 0, bare = 0, walls = 0, off = 0;
  for (const id of ['6_3', '7_4', '5_6', '4_9', '5_2', '10_2', '-4_0', '3_5', '11_13', '7_2']) {
    await globalThis.onmessage({ data: { id, url: new URL(`tiles/${id}.bin`, base).href, near: false } }); assert.ok(!got.error, got.error); const { pos, idx, rim } = got.build, d = raw(`tiles/${id}.bin`), tris = []; assert.ok(rim > 0 && rim < idx.length);
    for (let i = 0; i < idx.length; i += 3) tris.push([0, 1, 2].map((k) => { const v = idx[i + k] * 3; return [pos[v], -pos[v + 2], pos[v + 1]]; }));
    const cells = new Map(); for (const t of tris) { const [X, Y] = [0, 1].map((a) => t.map((v) => v[a])); for (let i = Math.floor(Math.min(...X) / 10); i <= Math.max(...X) / 10; i++) for (let j = Math.floor(Math.min(...Y) / 10); j <= Math.max(...Y) / 10; j++) { const k = `${i},${j}`; (cells.get(k) || cells.set(k, []).get(k)).push(t); } }
    // the first surface from o along the level direction (x, y) within `far` metres that faces against it
    const meets = (o, x, y, far) => [0, far].flatMap((l) => cells.get(`${Math.floor((o[0] + x * l) / 10)},${Math.floor((o[1] + y * l) / 10)}`) || []).some(([a, b, c]) => {
      const e = [0, 1, 2].map((k) => b[k] - a[k]), f = [0, 1, 2].map((k) => c[k] - a[k]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], g = n[0] * x + n[1] * y; if (g > -1e-9) return false; const t = ((a[0] - o[0]) * n[0] + (a[1] - o[1]) * n[1] + (a[2] - o[2]) * n[2]) / g; if (t < 0 || t > far) return false;
      const p = [o[0] + x * t - a[0], o[1] + y * t - a[1], o[2] - a[2]], nn = n[0] ** 2 + n[1] ** 2 + n[2] ** 2, cr = (u, v) => (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2], v = cr(e, p) / nn, u = cr(p, f) / nn; return u > -1e-3 && v > -1e-3 && u + v < 1.001; });
    const lids = new Set(tris.slice(rim / 3)), roof = (x, y, top, edge = true) => Math.max(-99, ...(cells.get(`${Math.floor(x / 10)},${Math.floor(y / 10)}`) || []).filter((t) => edge || !lids.has(t)).map(([a, b, c]) => { const n = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (n < 1e-6) return -99; const u = ((b[0] - x) * (c[1] - y) - (b[1] - y) * (c[0] - x)) / n, v = ((c[0] - x) * (a[1] - y) - (c[1] - y) * (a[0] - x)) / n, z = u * a[2] + v * b[2] + (1 - u - v) * c[2]; return u > -1e-4 && v > -1e-4 && u + v < 1.0001 && z < top + .1 ? z : -99; }));
    // Real buildings that step back. Every wall that ends within 1.2 m of an open corner meets the next one there, whoever stands on a roof stands on what is drawn, and a roof lies there once
    for (const [x, y, z] of CORNERS[id] || []) { const ends = [[], []]; for (let i = 0; i < rim; i += 3) { const [a, b, c] = [idx[i], idx[i + 1], idx[i + 2]].map((k) => [pos[k * 3], -pos[k * 3 + 2], pos[k * 3 + 1]]); if (gap(b, c) < 1e-4 && Math.abs(b[2] - c[2]) > .3 && b[2] < z && c[2] > z) [a, b].forEach((v, k) => { if (gap(v, [x, y]) < 1.2) ends[k].push(v); }); } assert.ok(ends[0].length && ends[1].length, `${id}: no corner at ${x}, ${y}`); for (const v of ends[1]) assert.ok(ends[0].some((w) => gap(v, w) < .002), `${id}: the corner at ${x}, ${y} is open by ${Math.min(...ends[0].map((w) => gap(v, w)))} m`); }
    const S = got.roofs, over = (x, y) => { const tops = []; for (let i = 0; i < S.length;) { const top = S[i++], R = []; for (let n = S[i++]; n > 0; n--) { const r = []; for (let k = S[i++]; k > 0; k--, i += 2) r.push([S[i] - got.x, S[i + 1] - got.y]); R.push(r); } i += S[i] * 9 + 1; if (has({ rings: R }, x, y)) tops.push(top); } return Math.max(...tops); };
    for (const [x, y] of STANDS[id] || []) { const h = Math.max(-99, over(x, y)); assert.ok(Math.abs(h - roof(x, y, 1e3, false)) < .02, `${id}: at ${x}, ${y} a player stands at ${h} m, the roof is at ${roof(x, y, 1e3, false)} m`); }
    for (const [x, y, z] of ONCE[id] || []) { const n = tris.filter(([a, b, c]) => Math.abs(a[2] - z) < .5 && Math.abs(b[2] - a[2]) + Math.abs(c[2] - a[2]) < 1e-3 && Math.abs(turn([a, b, c])) > 1e-6 && [[a, b], [b, c], [c, a]].every(([p, q]) => turn([p, q, [x, y]]) * turn([a, b, c]) > 0)).length; assert.ok(n < 2, `${id}: ${n} roofs in one place at ${x}, ${y}`); }
    // What stops a player on a roof stands where that roof ends, and every such wall is drawn
    const W = [[got.walls, 5], [got.raised, 6]].flatMap(([w, n]) => Array.from({ length: w.length / n }, (_, i) => [...w.slice(i * n, i * n + 5)])).flat(), ends = new Set(); for (let i = 0; i < pos.length; i += 3) for (const u of [-.4, .4]) for (const v of [-.4, .4]) ends.add(`${Math.round(pos[i] * 50 + u)},${Math.round(-pos[i + 2] * 50 + v)}`);
    for (let i = 0; i < W.length; i += 5) { walls++; for (const k of [0, 2]) if (!ends.has(`${Math.round((W[i + k] - got.x) * 50)},${Math.round((W[i + k + 1] - got.y) * 50)}`)) { off++; break; } }
    for (const [x, y, u, v, z] of WALKS[id] || []) { let t = 1; for (let i = 0; i < W.length; i += 5) { const [a, b] = [[W[i] - got.x, W[i + 1] - got.y], [W[i + 2] - got.x, W[i + 3] - got.y]], [e, f, g, h] = [turn([a, b, [x, y]]), turn([a, b, [u, v]]), turn([[x, y], [u, v], a]), turn([[x, y], [u, v], b])]; if (W[i + 4] > z && e * f < 0 && g * h < 0) t = Math.min(t, e / (e - f)); } const at = Math.max(0, t - .005), on = roof(x + (u - x) * at, y + (v - y) * at, z); assert.ok(t < 1 && Math.abs(on - z) < .1, `${id}: the wall stops a player at ${t}, where the roof lies at ${on} m`); }
    let q = 0, o = 0; const all = []; for (let p = 0; p < d.pb.length; p++) { const rings = []; for (let r = 0; r < d.pr[p]; r++) { const R = []; for (let n = d.rn[q++]; n > 0; n--, o += 2) R.push([d.xy[o] / 50, d.xy[o + 1] / 50]); rings.push(R); } all.push({ rings, z0: d.pz[p * 2] / 100 - 20, z1: d.pz[p * 2 + 1] / 100 - 20 }); }
    const higher = (x, y, z) => all.some((p) => p.z1 > z + .3 && p.z0 < z + .1 && has(p, x, y));
    // whoever looks up at an overhang sees its underside: a surface that faces down, at the foot of its walls
    const shut = (x, y, z) => (cells.get(`${Math.floor(x / 10)},${Math.floor(y / 10)}`) || []).some(([a, b, c]) => { const n = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (n > -1e-6) return false; const u = ((b[0] - x) * (c[1] - y) - (b[1] - y) * (c[0] - x)) / n, v = ((c[0] - x) * (a[1] - y) - (c[1] - y) * (a[0] - x)) / n, h = u * a[2] + v * b[2] + (1 - u - v) * c[2]; return u > -1e-3 && v > -1e-3 && u + v < 1.001 && h < z + .02 && h > z - .6; });
    q = o = 0; for (let p = 0; p < d.pb.length; p++) { const z1 = d.pz[p * 2 + 1] / 100 - 20, z0 = d.pz[p * 2] / 100 - 20, front = d.bz[d.pb[p] * 4] / 100 - 20, pitched = [...d.gable].some((v, i) => i % 3 === 0 && v === p), R = []; for (let r = 0; r < d.pr[p]; r++) { const n = d.rn[q++]; for (let i = 0; i < n; i++, o += 2) if (!r) R.push([d.xy[o] / 50, d.xy[o + 1] / 50]); }
      if (pitched || z1 - front < 7.1) continue; R.forEach((a, i) => { const b = R[(i + 1) % R.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 3) return; const nx = (b[1] - a[1]) / L, ny = (a[0] - b[0]) / L, x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2;
        if (z1 - z0 > 1 && ![.1, .6, 1.2].some((k) => higher(x - nx * k, y - ny * k, z1))) { const X = x - nx * 1.2, Y = y - ny * 1.2, h = roof(X, Y, z1) + .25; if (meets([x + nx * .6, y + ny * .6, h], -nx, -ny, 1.4)) { edges++; if (!meets([X, Y, h], nx, ny, 1.9)) open++; } }
        if (z0 > front + 2.5) for (const k of [.1, .3, .5, .7, .9]) { const X = a[0] + (b[0] - a[0]) * k - nx * .8, Y = a[1] + (b[1] - a[1]) * k - ny * .8; if (has(all[p], X, Y) && !all.some((p) => p.z0 < z0 - .01 && p.z1 > z0 - .7 && has(p, X, Y))) { below++; if (!shut(X, Y, z0)) bare++; } }
        const u = x + nx * .6, v = y + ny * .6, on = z0 > front + 7.1 ? roof(u, v, z0) : -99; if (on > z0 - 1.2) { steps++; if (z0 - on > .01 && !meets([u, v, (z0 + on) / 2], -nx, -ny, 1.4) && meets([u, v, z0 + .5], -nx, -ny, 1.4)) slits++; } }); }
  }
  globalThis.postMessage = send; globalThis.fetch = real; if (process.env.COUNT) console.log('COUNT', open, edges, slits, steps, bare, below, off, walls); assert.ok(walls > 5000 && off === 0, `${off} of ${walls} walls stop a player where none is drawn`); assert.ok(edges > 1000 && steps > 300, `${edges} edges, ${steps} steps`); assert.ok(open / edges < .02, `${open} of ${edges} edges can be looked through`); assert.ok(slits / steps < .02, `${slits} of ${steps} storeys float above their roof`); assert.ok(below > 40 && bare / below < .02, `${bare} of ${below} overhangs have no underside`);
});
