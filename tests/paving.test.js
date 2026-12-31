// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Sidewalks that are whole: raised ground is drawn where it was measured, a step between two pieces is closed, and tools/check-paving.mjs sees the ones that are not.
import { readFileSync } from 'node:fs'; import test from 'node:test'; import assert from 'node:assert/strict';
import { Land } from '../src/city/land.js'; import { Terrain } from '../src/city/terrain.js'; import { gather } from '../src/city/blocks.js'; import { seams } from '../src/city/seams.js'; import { above, stepAt } from '../tools/check-paving.mjs';

test('the game and the map build agree inside a curve as well as at its edges', () => {
  // Same bowl as hold_test.py, in centimetres above -20 m. The middle mixes all nine samples.
  const { cm, samples } = JSON.parse(readFileSync(new URL('ground-curve.json', import.meta.url)));
  const land = new Land({ meta: { w: 3, h: 3, cell: 4 }, cm: Uint16Array.from(cm.flat()), decks: gather(new Uint16Array(36), 6, 6), ride: gather(new Uint8Array(24), 2, 12) }, [0, 0]);
  for (const [x, y, want] of samples) assert.ok(Math.abs((land.grid(x, y) + 20) * 100 - want) < 1e-9, `height at ${x}, ${y}`);
});

test('the slope changes smoothly along all four edges of the map, right into the corners', () => {
  // A saddle. The slope out to the edge is different in every row and column. Heights are sampled at cell centres.
  const cm = Uint16Array.from({ length: 64 }, (_, k) => 2000 + (4 * (k % 8) - 14) * (4 * (k >> 3) - 14));
  const t = new Terrain({ meta: { w: 8, h: 8, cell: 4, rw: 32, rh: 32, rcell: 1 }, cm, decks: gather(new Uint16Array(256), 16, 16), ride: gather(new Uint8Array(128), 4, 32) }, [-16, -16]);
  const drawn = new Land(t.parts(), t.extent);
  const check = (x, y) => {
    const h = drawn.level(x, y);
    assert.ok(Math.abs(h - x * y / 100) < 1e-9, `height ${h} at ${x}, ${y}`);
    assert.equal(t.surface(x, y, h), h);
  };
  for (const edge of [-16, -14, 14, 16]) for (const s of [-14, -12, -8, -4, 0, 4, 8, 12, 14]) for (const d of [-.001, .001]) {
    check(edge, s + d); check(s + d, edge);
  }
  for (const x of [-16, 16]) for (const y of [-16, 16]) check(x, y);
});

test('a sloping deck or terrace is drawn at the height that was measured there, not half a metre further on', () => {
  const N = 40, h = (x, y) => 5 + x * .1 + y * .05, deck = new Uint16Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) deck[j * N + i] = Math.round((h(i * 2 + .5, j * 2 + .5) + 20) * 100);      // step 09 takes the first of every two square metres
  const T = new Land({ meta: { w: 21, h: 21, cell: 4, dw: N, dh: N, dcell: 2, rcell: 1, rw: 80, rh: 80 }, cm: new Uint16Array(441).fill(2000), path: null, decks: gather(deck, N, N), ride: gather(new Uint8Array(800), 10, 80), wet: null, rifts: null }, [0, 0]);
  for (let x = 10; x < 70; x += .7) for (let y = 10; y < 70; y += 1.3) assert.ok(Math.abs(T.deck(x, y) - h(x, y)) < .02, `${T.deck(x, y)} instead of ${h(x, y)} at ${x}, ${y}`);
});

