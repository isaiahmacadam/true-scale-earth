// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Two bridge decks side by side at different heights: right up to the slit between them each side keeps its own height.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Land } from '../src/city/land.js'; import { Terrain } from '../src/city/terrain.js'; import { gather } from '../src/city/blocks.js';

const N = 40, askew = (x) => 40 + (x - 40) * .4;                // the slit runs across the 2 m grid at an angle
function land(rifts) {
  const deck = new Uint16Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) deck[j * N + i] = (j * 2 > askew(i * 2) ? 12 : 10) * 100 + 2000;
  return { meta: { w: 21, h: 21, cell: 4, dw: N, dh: N, dcell: 2, rcell: 1, rw: 80, rh: 80 }, cm: new Uint16Array(441).fill(2000), path: null, decks: gather(deck, N, N), ride: gather(new Uint8Array(800), 10, 80), wet: null, rifts };
}
const is = (a, b, where = '') => assert.ok(Math.abs(a - b) < 1e-6, `${a} instead of ${b} ${where}`);
const bent = { n: Uint16Array.of(4), p: Int32Array.of(200, 4000, 3900, 4000, 4100, 4200, 7800, 4200) };      // straight on, a small step aside, straight on
const line = { n: Uint16Array.of(2), p: Int32Array.of(200, askew(2) * 100, 7800, askew(78) * 100) };

test('a deck keeps its height up to the slit beside a lower one', () => {
  const T = new Land(land(line), [0, 0]); for (let x = 10; x < 70; x += .3) for (const s of [.55, 1, 2, 4]) { is(T.deck(x, askew(x) + s), 12, `above, at ${x}`); is(T.deck(x, askew(x) - s), 10, `below, at ${x}`); }
});
test('the tile workers get the slits too, and a map without any works as before', () => {
  const T = new Terrain(land(line), [0, 0]), W = new Land(structuredClone(T.parts()), [0, 0]); is(W.deck(30.3, askew(30.3) + .5), 12); is(new Land(land(null), [0, 0]).deck(20, 60), 12);
});
test('a long straight piece does not reach past a bend', () => {
  const at = (x) => (x < 39 ? 40 : x > 41 ? 42 : x + 1), d = land(bent), deck = new Uint16Array(N * N), T = (d.decks = gather(deck.map((_, k) => ((k / N | 0) * 2 > at(k % N * 2) ? 12 : 10) * 100 + 2000), N, N), new Land(d, [0, 0])); for (let x = 10; x < 70; x += .3) { const y = at(x); is(T.deck(x, y + .8), 12, `above, at ${x}`); is(T.deck(x, y - .8), 10, `below, at ${x}`); }
});
