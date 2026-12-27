// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The street lights of the far shore: on dry land, outside the detailed city, in the same places on every visit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three';
import { parse } from '../src/city/format.js';
import { cut } from '../src/world/across.js';
import { farScene, lampsFar, together, wild } from '../src/world/far.js';

const N = 400, d = { h: new Uint8Array(N), xy: Float32Array.from({ length: N * 2 }, (_, i) => ((i * 7919) % 12000) - 6000) }, sea = (x, y) => (y > 3000 ? -5 : 20), city = (x, y, m) => Math.abs(x) < 1500 - m && Math.abs(y) < 1500 - m;
test('far lamps stand on land outside the detailed city, 8 m up', () => {
  const { at, n } = lampsFar(d, sea, city, 500); assert.equal(n, 500);
  for (let i = 0; i < n; i++) { const [x, up, z] = at.subarray(i * 3, i * 3 + 3); assert.equal(up, 28); assert.ok(-z <= 3000 && !city(x, -z, 0), `${x}, ${-z}`); }
});
test('far lamps are the same every time, and nothing hangs where there is no land', () => {
  assert.deepEqual(lampsFar(d, sea, city, 200).at, lampsFar(d, sea, city, 200).at); assert.equal(lampsFar(d, () => -1, city, 50).n, 0);
});
test('far buildings read metres from the map and stand on the triangles drawn at each distance', () => {
  const n = 65, step = 500, half = 16000, z = new Int16Array(n * n).fill(4200);    // 120 m
  // A ridge on the diagonal of a 500 m square. Further out, a dip on the diagonal
  // of a 1 km square whose centre sample the mesh leaves out.
  z[32 * n + 25] = z[33 * n + 24] = 3400;
  z[32 * n + 4] = z[34 * n + 6] = 3400;
  // One wall of a 100 m wide house meets ground 4 m below its centre.
  for (let j = 31; j <= 33; j++) z[j * n + 46] = 3800;
  // A town on a plateau at 3500 m, above the signed 16-bit range in decimetres.
  for (let j = 30; j <= 34; j++) z.fill(38000, j * n + 54, j * n + 59);
  for (let k = z.length - 1; k > 0; k--) if (k % n) z[k] -= z[k - 1];
  const { blocks } = farScene({ z, meta: { n, step, half }, xy: Int16Array.of(3000, 0, -3750, 250, -13500, 500, 12000, 0, 7500, 0),
    g: Uint16Array.of(120, 80, 120, 3500, 120), h: new Uint8Array(5).fill(9), size: Uint16Array.of(10, 10, 10, 10, 10, 10, 10, 10, 100, 10), a: new Uint8Array(5) }, { extent: [-1000, -1000, 1000, 1000] });
  const bases = new Map();
  for (const m of blocks.children) {
    const { attributes: { fa, fs }, boundingBox } = m.geometry;
    let low = Infinity, high = -Infinity;
    for (let i = 0; i < fa.count; i++) {
      const x = fa.getX(i), y = fa.getY(i) / 10;
      bases.set(x, y);
      low = Math.min(low, y - 3); high = Math.max(high, y + fs.getY(i));
    }
    assert.equal(boundingBox.min.y, low);
    assert.equal(boundingBox.max.y, high);
  }
  assert.deepEqual(bases, new Map([[3000, 120], [-3750, 119.4], [-13500, 39.4], [12000, 3500], [7500, 118.4]]));
});
function onSlope(x, y, { width = 6, level = 120, corners = [], height = 6, angle = 0 } = {}) {
  const n = 41, z = new Int16Array(n * n).fill((300 + level) * 10);
  for (const [i, j, h] of corners) z[j * n + i] = (300 + h) * 10;
  for (let k = z.length - 1; k > 0; k--) if (k % n) z[k] -= z[k - 1];
  const { blocks } = farScene({ z, meta: { n, step: 200, half: 4000 }, xy: Int16Array.of(x, y), g: Uint16Array.of(level),
    h: Uint8Array.of(height), size: Uint16Array.of(width, 6), a: Uint8Array.of(angle) }, { extent: [-900, -900, 1100, 900], seaLevel: .35 }, () => 60);
  const { geometry, material } = blocks.children[0], { fa, fs } = geometry.attributes;
  return { base: fa.getY(0) / 10, height: fs.getY(0), geometry, material };
}
test('a far house on either side of the diagonal follows the triangle under it', () => {
  const corners = [[33, 21, 40], [34, 20, 90]];      // NW and SE, with both ends of the diagonal at 120
  assert.equal(onSlope(2650, 100, { corners }).base, 99.4);
  assert.equal(onSlope(2700, 50, { corners }).base, 111.9);
});
test('a far house beside the city follows the moved rim and one over low land meets the sea', () => {
  // The first column moved from x=1000 to 1100. At 1140 the slope is 40% of the way from 58.5 to 117.
  assert.equal(onSlope(1140, 80).base, 81.9);
  assert.equal(onSlope(2700, 50, { level: 0 }).base, .4);
});
test('on a step taller than a far house the wall reaches downhill and the roof stays above the centre', () => {
  const { base, height, geometry } = onSlope(2700, 50, { width: 100, corners: [[34, 20, 40], [34, 21, 40]] });
  assert.equal(base + height, 79.4 + 6);
  assert.equal(base - 3, 59.4);
  assert.equal(geometry.boundingBox.min.y, base - 3);
  assert.equal(geometry.boundingBox.max.y, base + height);
  assert.equal(geometry.index.count, 30);
});
test('a house on the city side of a drop rests on city ground even when a corner sticks out', () => {
  // The city ends at 1100, 30 m above the coarse land. Three metres of the house overhang the edge.
  const { base, height } = onSlope(1098, 80, { width: 10, level: 30 });
  assert.equal(base, 60);
  assert.equal(height, 6);
});
test('the extra wall below a far house has neither windows nor lit panes', () => {
  const { geometry, material } = onSlope(2700, 50, { width: 100, corners: [[34, 20, 40], [34, 21, 40]], angle: 255 });
  const { fa, fs } = geometry.attributes, packed = fa.getW(0);
  assert.ok(fs.getY(0) > 6);
  assert.equal((packed >> 8) + 128, 6);
  assert.equal(packed & 255, 255);
  assert.equal(onSlope(2700, 50, { height: 250, angle: 13 }).geometry.attributes.fa.getW(0), (250 - 128) * 256 + 13);
  const shader = { ...THREE.ShaderLib.standard, uniforms: {} };
  material.onBeforeCompile(shader);
  const vertex = shader.vertexShader.replace(/\s/g, ''), fragment = shader.fragmentShader.replace(/\s/g, '');
  assert.ok(vertex.includes('height_=floor(fa.w/256.)+128.,angle_=mod(fa.w,256.)'));
  assert.ok(vertex.includes('vL=q_;vL.y-=fs.y-height_;'));
  assert.match(fragment, /wall_=step\(0\.,vL\.y\);wn\*=wall_;[^]*wn\*\.85\);[^]*emi=wn\*on\*uNight/);
});
test('the far building shader reads only the vertical coordinate in decimetres', () => {
  const shader = { ...THREE.ShaderLib.standard, uniforms: {} };
  onSlope(2700, 50).material.onBeforeCompile(shader);
  assert.match(shader.vertexShader, /fa\.xyz\s*\*\s*vec3\(\s*1\.,\s*\.1,\s*1\.\)/);
});
test('distant paint is unchanged by day and darker on roofs than on walls at night, dry or wet', () => {
  const shader = { ...THREE.ShaderLib.standard, uniforms: {} };
  onSlope(2700, 50).material.onBeforeCompile(shader);
  const vertex = shader.vertexShader.replace(/\s/g, ''), fragment = shader.fragmentShader.replace(/\s/g, '');
  assert.ok(vertex.includes('unlit_=normal.y>.5?mix(.08,.05,uWet):mix(.30,.25,uWet);'));
  assert.ok(vertex.includes('vB=vec4(fs.x,mix(1.,unlit_,uNight),'));
  assert.ok(fragment.includes('mix(w,roof,top)*vB.y,'));
});
test('the far land reaches the edge of the city without sinking, and no part of it lies inside', () => {
  const n = 41, step = 200, half = 4000, row = Int16Array.from({ length: n * n }, (_, k) => k % n ? 0 : 3120), extent = [-1000, -700, 1400, 1300];      // flat land, 12 m up; two edges on a line of the grid, two between
  const { land } = farScene({ z: row, meta: { n, step, half }, h: new Uint8Array(1), xy: new Int16Array([-3000, 0]), size: new Uint16Array([10, 10]), a: new Uint8Array(1), g: new Uint16Array(1) }, { extent });
  const { position: p } = land.geometry.attributes, idx = land.geometry.index, v = (k) => [p.getX(k), -p.getZ(k), p.getY(k)];
  const up = (x, y) => { for (let i = 0; i < idx.count; i += 3) { const [a, b, c] = [0, 1, 2].map((e) => v(idx.getX(i + e))), w = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(w) < 1) continue; const s = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / w, t = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / w; if (s >= 0 && t >= 0 && s + t <= 1) return a[2] + s * (b[2] - a[2]) + t * (c[2] - a[2]); } return null; };
  const [x0, y0, x1, y1] = extent; for (let f = .013; f < 1; f += .037) for (const [x, y, dx, dy] of [[x0, y0 + (y1 - y0) * f, -1, 0], [x1, y0 + (y1 - y0) * f, 1, 0], [x0 + (x1 - x0) * f, y0, 0, -1], [x0 + (x1 - x0) * f, y1, 0, 1]]) {
    for (const d of [1, 60, 150, 260]) { const z = up(x + dx * d, y + dy * d); assert.ok(z !== null && z > 8 && z < 12, `${d} m outside ${x.toFixed()}, ${y.toFixed()}: ${z}`); }
    const z = up(x - dx * 5, y - dy * 5); assert.ok(z === null, `inside at ${x.toFixed()}, ${y.toFixed()}: ${z}`);
  }
});
test('an island without a single mapped building is forest, one with a house on it and the mainland are not', () => {
  const n = 12, z = new Float32Array(n * n).fill(-5), near = new Float32Array(n * n), at = (i, j) => j * n + i; for (let j = 0; j < n; j++) for (const i of [0, 1, 2]) z[at(i, j)] = 20; near[at(1, 4)] = 90;
  for (const [i, j] of [[5, 5], [6, 5], [6, 6], [11, 0], [0, 0]]) z[at(i, j)] = 30; z[at(9, 9)] = z[at(9, 10)] = 12; near[at(9, 10)] = 60;
  assert.deepEqual([...wild(z, near, n)].sort((a, b) => a - b), [at(11, 0), at(5, 5), at(6, 5), at(6, 6)].sort((a, b) => a - b));
});
test('nearly empty squares of the far suburbs share a drawing order with squares close by, and full ones stay as they are', () => {
  const areas = new Map([['0,0', 5000], ['0,1', 20], ['1,1', 30], ['1,0', 900], ['2,2', 700], ['9,9', 5], ['-3,0', 1400], ['-4,0', 99], ['-4,1', 2]].map(([k, n]) => [k, Array.from({ length: n }, (_, i) => [i, i])])), all = together(areas);
  assert.deepEqual(all.flat().sort(), [...areas.keys()].sort(), 'every square once'); assert.ok(all.some((g) => g.join() === '0,0') && all.some((g) => g.join() === '9,9')); assert.ok(all.length <= 6, JSON.stringify(all));
  for (const g of all) { const p = g.map((k) => k.split(',').map(Number)); for (const k of [0, 1]) assert.ok(Math.max(...p.map((q) => q[k])) - Math.min(...p.map((q) => q[k])) <= 2, g.join(' ')); assert.ok(g.length === 1 || g.reduce((n, k) => n + areas.get(k).length, 0) <= 800); }
});
// the real houses. less: without those in the area across the harbour, which is drawn in full once it is there
const at = new URL('../public/data/vancouver/', import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, at))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', at))), area = raw('across.bin').meta.area;
const real = (less) => { const s = farScene(raw('far.bin'), man); if (less) cut(s, area); return s; };
for (const less of [false, true]) test(`${less ? 'with the area across the harbour cut away, ' : ''}squares that share a drawing order hide none of their houses for a moment: whatever a square would show by itself is there, and no view takes more drawing orders than one for each square`, () => {
  const { blocks } = real(less), [x0, y0, x1, y1] = man.extent, mid = new THREE.Vector3((x0 + x1) / 2, 0, -(y0 + y1) / 2), v = new THREE.Vector3(), squares = new Map();
  for (const m of blocks.children) { const { fa, fs } = m.geometry.attributes; for (let i = 0; i < fa.count; i++) {
    const x = fa.getX(i), y = fa.getY(i) / 10, z = fa.getZ(i), k = `${Math.floor(x / 3000)},${Math.floor(-z / 3000)}`, r = Math.hypot(fs.getX(i), fs.getZ(i)) / 2; if (!squares.has(k)) squares.set(k, { box: new THREE.Box3(), all: [] }); const q = squares.get(k);
    // The bounds include the whole downhill wall. The drawing order uses the mapped height alone.
    const rank = m.userData.ranks[i], height = fs.getY(i) - (blocks.userData.extensions.get(rank) || 0);
    q.box.expandByPoint(v.set(x - r, y - 3, z - r)).expandByPoint(v.set(x + r, y + fs.getY(i), z + r));
    q.all.push([rank, new THREE.Vector3(x, y, z), Math.sqrt(height * Math.sqrt(fs.getX(i) * fs.getZ(i))) / Math.hypot(x - mid.x, z - mid.z)]);
  } }
  for (const q of squares.values()) { q.all.sort((a, b) => a[0] - b[0]); q.ball = q.box.getBoundingSphere(new THREE.Sphere()); q.far = Math.max(1500, q.box.getCenter(v).sub(mid).length()); } assert.ok(blocks.children.length < squares.size * .75, 'nearly empty squares go together');
  const look = (x, y, up, way, tall = 1080) => {
    const camera = new THREE.PerspectiveCamera(62, 16 / 9, .1, 1e5), a = way * Math.PI / 180; camera.position.set(x, up, -y); camera.lookAt(x + Math.cos(a), up, -y - Math.sin(a)); camera.updateMatrixWorld();
    const seen = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), dot = 2 / (camera.projectionMatrix.elements[5] * tall), drawn = new Set(), alone = new Set(); let orders = 0, before = 0;
    for (const m of blocks.children) { const g = m.geometry; if (!seen.intersectsSphere(g.boundingSphere)) continue; m.onBeforeRender({ tall }, null, camera, g); if (g.instanceCount) orders++; for (let i = 0; i < g.instanceCount; i++) drawn.add(m.userData.ranks[i]); }
    for (const q of squares.values()) if (seen.intersectsSphere(q.ball)) { before++; const least = 1.5 * dot * Math.max(1, q.box.distanceToPoint(camera.position)) / q.far; let a = 0, z = q.all.length; while (a < z) { const k = (a + z) >> 1; if (q.all[k][2] >= least) a = k + 1; else z = k; } for (const [rank, p] of q.all.slice(0, a)) if (seen.containsPoint(p)) alone.add(rank); }
    assert.ok(orders <= before, `${orders} orders for ${before} squares at ${x}, ${y} to ${way}`); assert.equal([...alone].filter((r) => !drawn.has(r)).length, 0, `houses missing at ${x}, ${y} to ${way}`);
  };
  look(512, 1248, 85, 67.5); for (let x = -2560; x <= -2540; x++) look(x, -3200, 85, 0);      // joined squares once showed all their houses at one step here
  for (const [x, y, up] of [[0, 0, 85], [-1700, 1900, 40], [1500, -2500, 60], [-300, 700, 300], [2500, 500, 5]]) for (let way = 0; way < 360; way += 30) for (const tall of [1080, 780]) look(x, y, up, way, tall);
});
test('distant houses come and go a few at a time: a single step never brings or takes a whole group', () => {
  const { blocks, most } = real(true);
  for (const m of blocks.children) { const { look } = m.userData; if (look) for (let i = 1; i < look.length; i++) assert.ok(look[i] <= look[i - 1], 'each square has its houses in the order they are left out in'); }
  const seen = (x, y, up, way, tall) => {
    const camera = new THREE.PerspectiveCamera(62, 16 / 9, .1, 1e5), a = way * Math.PI / 180, v = new THREE.Vector3(), all = new Set(); camera.position.set(x, up, -y); camera.lookAt(x + Math.cos(a), up, -y - Math.sin(a)); camera.updateMatrixWorld();
    const view = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const m of blocks.children) { const g = m.geometry, { fa } = g.attributes; if (!m.visible || !view.intersectsSphere(g.boundingSphere)) continue; m.onBeforeRender({ tall }, null, camera, g); for (let i = 0; i < g.instanceCount; i++) if (view.containsPoint(v.set(fa.getX(i), fa.getY(i) / 10, fa.getZ(i)))) all.add(m.userData.ranks[i]); }
    return all;
  };
  for (const [n, tall] of [[8000, 730], [1e6, 1080]]) { most(n); for (const [x, y, up, way] of [[-2660, -3200, 85, 0], [1510, -2500, 60, 180]]) {
    let last = null; for (let k = 0; k <= 60; k++) { const now = seen(x + k, y, up, way, tall); if (last) { const come = [...now].filter((r) => !last.has(r)).length, go = [...last].filter((r) => !now.has(r)).length; assert.ok(Math.max(come, go) <= 25, `${come} come and ${go} go at ${x + k}, ${y}`); } last = now; }
    assert.ok(last.size > 100, 'there is something to see');
  } }
});
test('a level draws the same distant houses whether it was chosen before or after some were cut away, and also when somebody comes back to it', () => {
  const how = ({ blocks }) => blocks.children.map((m) => [m.visible, m.userData.most, m.userData.ranks[0]]), a = real(false), b = real(true); a.most(6000); cut(a, area); b.most(6000); const first = how(b); assert.deepEqual(how(a), first);
  for (const m of a.blocks.children) assert.ok(m.userData.ranks.subarray(0, m.userData.most).every((q) => q < 6000), 'only houses of this level'); a.most(8000); a.most(6000); assert.deepEqual(how(a), first);
});
