// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { seams } from '../src/city/seams.js';
import { right } from '../src/city/markings.js';

// From the Vancouver shore in tiles 5_8 and 6_9. A flat foreshore a metre down isolates the step test.
// The cap extends 30 cm over the face. The middle of its outer edge can fall outside the wall search.
function risers(p, cap, shore = 1, top = 13) {
  const buffer = () => ({ a: [], get n() { return this.a.length; }, push(...v) { this.a.push(...v); } });
  const P = buffer(), N = buffer(), A = buffer(), I = buffer(), b = right(p, .3);
  const point = ([x, y], z, m, up = 127) => { P.push(x, z, -y); N.push(0, up, 0, 0); A.push(m, 0, 0, 0); };
  for (const j of [1, 2]) { point(p[j], 2, top); point(b[j], 2, top); }
  I.push(0, 1, 2, 2, 1, 3);
  if (cap) I.shoreCaps = new Map([[1, 3]]);
  for (const j of [1, 2]) { point(p[j], -4, 13, 0); point(p[j], 2, 13, 0); }
  I.push(4, 5, 6, 6, 5, 7);
  const [x, y] = p[1];
  for (const [u, v] of [[-6, -6], [6, -6], [6, 6], [-6, 6]]) point([x + u, y + v], shore, 31);
  I.push(8, 9, 10, 8, 10, 11);
  const n = I.n;
  seams(P, N, A, I, new Set());
  // The short end of this isolated strip can itself need a riser. Keep those as a control.
  let outer = 0, ends = 0, low = 0; const of = new Set();
  for (let i = n; i < I.n; i += 6) {
    const a = I.a[i] * 3, c = I.a[i + 1] * 3;
    const length = Math.hypot(P.a[c] - P.a[a], P.a[c + 2] - P.a[a + 2]);
    if (length > .3 + 1e-6) { outer++; of.add(A.a[I.a[i] * 4]); low = Math.max(low, P.a[c + 1]); } else ends++;
  }
  return { outer, ends, of: [...of], low };
}

for (const [view, p] of [
  ['0035', [[356.26, 368.18], [358.96, 367.60], [361.64, 367.02], [364.34, 366.46]]],
  ['0037', [[231.98, 21.52], [234.50, 20.08], [237, 18.62], [238.86, 17.22]]],
]) test(`granite cap at Stanley Park ${view} gets no second wall over the shore`, () => {
  const plain = risers(p, false), cap = risers(p, true);
  assert.ok(plain.outer > 0, 'an ordinary step of the same shape still needs its face');
  assert.equal(cap.outer, 0);
  assert.equal(cap.ends, plain.ends);
});

// Tile 10_13, Vancouver's (1436.1, 3191.9): the boulders reach up to 25 cm below the cap, and the wall stands 30 cm behind its edge.
test('a narrow gap between boulders and the granite cap is closed in the stone of the cap, down into the ground', () => {
  const p = [[234.25, 392.18], [234.97, 392.22], [237.85, 392.30], [240.7, 392.4]], near = risers(p, true, 1.75);
  assert.ok(near.outer > 0); assert.deepEqual(near.of, [13]); assert.ok(near.low <= 1.7);
  assert.equal(risers(p, true, 1.6).outer, 0);
});

test('a high face from the path to the rocks is masonry, a small step keeps its curb', () => {
  const p = [[356.26, 368.18], [358.96, 367.60], [361.64, 367.02], [364.34, 366.46]];
  assert.deepEqual(risers(p, false, 1, 3).of, [13]);
  assert.deepEqual(risers(p, false, 1.8, 3).of, [12]);
});
