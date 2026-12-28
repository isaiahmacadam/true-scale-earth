// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The loose leaves of hedges and shrubs sit on the plant that is drawn, whatever its size, and stay as small as leaves. They once hung half a metre beside a mound, and beside every hedge.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { Gardens } from '../src/world/gardens.js'; import { corners } from './glsl.js';

const land = (ground) => ({ ground, level: ground, falls: () => true }), flat = land(() => 5), man = { extent: [0, 0], tile: 100 }, city = { addWalls: () => [], dropWalls() {} };
// one of each: hedges of laurel and cedar, short and long and on a slope, shrubs of the map, wide ones listed by hand, and wild ones in a park
function planted(terrain = flat) {
  const lines = [[0, 0, 4, 1.5], [0, 12, 1, .8], [1, 9, 2.6, 2.4], [1, 14, 7.5, 1.2]], things = [[0, 3, 4, .5], [0, 6, 4, 1.3], [1, 9, 4, 1], [6, 12, 6, 2.5], [6, 16, 6, .6], [7, 12, 10, 2]], u = .1;
  const g = new Gardens(new THREE.Scene(), { city, terrain, man }), col = (l, f) => l.map(f), d = { meta: { unit: u }, tiles: Int32Array.from([0, 0, lines.length, things.length, 0]), lk: col(lines, (l) => l[0]), lx: col(lines, (l) => l[1] / u), ly: col(lines, () => 0), lu: col(lines, (l) => l[2] / u), lv: col(lines, () => 0), lh: col(lines, (l) => l[3] * 50), tk: col(things, (t) => t[0]), tx: col(things, (t) => t[1] / u), ty: col(things, (t) => t[2] / u), ts: col(things, (t) => t[3] * 100), ta: col(things, (_, i) => i * 40) };
  g.take(d); g.own([[2, 8, 3.4, 2.3, 0], [7, 8, 2.8, 1.7, 0], [11, 14, 4.4, 2.9, 2]].map(([x, y, w, h, k]) => ({ x, y, w, h, k }))); g.rush = true; g.update(8, 5, 6.7); return g;
}
const matrix = (p, i) => new THREE.Matrix4().fromArray(p.m.instanceMatrix.array, i * 16), key = (p, i) => matrix(p, i).elements.map((v) => v.toFixed(3)).join(), corner = (a, i) => new THREE.Vector3(a.getX(i), a.getY(i), a.getZ(i));
const faces = (g) => Array.from({ length: g.index.count / 3 }, (_, i) => new THREE.Triangle(...[0, 1, 2].map((k) => corner(g.attributes.position, g.index.getX(i * 3 + k)))));
// where leaf number l of lot i begins and how long it is, in the world, as the corners are put there by the graphics card before the plant bulges
function leaf(p, i, l) {
  const at = p.g.attributes, n = at.position.count / 64, M = matrix(p, i), kind = p.tone.array[i * 4 + 3], round = kind % 1 >= .25; if (!at.ra) { const k = l * 6, c = (o) => corner(at.position, k + o).applyMatrix4(M); return { foot: c(0).add(c(1)).multiplyScalar(.5), long: c(0).distanceTo(c(5)) }; }
  const k = l * n, [A, B] = round ? [at.ra, at.rb] : [at.ha, at.hb], a = corner(A, k), b = corner(B, k), t = A.getW(k); if (!round) { let on = Math.floor(kind) / 6; if ((a.x + b.x) / 2 + on >= .5) on--; a.x += on; b.x += on; }
  return { foot: b.lerp(a, t).applyMatrix4(M), long: corner(at.position, k).distanceTo(corner(at.position, k + n - 1)) };
}
const leaves = (p) => p.g.attributes.ra ? 64 : p.g.attributes.position.count / 6;

