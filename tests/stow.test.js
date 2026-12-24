// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import * as THREE from 'three'; import { test } from 'node:test'; import assert from 'node:assert/strict';
import { Site } from '../src/world/site.js'; import { together, later } from '../src/world/later.js'; import { speck, stow } from '../src/world/small.js';

const wall = (site, x, n) => { for (let i = 0; i < n; i++) site.panel([x, i, 0], [x + 5, i, 0], [x + 5, i, 3], [x, i, 3], { c: '#884433' }); };
const house = (n = 3) => { const s = new Site({ ground: () => 0 }); wall(s, 0, n); return s.finish().children[0].geometry; };
// does what three.js does with a shape it draws: the card gets every part of it, and `onUpload` is called
const card = () => { const r = { target: 'screen', drawn: [], shadowMap: { autoUpdate: true }, getRenderTarget: () => r.target, setRenderTarget: (t) => { r.target = t; }, render: ({ geometry: g, frustumCulled }) => { r.drawn.push([g.drawRange.count, r.target, r.shadowMap.autoUpdate, frustumCulled]); for (const a of [...Object.values(g.attributes), g.index]) a.onUploadCallback(); } }; return r; };

test('buildings nobody has looked at yet give their second copy back, and nothing else changes', () => {
  const g = house(), corners = g.attributes.position.count, r = card(), range = { ...g.drawRange }; assert.ok(g.index.array.length); while (stow(r));
  assert.equal(g.index.array.length, 0); for (const a of Object.values(g.attributes)) assert.equal(a.array.length, 0); assert.equal(g.attributes.position.count, corners); assert.deepEqual({ ...g.drawRange }, range); assert.ok(g.boundingSphere.radius > 1, 'still known, for it can no longer be measured');
  assert.equal(r.target, 'screen'); assert.equal(r.shadowMap.autoUpdate, true); assert.deepEqual([...new Set(r.drawn.map(([n, t, shade, cull]) => [n, t === 'screen', shade, cull].join()))], ['0,false,false,false'], 'not one corner is drawn, and nothing on the screen');
  const n = r.drawn.length; assert.equal(stow(r), 0); assert.equal(r.drawn.length, n, 'only once');
});
test('one frame hands over a little, not everything at once, and what is gone is left alone', () => {
  const r = card(), all = [house(), house(), house()]; assert.equal(stow(r, 1), 2); assert.equal(all.filter((g) => !g.index.array.length).length, 1); all[1].dispose(); assert.equal(stow(r, 1e9), 0); assert.ok(all[1].index.array.length && !all[2].index.array.length);
});
test('streets joined into one keep counting their corners in 2 bytes where that is asked for', () => {
  const street = (x) => { const s = new Site({ ground: () => 0 }), part = { at: [x, 0, 2], r: 5, far: (q) => wall(q, x, 10), near: (q) => wall(q, x, 2), fine: (q) => wall(q, x, 1) }; later(s, [part]); return s.finish(); }, four = () => [0, 100, 200, 300].map(street), near = (all) => all.filter((m) => m.name !== 'afar');
  assert.equal(near(together(four())).length, 1); const two = near(together(four(), 80)); assert.equal(two.length, 2); for (const m of two) assert.equal(m.geometry.index.array.BYTES_PER_ELEMENT, 2);
});
// Seen on 2026-12-24: beside the steam clock a beam as long as the street. The joined shape lost corners that fell on the same step, and every street kept counting with the old numbers.
test('streets joined into one keep every surface where it was, also where corners fall together', () => {
  const street = (x) => { const s = new Site({ ground: () => 0 }), part = { at: [x, 0, 2], r: 5, far: (q) => { for (let i = 0; i < 40; i++) q.panel([x + i * .004, 0, 0], [x + 5, i, 0], [x + 5, i, 3], [x, i, 3], { c: '#884433' }); }, near: (q) => wall(q, x, 2), fine: (q) => wall(q, x, 1) }; later(s, [part]); return s.finish(); };
  const places = (m) => { m.updateMatrixWorld(); const { index, attributes: { position: p } } = m.geometry, v = new THREE.Vector3(), out = []; for (const i of index.array.subarray(0, m.geometry.userData.far?.start ?? index.count)) out.push(...v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld)); return out; };
  const models = [0, 700, 1400].map(street), old = models.flatMap((m) => m.children.map((o) => o.userData.simple).filter(Boolean)).flatMap(({ mesh }) => places(mesh)), now = places(together(models).find((m) => m.name !== 'afar'));
  assert.equal(now.length, old.length); assert.ok(old.length > 300); for (let i = 0; i < old.length; i++) assert.ok(Math.abs(now[i] - old[i]) < .05, `number ${i}: ${old[i]} became ${now[i]}`);
});
test('what is smaller than a pixel or so is not drawn, and is there again closer by', () => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)), camera = new THREE.PerspectiveCamera(60, 1), r = { domElement: { height: 800 } }, drawn = (z) => { camera.position.z = z; camera.updateMatrixWorld(); m.onBeforeRender(r, null, camera, m.geometry); const { count } = m.geometry.drawRange; m.onAfterRender(); return count > 0; };
  speck(m); assert.ok(drawn(20) && drawn(500) && !drawn(3000) && drawn(500)); m.geometry.setDrawRange(0, 12); assert.ok(!drawn(3000)); assert.equal(m.geometry.drawRange.count, 12, 'and its own range stays');
});
