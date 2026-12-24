// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Seaforth Armoury: the drill hall under its wide metal roof, with buttresses along Burrard Street, and the lower blocks in front of it and behind it.
// Source: two openly licensed photos and the laser scan of 2016, see seaforth-parts.js.
// Estimated: the end wall to the south and everything towards the yard in the east except outline and heights, and the windows between the buttresses behind the trees.
// 3D made with: Claude Opus 5.6
import { FOOT, R, cap, east, face, facing, ledge, make, metal, dark, north, parapet, pt, seam, south, tar, thick, west, white } from './seaforth-parts.js';

// the roof: two slopes that meet over u = RIDGE; the hall from its south end to the blocks in the north
export const HALL = { w: -17.75, e: 13.5, s: -39.5, n: 24.5, ridge: -2.3, top: 26.21 }, slope = (u) => u < HALL.ridge ? 27.4 + .5168 * u : 25.02 - .5175 * u;
const BAYS = [-8.7, -14.7, -20.9, -26.95, -33.05, -38.7], f = west(HALL.w);
// a buttress that steps back twice, from the side: [out of the wall, height]
const STEPS = [[0, FOOT], [1.1, FOOT], [1.1, 15.15], [.72, 15.5], [.72, 16.6], [0, 17.2]];
function buttress(F, g, x) { const a = x - .6, b = x + .6; for (let i = 1; i < STEPS.length - 1; i++) { const [p, q] = [STEPS[i], STEPS[i + 1]]; F.quad(g(a, p[1], p[0]), g(b, p[1], p[0]), g(b, q[1], q[0]), g(a, q[1], q[0]), p[0] === q[0] ? white : ledge); } cap(F, g, a, STEPS, white, false); cap(F, g, b, STEPS, white, true); }
function side(F, part) {
  // between two buttresses stand two windows with bars
  const [v0, v1] = part ? [HALL.s, -20.9] : [-20.9, 10.85], w = []; for (let i = 0; i < 5; i++) { const m = (BAYS[i] + BAYS[i + 1]) / 2; if (m > v0 && m < v1) for (const k of [-1.3, 1.3]) w.push(facing(m + k - .5, 12.8, m + k + .5, 15.2, { rows: 5 })); }
  face(F, f, -v1, -v0, FOOT, 18.1, w, 130 + part); for (const v of BAYS.slice(0, 5)) if (v > v0 - .1 !== (v > -20.8) || !part) { if (part === (v < -20.8 ? 1 : 0)) buttress(F, f, -v); }
  if (!F.far) F.block(f, -v1, 18.0, -v0, 18.2, 0, .18, dark, { back: false }); if (part) pylon(F, HALL.w - .1, -16.2);
}
function pylon(F, u0, u1) { const p = R(u0, HALL.s - .1, u1, -37.9); F.prism(p, FOOT, 19.7, white); F.cornice(p, F.far ? [[0, 19.6], [.1, 19.75], [-.76, 20.1]] : [[0, 19.55], [.08, 19.6], [.08, 19.74], [-.76, 20.1]], ledge); }
function roof(F) {
  const { w, e, s, n, ridge, top } = HALL, P = (l, st) => F.flat(l.map((p) => pt(...p)), st); P([[w - .15, s, slope(w - .15)], [ridge, s, top], [ridge, n, top], [w - .15, n, slope(w - .15)]], metal); P([[ridge, s, top], [e + .15, s, slope(e + .15)], [e + .15, n, slope(e + .15)], [ridge, n, top]], metal);
  // the raised edge over the south end, the ridge, and two light seams along the slope to the street
  const g = south(s), line = [[w, slope(w) + .38], [ridge, top + .38], [e, slope(e) + .38]]; face(F, g, w, e, FOOT, line, [-14.4, -11.6, -8.0, -5.2, .6, 3.4, 7.4, 10.2].map((x) => [x - .5, 12.8, x + .5, 15.2, { rows: 5 }]), 140); thick(F, g, line, .4, dark, { side: dark }); if (F.far) return; for (const x of [-16, -9.8, -2.1, 5.4, 12.6]) F.block(g, x - .45, FOOT, x + .45, 17, 0, .3, white, { back: false }); pylon(F, 12, HALL.e + .1);
  F.block(west(ridge), -n, top - .06, -s - .4, top + .08, -.2, .2, dark, { back: true }); for (const u of [-5.85, -12.2]) F.block(west(u), -n, slope(u) - .1, -s - .4, slope(u) + .07, -.07, .07, seam, { back: true });
}
// The block with the small windows between the round tower and the entrance
function low(F) {
  const g = west(-22), x = (v) => -v, bars = { cols: 2, rows: 4, bars: true }, up = { cols: 2, rows: 4 }, V = [[18.0, 18.65], [13.95, 14.65], [11.92, 12.58]]; face(F, g, x(23), x(10.85), FOOT, 20.1, V.flatMap(([a, b]) => [facing(a, 17.15, b, 18.65, up), facing(a, 13.75, b, 15.3, up), facing(a, 10.85, b, 12.5, bars)]), 150); parapet(F, g, x(22.6), x(10.85), 20.1, 19.5, [18.5, 16.45, 14.33, 12.2].map(x), { deep: .6 });
  const s = south(10.85); face(F, s, -22, -14.1, FOOT, 20.1, [], 151); parapet(F, s, -22, -14.1, 20.1, 19.5, [], { ends: false }); F.flat(R(-22, 10.85, -14.5, 24.5).map((p) => [...p, 19.5]), tar); F.flat(R(-23, 24.5, -15.5, 28.8).map((p) => [...p, 20.33]), tar); F.rect(south(24.5), -22.6, 19.4, -15.5, 20.33, 0, white);
}
// the higher blocks between the hall and the tall one in the north, seen from the bridge and from the air
function middle(F) {
  const p = R(-15.5, 24.5, 12, 30); F.prism(p, 18, 23.85, white, tar); F.prism(R(3.3, 26, 11, 29.5), 23.8, 27, white, tar); F.prism(R(-14, 26, -12, 29.5), 23.8, 25.2, white, tar); F.rect(south(28.69), -23, 20.3, -15.5, 22.2, 0, white); if (!F.far) F.cornice(p, [[0, 23.7], [.05, 23.72], [.05, 23.9], [-.2, 23.9], [-.2, 23.8]], ledge);
  F.prism(R(12, 26, 13.4, 28.8), FOOT, 20.3, white, tar);
}
// low rooms along the yard
function yard(F) {
  const u = 21, g = east(u), w = []; for (let v = -30; v < 25; v += 5.5) w.push([v - .9, 11.3, v + .9, 13.0, { cols: 4, rows: 3 }]); face(F, g, -33, 26, FOOT, 14.5, w, 160); face(F, south(-33), 13.5, u, FOOT, 14.5, [[16.4, 11.3, 18.2, 13.0, { cols: 4, rows: 3 }]], 161); face(F, north(26), -u, -13.3, FOOT, 14.5, [], 162); F.flat(R(13.5, -33, u, 26).map((p) => [...p, 14.1]), tar); parapet(F, g, -33, 26, 14.5, 14.1); parapet(F, south(-33), 13.5, u, 14.5, 14.1, [], { ends: false }); parapet(F, north(26), -u, -13.3, 14.5, 14.1, [], { ends: false });
  face(F, east(HALL.e), HALL.s, 26, FOOT, 18.03, [-26, -20, -14, -8, -2, 4, 10, 16, 22].map((v) => [v - .7, 15.6, v + .7, 17.2, { cols: 4, rows: 2 }]), 163); if (!F.far) F.block(east(HALL.e), HALL.s, 17.95, HALL.n, 18.12, 0, .18, dark, { back: false });
}
export const blocks = [[R(-17.3, -39, 13, 24.5), FOOT, 18], [R(-9.5, -39, 5, 24.5), 18, 22.4], [R(-22.5, 29.2, 12.8, 37.2), FOOT, 22.4], [R(-22.5, 31.2, 12.8, 35.2), 22.4, 25.4], [R(-10.4, 37, 0, 40.2), FOOT, 23], [R(-21.6, 11.3, -17, 29.4), FOOT, 19.6], [R(-16.8, 36.7, -15.2, 37.8), 22, 29]];
export function base(s) { for (const [p, z] of [[R(-17.75, -39.5, 13.5, 24.5), 18], [R(-23, 28.69, 13.3, 37.65), 22], [R(-13.05, 37.65, 13.5, 40.65), 17], [R(-22, 10.85, -17, 28.8), 19.5], [R(13.5, -33, 21, 26), 14.1], [R(-19.65, 37.65, -14.2, 38.2), 21]]) s.solid(p, z); for (const v of BAYS.slice(0, 5)) s.solid(R(-18.85, v - .6, -17.75, v + .6), 15); }
export const parts = [make([...pt(HALL.w, -31), 14], 11, (F) => side(F, 1)), make([...pt(HALL.w, -5), 14], 16, (F) => side(F, 0)), make([...pt(-22, 17), 15], 8, low), make([...pt(-2, -8), 20], 38, (F) => { roof(F); middle(F); }), make([...pt(17, -4), 14], 34, yard)];
