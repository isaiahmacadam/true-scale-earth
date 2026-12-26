// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { test } from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from 'three'; import { Kit, kitMaterial } from '../src/world/kit.js'; import { apart, fold, giveBack, Lent, look, lookCount, lookMisses, lookMost, pack, PLACES, REACH, slim, slimming, unfold, weld } from '../src/world/slim.js'; import { whole } from '../src/core/bits.js'; import { FIRST, limitsOf, tighten } from '../tools/limits.mjs';

test('a flat panel shares its corners, and an edge between two planes stays sharp', () => {
  const flat = [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0], side = [0, 0, 0, 0, 1, 0, 0, 1, 1];
  const g = weld([...flat, ...side]); assert.equal(g.index.count, 9); assert.equal(g.attributes.position.count, 7);
  const p = g.attributes.position, back = [...g.index.array].flatMap((i) => [p.getX(i), p.getY(i), p.getZ(i)]); assert.deepEqual(back, [...flat, ...side]);
  assert.equal(g.attributes.normal.getZ(0), 1); assert.equal(g.attributes.normal.getX(g.index.getX(6)), 1);
});

const read = (g, i) => { const [l, d] = apart(...g.attributes.look.array.subarray(i * 2, i * 2 + 2)); return { ...look(l), normal: unfold(d) }; };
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
  const box = () => slim(new Kit().box(1, 1, 1, { c: '#123456', r: .77 }).build()), a = box(), n = lookCount(), b = box(); assert.equal(lookCount(), n); assert.equal(place(a), place(b));
});
test('look and direction fill the 4 bytes of a corner and never run into each other', () => {
  const last = fold(0, 0, -1), all = (PLACES - 1) + Math.max(last, 681 * 681 - 1) * PLACES; assert.ok(all < 2 ** 32); assert.deepEqual(apart(all & 65535, all >>> 16), [PLACES - 1, 681 * 681 - 1]);
});
// The graphics card reads the numbers with sums of its own. Here those sums are taken from the shader as they stand there and worked out for real corners, and nothing of slim.js is asked for help
test('the shader reads the same look and the same direction out of a corner', () => {
  const s = { ...THREE.ShaderLib.standard, uniforms: THREE.UniformsUtils.clone(THREE.ShaderLib.standard.uniforms) }; kitMaterial({ slim: true }).onBeforeCompile(s); const v = s.vertexShader, find = (re) => { const m = v.match(re); assert.ok(m, `${re} is not in the shader`); return m.slice(1); };
  const sums = (text, ...names) => new Function(...names, `const { trunc: int } = Math, uint = (n) => n >>> 0; return ${text.replace(/(\d)u\b/g, '$1')};`);
  const [all] = find(/uint look_n\(\)\{ return ([^;]+); \}/), [at, x, y] = find(/vec4 look_\(int k\)\{ int i = ([^;]+); return texelFetch\(uLooks, ivec2\((.+?), (i [^)]+)\), 0\); \}/), [dir, a, b, half] = find(/vec3 unfold\(\)\{ int d = ([^;]+); vec3 n = vec3\(vec2\(float\(([^)]+)\), float\(([^)]+)\)\) \/ (\d+)\. - 1\., 0\.\);/);
  const number = (look) => sums(all, 'look')(look) >>> 0, place = (n) => sums(at, 'look_n')(() => n), { data, width } = s.uniforms.uLooks.value.image, texel = (i, k) => { const o = (Math.trunc(sums(y, 'i')(i)) * width + sums(x, 'i', 'k')(i, k)) * 4; return data.subarray(o, o + 4); };
  const kit = new Kit(); for (let i = 0; i < 300; i++) kit.ball(1, { c: `#${(0x203040 + i * 7919).toString(16)}`, r: (i % 97) / 100, m: i % 3 / 2, glow: i % 5 / 4 }, i * 3, 0, 0, 8); const g = kit.build(), { normal: N, color: C, kit: K } = g.attributes, L = slim(g).attributes.look.array; let last = 0;
  for (let i = 0; i < N.count; i++) {
    const n = number({ x: L[i * 2], y: L[i * 2 + 1] }), p = place(n), d = sums(dir, 'look_n')(() => n), [c, k] = [texel(p, 0), texel(p, 1)]; last = Math.max(last, p); for (let q = 0; q < 3; q++) assert.ok(Math.abs(c[q] - C.getComponent(i, q)) < .005, `corner ${i}, colour`); for (let q = 0; q < 4; q++) assert.ok(Math.abs(k[q] - K.getComponent(i, q)) < 2e-4, `corner ${i}, surface`);
    let u = sums(a, 'd')(d) / half - 1, w = Math.trunc(sums(b, 'd')(d)) / half - 1; const z = 1 - Math.abs(u) - Math.abs(w); if (z < 0) [u, w] = [(1 - Math.abs(w)) * (u < 0 ? -1 : 1), (1 - Math.abs(u)) * (w < 0 ? -1 : 1)];      // an octahedron, folded open: the lower half lies in the corners
    const l = Math.hypot(u, w, z), m = [0, 1, 2].map((q) => N.getComponent(i, q)), o = Math.hypot(...m); assert.ok((u * m[0] + w * m[1] + z * m[2]) / l / o > Math.cos(.0045), `corner ${i}, direction`);
  }
  assert.ok(last > 256, 'also in the rows further down');
  // the same for every place there is, to the very last one
  const every = new Lent(), room = PLACES - lookCount(), many = [...Array(room).keys()], full = new THREE.BufferGeometry(), put = (name, wide, f) => full.setAttribute(name, new THREE.BufferAttribute(Float32Array.from(many.flatMap(f)), wide)); put('normal', 3, () => [0, 0, 1]); put('color', 3, (i) => [(i % 128 / 255) ** 2, (Math.floor(i / 128) / 255) ** 2, .9]); put('kit', 4, () => [.123, 0, 0, 0]);
  const own = whole(slimming(full, every)).attributes.look.array, taken = new Set(); for (const i of many) { const p = place(number({ x: own[i * 2], y: own[i * 2 + 1] })), c = texel(p, 0); taken.add(p); assert.ok(c[2] === Math.fround(.9) && Math.round(Math.sqrt(c[0]) * 255) === i % 128 && Math.round(Math.sqrt(c[1]) * 255) === Math.floor(i / 128) && texel(p, 1)[0] === Math.fround(.123), `place ${p}`); }
  assert.equal(taken.size, room); assert.ok(taken.has(PLACES - 1)); giveBack(every); assert.equal(lookCount(), PLACES - room);
});
test('light that fades along a wall takes few places in the shared list', () => {
  const n = lookCount(); slim(new Kit().cyl(1, 1, 40, 400, { c: '#654321', r: .71, glow: (x, y, z) => .1 + x * .04 + z * .0013 }).build()); assert.ok(lookCount() - n < 60);
});
// The list has 9216 places. It was full after a ride through a few neighbourhoods: from then on new buildings had wrong colours, and each took a tenth of a second
const board = (c, r = .5) => new Kit().box(1, 1, 1, { c, r }).build(), place = (g) => apart(...g.attributes.look.array)[0], short = (g, lent) => whole(slimming(g, lent));
test('what stands only for a while gives its places in the list back, but not those that somebody else still uses', () => {
  const n = lookCount(), a = new Lent(), b = new Lent(); short(board('#a1b2c3', .611), a); short(board('#a1b2c4', .611), a); short(board('#a1b2c4', .611), b); short(board('#a1b2c5', .611), b); assert.equal(lookCount(), n + 3);
  const kept = place(slim(board('#a1b2c5', .611))); giveBack(a); giveBack(a); assert.equal(lookCount(), n + 2, 'the second one is still in use'); giveBack(b); giveBack(b); assert.equal(lookCount(), n + 1, 'somebody else keeps the third for good');
  const c = new Lent(), p = place(short(board('#0a1b2c', .612), c)); assert.notEqual(p, kept); assert.ok(Math.abs(look(kept).kit[0] - .611) < 1e-6 && Math.abs(look(p).kit[0] - .612) < 1e-6); giveBack(c); assert.equal(lookCount(), n + 1);
});
test('when the list is full, a new look takes the one most like it, asks for it only once, and the next building gets a place of its own as soon as there is one', () => {
  const n = lookCount(), all = new Lent(), more = new Lent(); for (let i = 0; lookCount() < PLACES; i++) { const g = board('#000000', .5), c = g.attributes.color.array; for (let q = 0; q < c.length; q++) c[q] = (Math.floor(i / 21 ** (q % 3)) % 21 / 20) ** 2; short(g, all); }
  const g = board('#8899aa', .5), like = look(place(short(g, more))).color, want = new THREE.Color('#8899aa'); for (const [i, k] of ['r', 'g', 'b'].entries()) assert.ok(Math.abs(Math.sqrt(like[i]) - Math.sqrt(want[k])) < .04, `${like} for ${want.toArray()}`);
  let t = performance.now(); for (let i = 0; i < 300; i++) short(board('#8899aa', .5), more); t = performance.now() - t; assert.ok(t < 250, `300 of the same took ${t.toFixed(0)} ms`); assert.equal(lookCount(), PLACES); assert.equal(lookMost(), PLACES);
  giveBack(all); const next = new Lent(), own = look(place(short(board('#8899aa', .5), next))).color; assert.ok(Math.abs(own[0] - want.r) < 1e-6); giveBack(more); giveBack(next); assert.equal(lookCount(), n); assert.equal(lookMost(), PLACES, 'the most that were taken stays known');
});
test('a look that found the list full keeps the one it got, whoever comes and goes, and asks for a place of its own only on the next visit', () => {
  const others = new Lent(), here = new Lent(), later = new Lent(), again = new Lent(), n = lookCount(); for (let i = 0; lookCount() < PLACES; i++) { const g = board('#000000', .5), c = g.attributes.color.array; for (let q = 0; q < c.length; q++) c[q] = (Math.floor(i / 21 ** (q % 3)) % 21 / 20) ** 2; short(g, others); }
  const mine = place(short(board('#8899aa', .5), here)), was = look(mine); assert.equal(place(short(board('#8899aa', .5), here)), mine, 'the same look gets the same one each time');
  giveBack(others); assert.deepEqual(look(mine), was, 'whoever had it first has gone'); for (let i = 0; i < 600; i++) short(board(`#${(0x100000 + i * 977).toString(16)}`, .5), later); assert.deepEqual(look(mine), was, 'nobody else gets the place while it is in use');
  assert.notEqual(place(short(board('#8899aa', .5), again)), mine, 'now there is room for its own'); assert.equal(place(short(board('#8899aa', .5), here)), mine, 'but who stands there already keeps the same one'); for (const l of [here, later, again]) giveBack(l); assert.equal(lookCount(), n);
});
test('a building that is still being put together when others leave has one colour, not two', () => {
  const n = lookCount(), others = new Lent(), here = new Lent(), c = () => board('#8899aa', .37); for (let i = 0; lookCount() < PLACES; i++) { const g = board('#000000', .5), k = g.attributes.color.array; for (let q = 0; q < k.length; q++) k[q] = (Math.floor(i / 21 ** (q % 3)) % 21 / 20) ** 2; short(g, others); }
  const first = place(short(c(), here)); assert.ok(Math.abs(look(first).kit[0] - .37) > .1, 'another one stands in');
  const big = new Kit(); for (let i = 0; i < 1200; i++) big.box(1, 1, 1, { c: '#8899aa', r: .37 }, i); const g = big.build(), work = slimming(g, here); assert.ok(!work.next().done, 'a pause in the middle'); giveBack(others); assert.ok(lookCount() < PLACES); const l = whole(work).attributes.look.array;
  for (let i = 0; i < l.length; i += 2) assert.equal(apart(l[i], l[i + 1])[0], first); assert.equal(place(short(c(), here)), first, 'and so has its next part');
  const kept = new Lent(true); assert.notEqual(place(short(c(), kept)), first, 'a building that comes later has its own'); giveBack(here); assert.equal(lookCount(), n + 1, 'that one stands for good');
});
test('the same for a shape that stands for good', () => {
  const others = new Lent(); for (let i = 0; lookCount() < PLACES; i++) { const g = board('#000000', .5), k = g.attributes.color.array; for (let q = 0; q < k.length; q++) k[q] = (Math.floor(i / 21 ** (q % 3)) % 21 / 20) ** 2; short(g, others); }
  const big = new Kit(); for (let i = 0; i < 1200; i++) big.box(1, 1, 1, { c: '#99aa88', r: .36 }, i); const g = big.build(), work = slimming(g); assert.ok(!work.next().done); giveBack(others); while (!work.next().done); const l = g.attributes.look.array, one = apart(l[0], l[1])[0]; for (let i = 0; i < l.length; i += 2) assert.equal(apart(l[i], l[i + 1])[0], one);
});
test('a list that stays full does not remember every colour that ever asked', () => {
  const others = new Lent(), n = lookCount(); for (let i = 0; lookCount() < PLACES; i++) { const g = board('#000000', .5), c = g.attributes.color.array; for (let q = 0; q < c.length; q++) c[q] = (Math.floor(i / 21 ** (q % 3)) % 21 / 20) ** 2; short(g, others); }
  for (let i = 0; i < 1500; i++) { const l = new Lent(); short(board(`#${(0x100000 + i * 977).toString(16)}`, .29), l); giveBack(l); assert.equal(l.like.size, 0); } assert.ok(lookMisses() > 100 && lookMisses() <= 512, `${lookMisses()} are remembered`); giveBack(others); assert.equal(lookMisses(), 0); assert.equal(lookCount(), n);
});
// The limit stops a change before the list is full. It may only go up when the list itself gets longer
test('the limit for the shared list ends 5% before the list does', () => { const { looks } = limitsOf(FIRST).speed; assert.ok(looks <= PLACES * .95 && looks > PLACES * .94, `${looks} of ${PLACES}`); });
test('the tool that lowers limits leaves this one alone', () => { const { limits, lower } = tighten({ speed: { looks: 8750, calls: 600 } }, 'ok [speed/looks=8400] [speed/calls=100]'); assert.equal(limits.speed.looks, 8750); assert.deepEqual(lower, ['speed/calls: 600 -> 110']); });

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
