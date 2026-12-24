// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { U } from '../src/core/shared.js';
import { Litter, AROUND, STEP } from '../src/world/litter.js';

const cover = (l, x, y) => { const N = Math.sqrt(l.map.image.data.length / 8), c = AROUND * 2 / N, i = Math.floor((x - l.x + AROUND) / c), j = Math.floor((y - l.y + AROUND) / c); return l.map.image.data[(j * N + i) * 4 + 3] / 255; };
const under = (day, r = 5) => { const l = new Litter(); l.on(day); l.begin(100, -50); l.tree(130, -20, r, 2, .5); l.end(); return l; };

test('in early November the leaves lie under their own tree and not out in the open', () => { const l = under(307); assert.ok(cover(l, 130, -20) > .3); assert.ok(cover(l, 130, -20) > cover(l, 136, -20)); assert.equal(cover(l, 100, -50), 0); });
test('in July nothing lies there', () => { const l = under(196); assert.ok(!l.any && !l.full); });
test('the map reaches further than the step after which it is drawn anew', () => assert.ok(AROUND > STEP * 4));
test('at the end of the season the leaves cover most of a tile, and early on only a little of it', () => {
  new Litter(); const d = U.uScatter.value.image.data, share = (from) => { let n = 0; for (let i = 1; i < d.length; i += 4) n += d[i] >= from; return n / (d.length / 4); }; assert.ok(share(40) > .5, share(40)); assert.ok(share(230) < .15 && share(230) > .01, share(230));
});
