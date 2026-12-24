// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Seaforth Armoury: the tall block across the north end with its two stepped gables, the bay that hangs on the wall, and the low link to the round tower.
// Source: two openly licensed photos and the laser scan of 2016, see seaforth-parts.js.
// Estimated: the gable towards the yard in the east, which the scan shows with the same bay, has the windows of the one on Burrard Street.
// 3D made with: Claude Opus 5.6
import { FOOT, NO, between, blue, carved, down, drop, east, face, frame, flat, from, joint, knee, lathe, leaf, ledge, make, mould, ogive, pane, parapet, pt, reach, rib, stair, thick, west, white, worn, reveal } from './seaforth-parts.js';

// the middle of the gables, the first step beside the round top, and both ends of the block
export const MID = 33.17, STEP = 27.51, FRONT = -23, REAR = 13.3, LINK = 21.25; const N = 11, HALF = reach(N), T = .45;
const slit = pane(0, 1, 2);
// the bay: its outline on the wall and what carries it
const BAY = [[-2.45, 0], [-1.535, 1.1], [1.535, 1.1], [2.45, 0]], Z = [16.1, 20.75];
function bay(F, f, id) {
  const line = BAY.map(([x, d]) => f(x, 0, d).slice(0, 2)), sides = [0, 1, 2].map((i) => between(line[i], line[i + 1])), o = { cols: 3, rows: 5, deep: .18, lit: .5 };
  const l = sides[0].l / 2; face(F, sides[0], 0, 2 * l, Z[0], Z[1], [[l - .43, 16.93, l + .43, 19.1, o]], id); face(F, sides[1], 0, sides[1].l, Z[0], Z[1], [[.345, 16.93, 1.245, 19.1, o], [1.825, 16.93, 2.725, 19.1, o]], id + 1); face(F, sides[2], 0, 2 * l, Z[0], Z[1], [[l - .43, 16.93, l + .43, 19.1, o]], id + 2);
  const lid = [[0, 20.56], [.05, 20.6], [.1, 20.68], [.1, 20.76], [-.1, 20.82]]; F.cornice(line, F.far ? [lid[0], lid[3], lid[4]] : lid, worn, { closed: false }); F.flat(line.map((p) => [...p, 20.8]), worn);
  // five courses of stone, each a little shorter than the one above it; the lowest is split in two by the slit
  F.cornice(line, [[0, 15.98], [.14, 16.02], [.14, 16.16], [0, 16.22]], ledge, { closed: false });
  for (let k = 0; k < 5; k++) { const s = 1 - k * .15, d = 1.1 * (1 - k * .17), z1 = 16.02 - k * .225, z0 = z1 - .225, w = 1.535 * s, v = w + .915 * (1 - k * .17); if (k === 4) { for (const e of [-1, 1]) F.block(f, e < 0 ? -v : .3, z0, e < 0 ? -.3 : v, z1, 0, d, ledge, { back: false }); break; }
    const p = [[-v, 0], [-w, d], [w, d], [v, 0]].map(([x, y]) => f(x, 0, y).slice(0, 2)); F.cornice(p, F.far ? [[0, z0], [0, z1]] : [[-.05, z0], [0, z0 + .05], [0, z1]], ledge, { closed: false }); F.flat(p.map((q) => [...q, z0]), worn, false); }
}
// the window high in the gable, and over it a pointed field with carved leaves round a shield
function crowned(F, f) {
  const o = ogive(0, .6, 23.22, 23.4, 1.15, 7); if (F.far) return; for (const e of [-1, 1]) F.block(f, e < 0 ? -.72 : .53, 20.9, e < 0 ? -.53 : .72, 23.2, 0, .06, ledge, { back: false }); F.block(f, -.8, 23.05, .8, 23.22, 0, .09, ledge, { back: false });
  mould(F, f, o, [[.1, 0], [.1, .07], [.02, .09], [0, .02], [0, 0]], ledge, { n: 7 }); lathe(F, f(0, 0, .05), [[.02, 24.5], [.09, 24.6], [.1, 24.68], [.02, 24.8]], ledge, { sides: 7 });
  F.fine(() => { F.shape(f, [[-.17, 23.5], [0, 23.32], [.17, 23.5], [.17, 23.78], [-.17, 23.78]], 0, .06, carved); for (const e of [-1, 1]) for (const [x, z, a, l] of [[.12, 23.3, .1, .4], [.2, 23.42, .9, .34], [.2, 23.7, .7, .3], [.12, 23.85, 1.2, .34], [.05, 24.05, 1.9, .3], [.02, 24.2, 1.35, .26]]) leaf(F, f, e * x, z, e > 0 ? a : Math.PI - a, l, .07, .01, .05, carved); lathe(F, f(0, 0, .03), [[.02, 23.95], [.1, 24.03], [.02, 24.13]], carved, { sides: 7 }); });
}
function gable(F, f, id, link) {
  const line = [[-HALF, 0], ...stair(0, STEP, N, N, F.far ? 2 : 5), [HALF, 0]].slice(1, -1), low = STEP - drop(N), holes = [[flat(0, .075, 26.17, 27.3), 0], [flat(0, .2, 14.0, 14.92), 0]], bars = { cols: 4, rows: 3, bars: true }, top = link ? [...line, [HALF, LINK], [7.3, LINK]] : line;
  face(F, f, -HALF, link ? 7.3 : HALF, FOOT, top, [[-.53, 21.05, .53, 23.05, { rows: 4 }], [-.58, 11.05, .57, 12.4, bars], [-2.23, 11.3, -1.73, 12.3, { cols: 2, rows: 3, bars: true }], ...(link ? [[4.87, 16.8, 5.77, 18.6], [4.62, 12.9, 5.72, 15.2, { rows: 5 }]] : [])], id, link ? [...holes, [flat(5.47, .7, FOOT, 11.85), 0]] : holes);
  for (const [w, z0, z1, d] of [[.075, 26.17, 27.3, .3], [.2, 14.0, 14.92, .3]]) { F.rect(f, -w, z0, w, z1, -d, slit); reveal(F, f, [-w, z0, w, z1], -d, white, worn); }
  thick(F, f, line, T); for (const e of [-1, 1]) knee(F, f, e * HALF, low, e, T); bay(F, f, id + 7); crowned(F, f); if (F.far) return;
  // the ledge under the eaves, which steps up and down like small battlements
  const up = 20.32, lo = 20.1; for (const l of [[[-HALF, lo], [-3.93, lo], [-3.93, up], [-3.52, up], [-3.52, lo], [-2.97, lo], [-2.97, up], [-2.4, up]], [[2.4, lo], [2.64, lo], [2.64, up], [2.97, up], [2.97, lo], [3.57, lo], [3.57, up], [4.02, up], [4.02, lo], [HALF, lo]]]) rib(F, f, l, .13, 0, .07, ledge, { chamfer: .02 });
  F.fine(() => {
    // small wings over the slit under the round top, and a fine groove that follows the steps
    for (const e of [-1, 1]) { leaf(F, f, 0, 27.32, e > 0 ? .25 : Math.PI - .25, .34, .07, .01, .05, carved); leaf(F, f, 0, 27.36, e > 0 ? .8 : Math.PI - .8, .2, .05, .01, .05, carved); }
    for (const e of [-1, 1]) for (let i = 2; i < N; i++) { const x = e * (reach(i) - .5), y = STEP - drop(i) - .72, w = e * .358; F.rect(f, Math.min(x, x + w), y - .012, Math.max(x, x + w), y + .012, .006, joint).rect(f, x - .012, y, x + .012, y + .497, .006, joint); }
  });
  down(F, f, [[2.65, 20.0], [2.65, 16.4], [2.5, 16.1], [2.5, FOOT]]); if (link) entry(F, f);
}
// the small door beside the round tower
function entry(F, f) { const [a, b, z, d] = [4.77, 6.17, 11.85, -.3]; reveal(F, f, [a, FOOT, b, z], d, white, worn); F.rect(f, a, FOOT, b, z, d, blue); if (F.far) return; F.block(f, a, FOOT, b, 9.98, d, .3, worn, NO); for (const [p, q] of [[a, a + .07], [5.44, 5.5], [b - .07, b]]) F.block(f, p, 9.98, q, z, d, d + .06, frame, NO); }
// the parapet of the link
function linked(F, f) { parapet(F, f, HALF + .02, 7.3, LINK, 20.33, [5.29, 7.0]); }
const w = from(west(FRONT), -MID), e = from(east(REAR), MID);
export const parts = [make([...pt(FRONT, MID), 18], 10, (F) => { gable(F, w, 1, true); linked(F, w); }), make([...pt(REAR, MID), 18], 10, (F) => gable(F, e, 5, false))];
