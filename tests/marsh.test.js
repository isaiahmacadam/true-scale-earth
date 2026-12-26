// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Reeds stand in the water of their lake, not above it and not on the lawn beside it, and hang from their feet as a mirror image.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { existsSync, readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { whole } from '../src/core/bits.js'; import { lakesOf, read } from '../src/world/trails.js'; import { imageMaterial, Marsh, shore } from '../src/world/marsh.js'; import { reach } from '../src/world/banks.js'; import { sheltered } from '../src/world/water.js';

const base = new URL('../public/data/vancouver/', import.meta.url), there = existsSync(new URL('trails.bin', base)), skip = !there && 'the map has no trails yet';
const raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
// the map of the ground tells inside a lake how high the land around it is: here 60 cm above the water, as at Lost Lagoon
const make = (marsh, lakes) => whole(new Marsh().growing({ marsh, things: [], lakes }, { ground: () => lakes[0].z + .6 })), crowds = (l) => l.g.children.filter((m) => m.isInstancedMesh);
const SQUARE = { b: [0, 0, 120, 120], z: 5, p: [0, 0, 120, 0, 120, 120, 0, 120] };

test('beside a mown lawn every reed stands in the shallow water, none on land and none in the air', () => {
  const [l] = make([{ lake: 'Pond', p: SQUARE.p, lilies: 0, reeds: .5 }], [SQUARE]).lakes, [reeds, brush, heads] = crowds(l).map((m) => m.userData.list); assert.ok(reeds.length > 100, `${reeds.length} reeds`); assert.equal(brush.length, 0, 'no shrubs in open water');
  for (const [x, y, z] of [...reeds, ...heads]) { const d = shore(SQUARE.p, x, y); assert.ok(d > .1 && d < 2.6, `${d} m from the shore`); assert.ok(z < l.z && z > l.z - .1, `${z - l.z} m above the water`); }
});
test('where nobody mows, plants go on over the edge, and only those on the bank rise above the water', () => {
  const [l] = make([{ lake: 'Pond', p: SQUARE.p, lilies: .6, reeds: .5 }], [SQUARE]).lakes, all = crowds(l).slice(0, 3).flatMap((m) => m.userData.list), wet = all.filter(([x, y]) => shore(SQUARE.p, x, y) >= 0); assert.ok(all.length > wet.length && wet.length > 100);
  for (const [, , z] of wet) assert.ok(z < l.z, `${z - l.z} m above the water`);
});
test('what stands in the water has a mirror image, turned over at the water, in the colour of the day', () => {
  const m = make([{ lake: 'Pond', p: SQUARE.p, lilies: 0, reeds: .5 }], [SQUARE]), [l] = m.lakes, [reeds, , heads, image] = crowds(l), tone = (c) => c.geometry.attributes.tone; assert.equal(image.count, reeds.count);
  const at = (c, i) => { c.updateMatrixWorld(); const M = new THREE.Matrix4(); c.getMatrixAt(i, M); return new THREE.Vector3(0, 1, 0).applyMatrix4(M).applyMatrix4(c.matrixWorld); }, a = at(reeds, 3), b = at(image, 3); assert.ok(Math.abs(a.x - b.x) + Math.abs(a.z - b.z) < 1e-6); assert.ok(Math.abs((a.y + b.y) / 2 - l.z) < 1e-6);
  for (const day of [20, 200]) { m.dress(day); for (let i = 0; i < reeds.count; i++) assert.deepEqual([tone(image).getX(i), tone(image).getY(i), tone(image).getZ(i)], [tone(reeds).getX(i), tone(reeds).getY(i), tone(reeds).getZ(i)]); assert.equal([...tone(image).array].filter((v, i) => i % 4 === 3 && v === 2).length, heads.count, 'brown heads only where the plant has some'); } assert.ok(image.geometry.index.count < reeds.geometry.index.count * .6, 'at little more than half the triangles'); assert.equal(imageMaterial({ value: 1 }).depthWrite, false);
});
test('in Vancouver no reed floats and none grows on the lawn or the bank at Lost Lagoon', { skip }, () => {
  const d = read(raw('trails.bin')), man = JSON.parse(readFileSync(new URL('city.json', base))), lakes = lakesOf(man), ground = () => .9, bank = whole(reach(man, ground)), m = whole(new Marsh().growing({ ...d, lakes }, { ground }, bank)); assert.equal(m.lakes.length, d.marsh.length);
  for (const l of m.lakes) { let n = 0; for (const c of crowds(l).slice(0, 3)) for (const [x, y, z] of c.userData.list) { const e = shore(l.p, x, y); if (e >= 0) { n++; assert.ok(z < l.z, `${l.m.lake}: ${z - l.z} m above the water at ${x}, ${y}`); if (!l.m.lilies) assert.ok(e > bank(x, y), `${l.m.lake}: on the bank at ${x}, ${y}`); } else assert.ok(l.m.lilies, `${l.m.lake}: on the lawn at ${x}, ${y}`); } assert.ok(n > 300, `${l.m.lake}: ${n}`); }
});
test('a bank reaches out into the water where there is one', () => {
  const man = { lakes: [{ z: 5, p: SQUARE.p, bank: [2, 0, 1] }] }, out = whole(reach(man, () => 6)); assert.ok(out(60, 1) > .5 && out(60, 1) < 3.6, out(60, 1)); assert.equal(out(60, 119), 0); assert.equal(out(60, 60), 0);
});
test('a lake among trees is not the open sea', () => { assert.ok(sheltered(157000) < .45); assert.ok(sheltered(40000) < .2); assert.equal(sheltered(100), .05); assert.equal(sheltered(3e6), 1); });
