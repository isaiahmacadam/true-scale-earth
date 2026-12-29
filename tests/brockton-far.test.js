// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Brockton Point from across the water: thin walls, narrow strips of lawn and a tower four metres wide. Wherever a simpler shape stands in for it, the outline stays and nothing shows through.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { Site } from '../src/world/site.js'; import { upTo } from '../src/world/small.js'; import { build } from '../cities/vancouver/models/brockton-point.js';

const s = new Site({ ground: () => 3.9, level: () => 3.9, surface: () => 3.9 }); build(s); s.afar = true; const model = s.finish(), parts = []; model.updateMatrixWorld(true);
model.traverse((o) => { if (!o.geometry?.userData.far) return; const g = o.geometry, p = g.attributes.position, v = new THREE.Vector3(); parts.push({ g, at: Array.from({ length: p.count }, (_, i) => { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); return [v.x, -v.z, v.y]; }) }); });
const shapes = []; for (const { g, at } of parts) for (let f = g.userData.far; f; f = f.next) shapes.push({ f, at, index: g.index.array, full: upTo(g.userData.steps, f.off) });
const TOWER = [294.9, 1811.25], W = 180, H = 140, tower = (l) => l.every(([x, y]) => Math.hypot(x - TOWER[0], y - TOWER[1]) < 3.6);
// the dots that triangles cover for somebody far away in the direction `az`, `el` above the sea, when a dot is `dot` metres
const dots = ({ at, index }, from, n, dot, az, el, keep = () => true) => {
  const w = Math.ceil(W / dot), h = Math.ceil(H / dot), out = new Uint8Array(w * h), [c, d, e, f] = [Math.cos(az), Math.sin(az), Math.cos(el), Math.sin(el)];
  for (let i = from; i < from + n; i += 3) {
    const t = [at[index[i]], at[index[i + 1]], at[index[i + 2]]]; if (!keep(t)) continue; const [a, b, q] = t.map(([x, y, z]) => [((y - 1772) * c - (x - 278) * d) / dot + w / 2, ((z - 8) * e - ((x - 278) * c + (y - 1772) * d) * f) / dot + h / 2]), area = (b[0] - a[0]) * (q[1] - a[1]) - (q[0] - a[0]) * (b[1] - a[1]); if (Math.abs(area) < 1e-9) continue;
    for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1], q[1]))); y < Math.min(h, Math.max(a[1], b[1], q[1])); y++) for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0], q[0]))); x < Math.min(w, Math.max(a[0], b[0], q[0])); x++) { const X = x + .5, Y = y + .5, j = ((b[0] - X) * (q[1] - Y) - (q[0] - X) * (b[1] - Y)) / area, k = ((q[0] - X) * (a[1] - Y) - (a[0] - X) * (q[1] - Y)) / area; if (j >= 0 && k >= 0 && j + k <= 1) out[y * w + x] = 1; }
  } return { out, w, h };
};
const round = ({ out, w, h }, x, y) => { let n = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (y + b >= 0 && y + b < h && x + a >= 0 && x + a < w) n += out[(y + b) * w + x + a]; return n; };

test('from far away nothing shows through the lawn, the walls and the floors, and the outline stays', () => {
  assert.ok(shapes.length); for (const q of shapes) for (const el of [.05, .35, 1]) {
    let all = 0, holes = 0, beside = 0; for (let k = 0; k < 8; k++) { const full = dots(q, 0, q.full, q.f.off, k * Math.PI / 4, el), far = dots(q, q.f.start, q.f.count, q.f.off, k * Math.PI / 4, el); for (let y = 0; y < full.h; y++) for (let x = 0; x < full.w; x++) { const o = y * full.w + x; if (far.out[o] && !round(full, x, y)) beside++; if (!full.out[o]) continue; all++; if (!far.out[o] && round(full, x, y) === 9) holes++; } }
    const where = `at ${q.f.off} m a dot, from ${Math.round(el * 57)} degrees up`; assert.ok(all > 1000); assert.ok(holes < all * .01, `${holes} holes in ${all} dots ${where}`); assert.ok(beside < all * .002, `${beside} dots beside the outline ${where}`);
  }
});
test('the tower stands on its foot and has no gap, up to the lantern', () => {
  for (const q of shapes) for (let k = 0; k < 8; k++) { const [full, far] = [[0, q.full], [q.f.start, q.f.count]].map(([a, n]) => dots(q, a, n, q.f.off, k * Math.PI / 4, .05, tower)), row = ({ out, w }, y) => out.subarray(y * w, y * w + w).reduce((n, v) => n + v, 0); let rows = 0;
    for (let y = 0; y < full.h; y++) { const z = (y + .5 - full.h / 2) * q.f.off + 8, n = row(full, y); if (z < 4.5 || z > 15.3 || !n) continue; rows++; assert.ok(row(far, y) >= n * .5, `${row(far, y)} of ${n} dots at ${z.toFixed(1)} m, ${q.f.off} m a dot, side ${k}`); } assert.ok(rows > 4); }
});