test('every loose leaf begins on a hedge or shrub that is drawn, on flat ground and on a slope', () => {
  for (const terrain of [flat, land((x) => 5 + x * .12)]) {
    const { tuft, hedge, shrub } = planted(terrain).pools, skins = [hedge, shrub].flatMap((p) => { const f = faces(p.g); return Array.from({ length: p.n }, (_, i) => { const M = matrix(p, i); return f.map((t) => new THREE.Triangle(t.a.clone().applyMatrix4(M), t.b.clone().applyMatrix4(M), t.c.clone().applyMatrix4(M))); }).flat(); }), q = new THREE.Vector3(); let far = 0, long = 0;
    assert.ok(tuft.n > 15 && hedge.n === 5 && shrub.n === 9, `${tuft.n} lots of leaves, ${hedge.n} pieces of hedge, ${shrub.n} shrubs`);
    for (let i = 0; i < tuft.n; i++) for (let l = 0; l < leaves(tuft); l++) { const o = leaf(tuft, i, l); long = Math.max(long, o.long); let best = 1e9; for (const t of skins) best = Math.min(best, t.closestPointToPoint(o.foot, q).distanceTo(o.foot)); far = Math.max(far, best); }
    assert.ok(far < .005, `a leaf begins ${far.toFixed(2)} m away from every hedge and shrub`); assert.ok(long < .2, `a leaf is ${long.toFixed(2)} m long`);
  }
});
test('and it bulges with that plant: the same place, the same size, the same rule', () => {
  const { tuft, hedge, shrub } = planted().pools, of = new Map(); for (const p of [hedge, shrub]) for (let i = 0; i < p.n; i++) of.set(key(p, i), p.tone.array[i * 4 + 3] % 1);
  const M = new THREE.Matrix4(), half = new THREE.Matrix4().makeRotationY(Math.PI); for (let i = 0; i < tuft.n; i++) { M.copy(matrix(tuft, i)).multiply(half); const kind = of.get(key(tuft, i)) ?? of.get(M.elements.map((v) => (v + 0).toFixed(3).replace('-0.000', '0.000')).join()); assert.equal(kind, tuft.tone.array[i * 4 + 3] % 1); }
  const text = (p) => { const s = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader }; p.m.material.onBeforeCompile(s); return s.vertexShader; }, rule = (p) => text(p).match(/vec3 swell_\([^]*?\n  \}/)[0]; assert.equal(rule(tuft), rule(hedge)); assert.equal(rule(tuft), rule(shrub));
});
test('a lot of leaves costs no more than before: 136 triangles', () => { const { tuft } = planted().pools; assert.ok(tuft.g.index.count / 3 <= 136); });
test('where the graphics card really puts them, each leaf grows out of its own plant: its foot lies at most 2 cm from the bent surface, and its tip comes no further out than a leaf is long', () => {
  const worst = {};
  for (const terrain of [flat, land((x) => 5 + x * .12)]) {
    const { tuft, hedge, shrub } = planted(terrain).pools, place = corners(tuft, { uFar: 20, uTime: 1.7, uRain: 1 }), of = new Map(), q = new THREE.Vector3(), half = new THREE.Matrix4().makeRotationY(Math.PI), name = (m) => m.elements.map((v) => (Math.round(v * 1e3) + 0) / 1e3).join();
    for (const p of [hedge, shrub]) { const at = corners(p); for (let i = 0; i < p.n; i++) of.set(name(matrix(p, i)), { p, i, at }); }
    for (let i = 0; i < tuft.n; i++) {
      const M = matrix(tuft, i), own = of.get(name(M)) || of.get(name(M.clone().multiply(half))); assert.ok(own, 'every lot of leaves has a plant'); const { p, i: k } = own, [x, y] = [0, 1].map((c) => new THREE.Vector3().setFromMatrixColumn(M, c).length());
      const kind = p === hedge ? (y > 2 ? 'high hedge' : 'hedge') : p.tone.array[k * 4 + 3] % 1 > .7 ? 'thicket' : x > 2 ? 'wide shrub' : 'round shrub', w = worst[kind] ||= { foot: 0, tip: 0 };
      const skin = own.skin ||= Array.from({ length: p.g.index.count / 3 }, (_, f) => new THREE.Triangle(...[0, 1, 2].map((c) => own.at(k, p.g.index.getX(f * 3 + c))))), off = (o) => skin.reduce((d, t) => Math.min(d, t.closestPointToPoint(o, q).distanceTo(o)), 1e9);
      const n = tuft.g.attributes.uv.count, foot = new THREE.Vector3(), tip = new THREE.Vector3(), a = tuft.g.attributes.uv;
      for (let v = 0; v < n; v += 2) { if (a.getX(v) !== 0) continue; let e = v; while (a.getX(e) !== 1) e += 2; foot.copy(place(i, v)).add(place(i, v + 1)).multiplyScalar(.5); tip.copy(place(i, e)).add(place(i, e + 1)).multiplyScalar(.5); w.foot = Math.max(w.foot, off(foot)); w.tip = Math.max(w.tip, off(tip)); }
    }
  }
  const cm = Object.entries(worst).map(([k, w]) => `${k}: foot ${(w.foot * 100).toFixed(1)} cm, tip ${(w.tip * 100).toFixed(1)} cm`).join('; '); if (process.env.SAY) console.log(cm);
  assert.deepEqual(Object.keys(worst).sort(), ['hedge', 'high hedge', 'round shrub', 'thicket', 'wide shrub']); for (const w of Object.values(worst)) { assert.ok(w.foot < .02, cm); assert.ok(w.tip < .2, cm); }
});
