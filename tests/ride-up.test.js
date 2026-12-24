// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Riding up to a car or a boat, its simple shape gives way to the one with all parts. Nobody should see that happen, so both have to
// show the same colours in the same places: each is drawn here from several sides, in squares as large as a dot of the screen where the change happens.
import test from 'node:test'; import assert from 'node:assert/strict';
import { carModels, CAR_KINDS, allParts } from '../src/world/cars.js'; import { BOATS } from '../src/world/craft.js';

const DOT = .035, FAR = .06;                            // m: one dot of a phone at 24 m, where a car changes, and at 46 m, where a boat does
const FROM = { left: [0, 0], right: [Math.PI, 0], front: [Math.PI / 2, 0], back: [-Math.PI / 2, 0], corner: [.7, .12], 'other corner': [-2.4, .12] };
// what is seen from one side: a colour for each square, nearest first
function drawn(g, [turn, tilt], size, DOT) {
  const P = g.attributes.position.array, C = g.attributes.color.array, N = g.attributes.normal.array, I = g.index.array, n = Math.ceil(size / DOT), seen = new Float32Array(n * n).fill(-1e9), out = new Float32Array(n * n * 3).fill(-1), c = Math.cos(turn), s = Math.sin(turn), ct = Math.cos(tilt), st = Math.sin(tilt), q = [];
  for (let i = 0; i < I.length; i += 3) {
    for (let k = 0; k < 3; k++) { const o = I[i + k] * 3, x = P[o] * c - P[o + 2] * s, z = P[o] * s + P[o + 2] * c, y = P[o + 1]; q[k] = [(x / DOT) + n / 2, ((y - 1.4) * ct - z * st) / DOT + n / 2, z * ct + (y - 1.4) * st]; }
    const [a, b, d] = q, area = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]); if (area <= 0) continue;      // turned away
    for (let y = Math.max(0, Math.ceil(Math.min(a[1], b[1], d[1]))); y <= Math.min(n - 1, Math.max(a[1], b[1], d[1])); y++) for (let x = Math.max(0, Math.ceil(Math.min(a[0], b[0], d[0]))); x <= Math.min(n - 1, Math.max(a[0], b[0], d[0])); x++) {
      const u = ((b[0] - x) * (d[1] - y) - (b[1] - y) * (d[0] - x)) / area, v = ((d[0] - x) * (a[1] - y) - (d[1] - y) * (a[0] - x)) / area, w = 1 - u - v; if (u < 0 || v < 0 || w < 0) continue; const z = u * a[2] + v * b[2] + w * d[2], o = y * n + x; if (z <= seen[o]) continue; seen[o] = z; const l = I[i] * 3; for (let k = 0; k < 3; k++) out[o * 3 + k] = Math.sqrt(C[l + k]);
    }
  } return { out, n };
}
// the share of what is seen that has a clearly different colour, a little shift allowed
function apart(a, b) {
  const { out: A, n } = a, { out: B } = b; let all = 0, bad = 0; for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) {
    const o = y * n + x; if (A[o * 3] < 0 && B[o * 3] < 0) continue; all++; let best = 9; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const p = o + j * n + i; best = Math.min(best, Math.abs(A[o * 3] - B[p * 3]) + Math.abs(A[o * 3 + 1] - B[p * 3 + 1]) + Math.abs(A[o * 3 + 2] - B[p * 3 + 2])); } if (best > .5) bad++;
  } return bad / all;
}
for (const [k, [full, simple]] of carModels().entries()) test(`a ${CAR_KINDS[k]} looks the same before and after it gets all its parts`, () => {
  const size = CAR_KINDS[k] === 'bus' ? 13.5 : 8; for (const [name, from] of Object.entries(FROM)) { const share = apart(drawn(full, from, size, DOT), drawn(simple, from, size, DOT)); assert.ok(share < .05, `${(share * 100).toFixed(1)}% of it has another colour, seen from: ${name}`); }
});
test('cars get all their parts before anybody is close to them', () => { for (const reach of [.42, .53, .8, 1]) assert.ok(allParts(reach) > 23); });
for (const [make, L] of BOATS) test(`a boat of ${L} m looks the same before and after it gets all its parts: ${make.name}`, () => {
  const full = make(false), simple = make(true); full.computeBoundingBox(); const { min, max } = full.boundingBox, size = Math.max(max.x - min.x, max.y * 2) + 2;
  // ropes, rails and wires come later, they are finer than a dot. Seen from its ends a boat is small, so they count for more there
  for (const [name, from] of Object.entries(FROM)) { const share = apart(drawn(full, from, size, FAR), drawn(simple, from, size, FAR)), most = /front|back/.test(name) ? .18 : .11; assert.ok(share < most, `${(share * 100).toFixed(1)}% of it has another colour, seen from: ${name}`); }
});
