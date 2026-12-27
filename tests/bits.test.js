// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { test } from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { LONG, little, whole } from '../src/core/bits.js'; import { U } from '../src/core/shared.js'; import { Kit } from '../src/world/kit.js'; import { Site } from '../src/world/site.js'; import { bounds } from '../src/world/slim.js';

// a building of `n` boxes, some of them in one plane, on a street of 300 m
const house = (n) => { const s = new Site({ ground: () => 0 }); for (let i = 0; i < n; i++) s.kit.box(1 + i % 7, 2 + i % 5, 3, { c: i % 3 ? '#884433' : '#998877', finish: i % 4 }, (i * 37) % 300, i % 11, (i * 13) % 40); for (let i = 0; i < 90; i++) s.panel([i, 0, 0], [i + 5, 0, 0], [i + 5, 0, 3], [i, 0, 3], { c: '#884433' }); return s; };
const numbers = (g) => { const out = []; g.traverse((o) => { const q = o.geometry; if (q) out.push(Object.entries(q.attributes).map(([k, a]) => [k, a.array.constructor.name, ...a.array]), [...q.index.array], q.userData.steps, o.position.toArray(), o.scale.x, q.boundingBox, q.boundingSphere); }); return out; };

test('a large building comes out the same, at once or a little at a time', () => {
  const at = house(3600).finish(), work = house(3600).finishing(); let n = 0, r; while (!(r = work.next()).done) n++; assert.ok(at.children.length > 1, 'cut into pieces'); assert.ok(n > 60, `${n} pauses`); assert.deepEqual(numbers(r.value), numbers(at));
});
test('all who work in one picture share its few milliseconds, and each gets one step', () => {
  let clock = 0; const now = () => clock, job = (ms) => { const w = (function* () { for (let i = 0; i < 9; i++) { clock += ms; w.n = i + 1; yield; } })(); w.n = 0; return w; }, a = job(1), b = job(1); U.uTime.value += 1; assert.equal(little(a, false, now), false); little(b, false, now); assert.deepEqual([a.n, b.n], [LONG, 1]);
  U.uTime.value += 1; little(b, false, now); little(a, false, now); assert.deepEqual([a.n, b.n], [LONG + 1, 1 + LONG]); assert.equal(little(a, true, now), true); assert.equal(a.n, 9);
});
test('box and ball around a shape are those of three.js, in metres and in small steps', () => {
  const g = new Kit().ball(3, { c: '#888' }, 7, -2, 100).box(1, 2, 3, { c: '#888' }, -4, 0, 90).build(), P = g.attributes.position, small = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(Int16Array.from({ length: 400 }, (_, i) => Math.sin(i * 7) * 32767), 4, true));
  for (const q of [g, small]) { const h = new THREE.BufferGeometry().setAttribute('position', q === g ? P : q.attributes.position); h.computeBoundingBox(); h.computeBoundingSphere(); q.boundingBox = q.boundingSphere = null; whole(bounds(q)); assert.deepEqual([q.boundingBox, q.boundingSphere], [h.boundingBox, h.boundingSphere]); }
});
