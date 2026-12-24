// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Signs are drawn from strokes, which exist for capitals only: a name in small letters must look the same, not lose its letters.
import test from 'node:test'; import assert from 'node:assert/strict';
import { letters, textWidth } from '../src/world/oldfront.js';

test('a sign shows small letters as capitals', () => {
  const drawn = (name) => { const out = []; letters({ quad: (...q) => out.push(q.slice(0, 4)) }, (u, z, d) => [u, z, d], name, 0, 0, 1, 0, null); return out; };
  assert.deepEqual(drawn('Soup Below'), drawn('SOUP BELOW')); assert.ok(drawn('soup').length > 8); assert.equal(textWidth('Little Inn', 1), textWidth('LITTLE INN', 1));
});

// The notch of M, W and Y once closed up, because two corners that fell on the same step both went missing.
test('letters are open where a real letter is open', () => {
  const covered = (c, x, y) => { let hit = false; const w = textWidth(c, 1); letters({ quad: (a, b, p) => { const s = (p, q) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x * w - p[0]), k = [s(a, b), s(b, p), s(p, a)]; hit ||= k.every((v) => v >= 0) || k.every((v) => v <= 0); } }, (u, z) => [u, z], c, 0, 0, 1, 0, null); return hit; };
  for (const c of 'MUVYHK') assert.ok(!covered(c, .5, .96), `${c} is filled at the top`);
  for (const c of 'AHMNR') assert.ok(!covered(c, .5, .03), `${c} is filled at the bottom`);
  for (const c of 'WX') assert.ok(!covered(c, c === 'W' ? .32 : .5, .97), `${c} is filled at the top`);
  for (const c of 'OD0') assert.ok(!covered(c, .5, .5), `${c} is filled in the middle`); for (const c of 'IEFLHBDPR') assert.ok(covered(c, c === 'I' ? .5 : .2, .5), `${c} has no stem`);
});