// two pieces of ground side by side, the right one lower by `drop`
class List { constructor(T) { this.a = new T(4096); this.n = 0; } push(...v) { for (const x of v) this.a[this.n++] = x; } }
function ground(drop, left = 1, right = 11) {
  const P = new List(Float32Array), N = new List(Int8Array), A = new List(Uint8Array), I = new List(Uint32Array);
  for (const [x0, x1, y, m] of [[10, 20, 5, left], [20, 30, 5 - drop, right]]) { const k = P.n / 3; for (const [x, z] of [[x0, -10], [x1, -10], [x1, -20], [x0, -20]]) { P.push(x, y, z); N.push(0, 127, 0, 0); A.push(m, 0, 0, 0); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  return { P, N, A, I };
}
const open = (g) => { const pic = above({ pos: g.P.a, nor: g.N.a, mat: g.A.a, idx: g.I.a.subarray(0, g.I.n) }, 200); let n = 0; for (let s = 0; s < 200 * 199; s++) if (s % 200 < 199 && stepAt(pic, s, s + 1)) n++; return n; };
test('where two pieces of paving meet at different heights, the step is closed', () => {
  for (const drop of [.1, .15, .6]) { const g = ground(drop); assert.ok(open(g) > 30, `the check doesn't see an open step of ${drop} m`); seams(g.P, g.N, g.A, g.I, new Set([2, 8, 9, 10])); assert.equal(open(g), 0, `a step of ${drop} m stays open`); }
});
test('level ground gets nothing added, and a curb is no fault', () => {
  const g = ground(0), n = g.I.n; seams(g.P, g.N, g.A, g.I, new Set([2, 8, 9, 10])); assert.equal(g.I.n, n); assert.equal(open(ground(.15, 12, 0)), 0);
});
test('the side of a step is one piece where the step changes evenly, and stays open where it has to', () => {
  const side = (low) => {      // the lower piece as strips of a metre each; null: the ground there is level with the upper one
    const g = ground(.15); g.I.n -= 6; g.P.n -= 12; g.N.n -= 16; g.A.n -= 16;
    for (let i = 0; i < 10; i++) { const k = g.P.n / 3, [a, b] = low(i); for (const [x, y, z] of [[20, a, -10 - i], [30, a, -10 - i], [30, b, -11 - i], [20, b, -11 - i]]) { g.P.push(x, y, z); g.N.push(0, 127, 0, 0); g.A.push(11, 0, 0, 0); } g.I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    const n = g.I.n; seams(g.P, g.N, g.A, g.I, new Set([2, 8, 9, 10])); const t = []; for (let q = n; q < g.I.n; q += 3) { const v = [0, 1, 2].map((e) => g.I.a[q + e] * 3); if (v.every((k) => Math.abs(g.P.a[k] - 20) < 1e-6)) t.push(v.map((k) => [-g.P.a[k + 2], g.P.a[k + 1]])); }
    const at = (w) => { let lo = null, hi = null; for (const p of t) for (let e = 0; e < 3; e++) { const [a, b] = [p[e], p[(e + 1) % 3]]; if (a[0] === b[0] || (w - a[0]) * (w - b[0]) > 0) continue; const y = a[1] + (b[1] - a[1]) * (w - a[0]) / (b[0] - a[0]); lo = Math.min(lo ?? y, y); hi = Math.max(hi ?? y, y); } return lo === null ? null : [lo, hi]; };
    return { n: t.length, at };
  };
  const all = (s, low, name) => { for (let w = 10.05; w < 20; w += .1) { const y = s.at(w), i = Math.floor(w - 10), [a, b] = low(i), z = a + (b - a) * (w - 10 - i); assert.ok(y && Math.abs(y[1] - 5) < 1e-3 && y[0] < z - .01 && y[0] > z - .03, `${name}: ${y} above ${z.toFixed(3)} at ${w.toFixed(2)}`); } };
  const level = () => [4.85, 4.85], slope = (i) => [4.9 - i * .03, 4.87 - i * .03], bent = (i) => (i < 5 ? [4.9 - i * .06, 4.84 - i * .06] : [4.6 + (i - 5) * .06, 4.66 + (i - 5) * .06]);
  for (const [name, low] of Object.entries({ level, slope })) { const s = side(low); all(s, low, name); assert.equal(s.n, 2, name); }
  const v = side(bent); assert.ok(v.n > 2 && v.n < 24, `${v.n} triangles`); assert.ok(v.at(15)[0] < 4.63, 'the side is too short in the dip');
  const gap = side((i) => (i > 3 && i < 7 ? [5, 5] : [4.85, 4.85])); assert.equal(gap.n, 8, 'on each side of the gap one straight piece and one that runs out'); for (const w of [15, 15.5, 16]) assert.equal(gap.at(w), null, `closed at ${w}`); for (const w of [10.5, 13.5, 17.5, 19.5]) assert.ok(gap.at(w), `open at ${w}`);
});
// the edge of the path is one long piece, and the lawn's corners lie somewhere along it, a little higher or lower
test('a lawn that ends a finger below or above the path beside it leaves no slit to look through', () => {
  for (const [drop, strip] of [[.014, true], [-.014, true], [.004, false], [.09, false], [-.09, false]]) {      // nine centimetres are a curb: grass would hang over the road in front of it. No wider than the slit needs, or two surfaces lie in one place there
    const g = ground(drop, 2, 3); g.P.a[14] = g.P.a[17] = -8; g.P.a[20] = g.P.a[23] = -22; const n = g.P.n; seams(g.P, g.N, g.A, g.I, new Set([2, 8, 9, 10])); let under = 0;
    for (let v = n; v < g.P.n; v += 3) if (g.P.a[v] > 20.01) { under++; assert.ok(g.P.a[v] < 20.013 && g.P.a[v + 1] < 5 - drop && g.P.a[v + 1] > 5 - drop - .02); } assert.equal(under > 1, strip, `a step of ${drop} m`);
  }
});
