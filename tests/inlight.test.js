// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The light inside buildings (src/world/inlight.js), in a plain hall of two storeys: day comes in where there is an opening and fades from
// there, undersides are darker than floors, a coloured wall colours what is beside it, and lamps light their own storey.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Kit } from '../src/world/kit.js';
import { Inlight } from '../src/world/inlight.js';

const LAMPS = 42, grey = { c: '#999', r: .9 }, white = { c: '#ddd', r: .9 }, red = { c: '#c02010', r: .9 }, lamps = { c: '#ddd', r: .9, finish: LAMPS };
// 24 by 12 m, floors at 0 and 4 m, a roof at 7.6 m. The upper floor ends at u = 12, over the rest is the open sky
async function hall({ roof = false, wall = white, below = white } = {}) {
  const k = new Kit(), slab = (u0, u1, z, st, th = .02) => k.box(u1 - u0, th, 12, st, (u0 + u1) / 2, z, -6); slab(0, 24, -.01, grey); slab(0, 12, 3.99, grey); slab(0, 12, 3.6, below); slab(0, 12, 7.6, white); if (roof) slab(12, 24, 7.6, white);
  for (const [w, d, u, v, st] of [[.1, 12, 0, 6, white], [.1, 12, 24, 6, wall], [24, .1, 12, 0, white], [24, .1, 12, 12, white]]) k.box(w, 7.7, d, st, u, 3.85, -v);
  const l = new Inlight({ levels: [0, 4, 8], slab: .4, own: (x, y) => [x, y], box: [0, 0, 24, 12], lamps: LAMPS }); for (const g of k.parts) l.read(g); await l.solve();
  const at = (u, v, z) => { const [a, m, h] = l.count[z < 3.9 ? 0 : 1], low = z < 3.9 ? 0 : 4, r = a + Math.round((z - low - .3) / (h - .6) * (m - 1)), p = (r * l.D + Math.round(v / l.step)) * l.W + Math.round(u / l.step), q = p + l.W * l.D * l.H; return { day: [...l.data.slice(p * 4, p * 4 + 3)], lamp: l.data[p * 4 + 3], way: [...l.data.slice(q * 4, q * 4 + 3)] }; }; return { l, at };
}

test('day falls in through the open roof and fades under the floor above', async () => {
  const { at } = await hall(), [open, edge, deep] = [18, 9, 3].map((u) => at(u, 6, .3).day[1]); assert.ok(open > edge * 1.8 && edge > deep * 1.6 && deep > 0, `${open} ${edge} ${deep}`); assert.ok(open < 1); assert.ok(at(18, 6, .3).way[2] > .3, 'it comes from above'); assert.ok(at(9, 6, 1.5).way[0] > .1, 'and from the side of the opening');
});
test('a closed hall has no daylight', async () => { const { l } = await hall({ roof: true }); let most = 0; for (let i = 0; i < l.W * l.D * l.H; i++) most = Math.max(most, l.data[i * 4 + 1]); assert.ok(most < .02, `${most}`); });
test('a red wall colours the floor beside it, not the far end', async () => { const { at } = await hall({ wall: red }), n = at(22.5, 6, .3).day, f = at(13.5, 6, .3).day; assert.ok(n[0] / n[2] > 1.12 && n[0] / n[2] > f[0] / f[2] * 1.05, `${n} ${f}`); });
test('lamps in a ceiling light their own storey', async () => { const { at } = await hall({ below: lamps }), a = at(6, 6, .3).lamp, b = at(6, 6, 5).lamp; assert.ok(a > .2 && b < a * .3, `${a} ${b}`); });
