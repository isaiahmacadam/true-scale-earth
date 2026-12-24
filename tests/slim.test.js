// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { test } from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from 'three'; import { Kit, kitMaterial } from '../src/world/kit.js'; import { fold, look, lookCount, pack, REACH, slim, unfold, weld } from '../src/world/slim.js';

test('a flat panel shares its corners, and an edge between two planes stays sharp', () => {
  const flat = [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0], side = [0, 0, 0, 0, 1, 0, 0, 1, 1];
  const g = weld([...flat, ...side]); assert.equal(g.index.count, 9); assert.equal(g.attributes.position.count, 7);
  const p = g.attributes.position, back = [...g.index.array].flatMap((i) => [p.getX(i), p.getY(i), p.getZ(i)]); assert.deepEqual(back, [...flat, ...side]);
  assert.equal(g.attributes.normal.getZ(0), 1); assert.equal(g.attributes.normal.getX(g.index.getX(6)), 1);
});

const read = (g, i) => { const [a, b] = g.attributes.look.array.subarray(i * 2, i * 2 + 2); return { ...look(a), normal: unfold(a >> 13 | b << 3) }; };
test('compact corners keep their colour, their surface and their direction', () => {
  const make = () => new Kit().box(1, 2, 3, { c: '#7a2030', r: .6, finish: 23, run: 2.9 }).ball(1, { c: '#1d1f20', r: .05, m: 1, glow: 1.4, paint: 1 }, 0, 4, 0, 24).build(), a = make(), b = slim(make()), { color, kit, normal } = a.attributes;
  assert.equal(b.attributes.look.count, color.count); assert.deepEqual(Object.keys(b.attributes).sort(), ['look', 'position'].concat(a.attributes.uv ? ['uv'] : []).sort());
  for (let i = 0; i < color.count; i++) {
    const is = read(b, i); for (let k = 0; k < 3; k++) assert.ok(Math.abs(is.color[k] - color.getComponent(i, k)) < .004); for (let k = 0; k < 4; k++) assert.ok(Math.abs(is.kit[k] - kit.getComponent(i, k)) < 2e-4);
    const n = [0, 1, 2].map((k) => normal.getComponent(i, k)), l = Math.hypot(...n); assert.ok(n.reduce((s, v, k) => s + v / l * is.normal[k], 0) > Math.cos(.004), `${n} became ${is.normal}`);
  }
});

test('every direction survives the folding, to a quarter of a degree, and walls stay exactly upright', () => {
  for (const n of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) assert.deepEqual(unfold(fold(...n)).map((v) => v + 0), n);
  for (let i = 0; i < 4000; i++) { const z = 1 - (i + .5) / 2000, r = Math.sqrt(1 - z * z), n = [Math.cos(i * 2.399963) * r, Math.sin(i * 2.399963) * r, z], u = unfold(fold(...n)); assert.ok(n[0] * u[0] + n[1] * u[1] + n[2] * u[2] > Math.cos(.004)); }
});

test('shapes with the same surface share it in the list', () => {
  const box = () => slim(new Kit().box(1, 1, 1, { c: '#123456', r: .77 }).build()), a = box(), n = lookCount(), b = box(); assert.equal(lookCount(), n); assert.equal(a.attributes.look.array[0] & 8191, b.attributes.look.array[0] & 8191);
});
test('light that fades along a wall takes few places in the shared list', () => {
  const n = lookCount(); slim(new Kit().cyl(1, 1, 40, 400, { c: '#654321', r: .71, glow: (x, y, z) => .1 + x * .04 + z * .0013 }).build()); assert.ok(lookCount() - n < 60);
});

// three.js shades a shape that has no `normal` attribute flat. Every rounded hull, dome and column would show its facets.
test('compact shapes are shaded round, like the others', () => {
  const s = { ...THREE.ShaderLib.standard, uniforms: THREE.UniformsUtils.clone(THREE.ShaderLib.standard.uniforms) }; kitMaterial({ slim: true }).onBeforeCompile(s);
  for (const half of [s.vertexShader, s.fragmentShader]) { const at = half.indexOf('#undef FLAT_SHADED'), used = half.search(/#include <normal_(pars_)?(vertex|fragment)/); assert.ok(at >= 0 && at < used, 'one half would shade it flat'); }
  assert.ok(s.vertexShader.includes('#define HAS_NORMAL')); assert.ok(s.uniforms.uLooks);
});

test('a packed shape stands where it stood, and one too long for that stays as it was', () => {
  const make = (w) => slim(new Kit().box(w, 40, 9, { c: '#888' }, 510.3, 71.2, -340.7).ball(3, { c: '#444' }, 480, 60, -350).build()), at = (m, i) => new THREE.Vector3().fromBufferAttribute(m.geometry.attributes.position, i).applyMatrix4(m.matrix);
  const g = make(90), was = g.attributes.position, named = [...g.index.array], m = pack(new THREE.Mesh(g)); assert.equal(m.geometry.attributes.position.array.BYTES_PER_ELEMENT * 4, 8); named.forEach((i, k) => assert.ok(at(m, m.geometry.index.array[k]).distanceTo(new THREE.Vector3().fromBufferAttribute(was, i)) < .003));
  const long = pack(new THREE.Mesh(make(REACH + 1))); assert.equal(long.geometry.attributes.position.array.constructor, Float32Array); assert.equal(long.scale.x, 1); assert.equal(long.geometry.index.array.constructor, Uint16Array);
});
test('corners that are the same in everything are kept once, and every triangle stays as it was', () => {
  const k = new Kit(); for (let i = 0; i < 40; i++) k.box(1, 1, 1, { c: i % 2 ? '#888' : '#889' }, i >> 1, 0, 0); const g = slim(k.build()), look = g.attributes.look.array, was = [...g.index.array].map((v) => [...g.attributes.position.array.slice(v * 3, v * 3 + 3), look[v * 2], look[v * 2 + 1]]), n = g.attributes.position.count, m = pack(new THREE.Mesh(g)), { position: p, look: l } = g.attributes;
  assert.ok(p.count < n * .75, `${p.count} of ${n}`); assert.equal(l.count, p.count); assert.equal(new Set(Array.from({ length: p.count }, (_, v) => [...p.array.slice(v * 4, v * 4 + 3), ...l.array.slice(v * 2, v * 2 + 2)].join())).size, p.count);
  g.index.array.forEach((v, i) => { const q = new THREE.Vector3().fromBufferAttribute(p, v).applyMatrix4(m.matrix); assert.ok(Math.hypot(q.x - was[i][0], q.y - was[i][1], q.z - was[i][2]) < .003); assert.deepEqual([...l.array.slice(v * 2, v * 2 + 2)], was[i].slice(3)); });
});
