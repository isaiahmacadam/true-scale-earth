// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Where a path is held by a sloping face of fitted stones, nothing stands open between the paving and the stones, close by and from further off, and no wall or cap rises above the paving.
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import '../src/city/terrain.js'; import { parse } from '../src/city/format.js'; import * as SEAMS from '../src/city/seams.js'; import { lay } from '../src/city/tile.worker.js';

const line = Array.from({ length: 13 }, (_, i) => [100 + i, 50 + Math.sin(i / 4)]), top = (x) => 4.07 + (x - 100) * .02;      // the water in the north
test('the shoulder leaves the paving at its own height and ends below the stones, however deep these lie', () => {
  for (const [what, gap] of [['stones that meet the paving', 0], ['stones half a metre lower', .5], ['stones far below', 1.2]]) {
    const out = SEAMS.shoulder(line, top, (x, y) => 4.07 - gap - 1.1 * Math.max(0, y - 51)); assert.equal(out.length, 12 * 3);
    for (const [c, n] of out) { for (const [x, , z] of c) assert.ok(z <= top(x) + 1e-9, `${what}: ${z} above the paving`); assert.ok(n[2] > 0, `${what}: a piece faces down`); }
    for (let i = 0; i < 12; i++) { const [inner, slope, foot] = out.slice(i * 3, i * 3 + 3).map((o) => o[0]); for (const [x, , z] of inner) assert.ok(Math.abs(z - top(x)) < .03, `${what}: not at the height of the paving`); assert.ok(slope[2][1] - slope[1][1] < (gap > 1 ? 1.3 : .8), 'not narrow'); for (const [x, y, z] of foot.slice(2)) assert.ok(z < 4.07 - gap - 1.1 * Math.max(0, y - 51) - .5, `${what}: it ends in the air at ${x}`); }
  }
});

test('change the diagonal where one rock corner drops almost straight down', () => {
  // West of Stanley Park, after the four corners shift. The low corner is 37 mm from the high edge.
  const p = new Float32Array([19.838, 1.304, -71.331, 20.913, 1.432, -71.201, 20.744, 1.257, -72.208, 20.293, .610, -71.823]);
  assert.ok(SEAMS.rockDrop(p, 0, 1, 2, 3, .35) && SEAMS.rockDrop(p, 2, 3, 0, 1, .35));
  assert.ok(!SEAMS.rockDrop(p, 1, 2, 3, 0, .35), 'the other diagonal spreads the fall');
  assert.ok(!SEAMS.rockDrop(p, 0, 1, 2, 3, .7), 'the waterline stays put');
  const folded = p.slice(); folded[3] = 20; folded[5] = -72;
  assert.ok(!SEAMS.rockDrop(folded, 0, 1, 2, 3, .35), 'the other diagonal would turn a face over');
  p[10] = 1.2; assert.ok(!SEAMS.rockDrop(p, 0, 1, 2, 3, .35), 'a shallow dip');
  p[10] = .61; p[9] = 19.9; assert.ok(!SEAMS.rockDrop(p, 0, 1, 2, 3, .35), 'an ordinary slope');
});

const data = new URL('../public/data/vancouver/', import.meta.url), read = (n) => { const b = gunzipSync(readFileSync(new URL(n, data))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
test('a real edge of paving with such a face below it is closed, near and far', { skip: !existsSync(new URL('city.json', data)) }, async (t) => {
  const man = JSON.parse(readFileSync(new URL('city.json', data))), send = globalThis.postMessage; t.mock.method(globalThis, 'fetch', async (u) => new Response(readFileSync(new URL(u))));
  try { globalThis.postMessage = () => {}; await globalThis.onmessage({ data: { init: { terrain: read('terrain.bin'), extent: man.extent, sea: man.seaLevel } } }); await globalThis.onmessage({ data: { id: '7_9', url: new URL('tiles/7_9.bin', data).href, body: false } }); } finally { globalThis.postMessage = send; }
  // the edge west of the lighthouse at Brockton Point as the map has it, with the measured slope, and stones that begin half a metre below it
  const d = read('tiles/7_9.bin'), lines = []; let o = 0; for (const n of d.shoren) { lines.push(Array.from({ length: n }, (_, i) => [d.shore[(o + i) * 2] / 50, d.shore[(o + i) * 2 + 1] / 50])); o += n; }
  const off = (p) => Math.min(...p.map(([x, y]) => Math.hypot(x + d.meta.x - 250, y + d.meta.y - 1793))), edge = lines.reduce((a, b) => (off(b) < off(a) ? b : a)), at = []; assert.ok(off(edge) < 12); assert.equal(d.shorek[lines.indexOf(edge)], 2, 'the surveyed face has its water on the left');
  for (let i = 1; i < edge.length; i++) { const [a, b] = [edge[i - 1], edge[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = .5; s < l; s += 1) { const p = [a[0] + (b[0] - a[0]) * s / l, a[1] + (b[1] - a[1]) * s / l]; if (Math.hypot(p[0] + d.meta.x - 250, p[1] + d.meta.y - 1793) < 25) at.push([...p, -(b[1] - a[1]) / l, (b[0] - a[0]) / l]); } } assert.ok(at.length > 20, `${at.length} places`);
  const N = 401, h = new Int32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let m = 1e9, z = 0; for (const [x, y, u, v] of at) { const e = Math.hypot(i - x, j - y); if (e < m) { m = e; z = (i - x) * u + (j - y) * v; } } if (m < 12) h[j * N + i] = z > 0 ? Math.round(Math.max(.3, 3.6 - 1.1 * z) * 100 + 100) : 482 + 2048; }
  d.fore = Uint16Array.from(h, (v, k) => v - (k % N ? h[k - 1] : 0) & 65535);
  for (const near of [true, false]) {
    const { ground: g } = lay(d, near, false), idx = near ? g.idx : g.mid, all = []; for (let q = 0; q < idx.length; q += 3) { const c = [0, 1, 2].map((e) => { const k = idx[q + e] * 3; return [g.pos[k], -g.pos[k + 2], g.pos[k + 1]]; }); if (at.some(([x, y]) => Math.hypot(c[0][0] - x, c[0][1] - y) < 14)) all.push(c); }
    const highest = (x, y) => { let z = -9; for (const [a, b, c] of all) { const w = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(w) < 1e-7) continue; const s = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / w, r = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / w; if (s >= -1e-6 && r >= -1e-6 && s + r <= 1 + 1e-6) z = Math.max(z, a[2] + (b[2] - a[2]) * s + (c[2] - a[2]) * r); } return z; };
    for (const [x, y, u, v] of at.slice(2, -2)) {
      const [paving, in1, in2] = [.02, .15, .28].map((r) => highest(x - u * r, y - v * r)), say = `${near ? 'near' : 'far'}, ${(x + d.meta.x).toFixed(1)}, ${(y + d.meta.y).toFixed(1)}`; assert.ok(paving < Math.max(in1, 2 * in1 - in2) + .06, `${say}: something stands on the edge`);
      for (const r of [.03, .1, .2, .3]) { const z = highest(x + u * r, y + v * r); assert.ok(z > paving - 2 * r - .16, `${say}: ${(paving - z).toFixed(2)} m open, ${r} m past the edge`); } for (let r = .4; r < 2; r += .2) assert.ok(highest(x + u * r, y + v * r) > Math.min(paving, 4) - 1.1 * r - 1, `${say}: a hole ${r} m past the edge`);
    }
  }
});
