// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What stands round the drill hall on Beatty Street: two ship's guns from the time of Queen Victoria on low iron carriages, one at each corner,
// the slabs of the tanks, plaques on the towers, cabinets, a notice board, a bush, a pole on the roof.
// Measured: the gun, its carriage and all places in photos. Estimated: that the gun at the park is of the same kind, the backs of the cabinets, small lamps at night.
// Source of the shapes and measurements: docs/OLD-BUILDINGS.md names the scan and every photo.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { rnd } from '../../../src/world/front.js';
import { ROOF } from './drill-hall-front.js';
import { ram, sherman, vehicle } from './drill-hall-tanks.js';
import { NO, black, dunsmuir, make, park, pt, round, street } from './drill-hall-parts.js';

const slab = { c: '#a9a69d', r: .92 }, jet = { c: '#1c1d1f', r: .32 }, grey = { c: '#b9bbb4', r: .7, finish: FINISH.concrete }, rust = { c: '#75543f', r: .9, finish: FINISH.concrete }, wood = { c: '#4b4038', r: .9 }, box = { c: '#7c8080', r: .6, m: .2 }, kiosk = { c: '#2f6a52', r: .6 }, white = { c: '#dcdbd5', r: .7 };
const TANKS = [[18.1, 18.9, 1, sherman], [-17.15, 19.2, -1, ram]], GUNS = [[25.95, 0], [-25.3, .06]];
const ground = (s, u, v) => s.height(pt(u, v));

function gun(F, s, u, z) {      // it looks away from the wall, its breech close to the stones
  const V = vehicle(s, u, 0, z, 1), q = (x, y, h) => [y, x, h], G = Object.create(V), v0 = 18.35, at = (a, y, h) => [y, v0 + a, h], up = .15, B = (t) => at(t, 0, 1.22 + t * up);      // a: metres towards the street from the pins the barrel lies on
  G.turn(B(-1.36), B(1.62), [[0, 0], [.004, .12], [.03, .235], [.07, .29], [.09, .3], [.2, .3], [.33, .28], [.335, .29], [.35, .29], [.355, .275], [.56, .245], [.62, .235], [.88, .165], [.882, .178], [.895, .178], [.9, .165], [.95, .19], [.985, .2], [1, .185], [1, .085], [.93, .08], [.93, 0]], jet, 26);
  G.loft([-.045, .045].map((d) => Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2, p = B(-1.46); return [d, p[1] + Math.cos(a) * .13, p[2] + Math.sin(a) * .11]; })), jet, { caps: true }); G.turn(B(-1.38), B(-1.32), [[0, .09], [1, .14]], jet, 12); const p = B(-1.46); G.turn([-.05, p[1], p[2]], [.05, p[1], p[2]], [[0, 0], [0, .055], [1, .055], [1, 0]], slab, 10); G.turn([-.42, v0, 1.22], [.42, v0, 1.22], [[0, 0], [0, .115], [1, .115], [1, 0]], jet, 16);
  for (const e of [-1, 1]) {
    const y = [e * .315, e * .345].sort((a, b) => a - b), side = (list, st) => G.loft(y.map((d) => list.map(([a, h]) => [d, v0 + a, h])), st, { flat: true, caps: true });
    side([[.22, 1.25], [.17, 1.05], [.14, .46], [.02, .46], [.03, .98], [-.05, 1.05], [-.16, 1.25], [-.1, 1.12], [0, 1.08], [.12, 1.12]], grey); side([[-.02, 1.08], [-.32, .46], [-.46, .46], [-.18, 1.12]], grey); side([[-.16, 1.26], [-1.06, .52], [-1.06, .42], [-.92, .46], [-.3, 1.0], [-.14, 1.08]], grey); side([[-.02, .52], [-1.02, .52], [-1.02, .42], [-.02, .42]], rust);
    side([...Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1 + i / 8); return [Math.cos(a) * .185, 1.23 + Math.sin(a) * .185]; }), ...Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (2 - i / 8); return [Math.cos(a) * .118, 1.23 + Math.sin(a) * .118]; })], grey);
    for (const [a, h] of [[.16, 1.2], [.09, .9], [-.14, 1.18], [-.12, 1.05], [0, 1.0], [-.39, .56], [-.45, .95], [-.6, .82], [-.78, .67], [-.94, .54], [-.55, .47]]) G.turn([e * .345, v0 + a, h], [e * .372, v0 + a, h], [[0, .025], [.7, .025], [1, .012], [1, 0]], rnd(a * 40, h * 30) < .4 ? rust : grey, 6);
    for (const a of [.12, -1.2]) { const o = (d) => e * (.4 + d), n = 7; G.turn([o(0), v0 + a, .31], [o(.17), v0 + a, .31], [[0, .235], [0, .3], [.05, .31], [.95, .31], [1, .3], [1, .24], [0, .235]], jet, 24); for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, P = (l, m, d) => [o(d), v0 + a + Math.cos(t) * l - Math.sin(t) * m, .31 + Math.sin(t) * l + Math.cos(t) * m]; G.loft([.06, .11].map((d) => [P(.07, -.055, d), P(.07, .055, d), P(.25, .085, d), P(.25, -.085, d)]), jet, { flat: true, caps: true }); } G.turn([o(0), v0 + a, .31], [o(.24), v0 + a, .31], [[0, 0], [0, .1], [.7, .09], [.72, .06], [1, .06], [1, 0]], jet, 12); }
  }
  for (const a of [.12, -1.2]) G.rod([-.5, v0 + a, .31], [.5, v0 + a, .31], .05, jet, 8); for (const a of [-.1, -.95]) G.rod([-.33, v0 + a, .46], [.33, v0 + a, .46], .04, rust, 6); G.loft([-.3, .3].map((d) => [[d, v0 - .8, .74], [d, v0 - 1, .72], [d, v0 - .98, .92], [d, v0 - .84, .94]]), wood, { flat: true, caps: true });
}

function small(F, s) {
  F.fine(() => {
    // plaques between the windows of the towers
    for (const [c, a, st, line] of [[4.975, 1, { c: '#4c2f26', r: .45, m: .3 }, { c: '#a08a6c', r: .5 }], [-4.975, -1, { c: '#33414f', r: .45, m: .3 }, { c: '#9aa4ab', r: .5 }]]) { const f = round(c, 16.58, 2.87), m = a * 1.22; F.block(f, m - .2, 21.05, m + .2, 21.35, .0, .035, st, NO); for (let i = 0; i < 5; i++) F.rect(f, m - .15 + .03 * rnd(i, 8), 21.1 + i * .042, m + .15 - .04 * rnd(i, 9), 21.112 + i * .042, .038, line); }
    // cabinet with a sloping lid in the corner by the tower
    { const f = street(16.65), z = ground(s, 8.3, 17.2), a = -8.95, b = -7.95; F.block(f, a, z, b, z + 1.05, .2, .85, box, { back: false }); F.quad(f(a - .03, z + 1.05, .92), f(b + .03, z + 1.05, .92), f(b + .03, z + 1.32, .12), f(a - .03, z + 1.32, .12), box); for (const [x, e] of [[a, 1], [b, -1]]) { const p = [f(x, z + 1.05, .2), f(x, z + 1.05, .92), f(x, z + 1.32, .12)]; F.tri(...(e > 0 ? p : p.reverse()), box); } F.quad(f(a - .03, z + 1.02, .92), f(b + .03, z + 1.02, .92), f(b + .03, z + 1.05, .92), f(a - .03, z + 1.05, .92), box); for (let i = 0; i < 6; i++) F.rect(f, a + .15, z + .25 + i * .1, b - .15, z + .29 + i * .1, .855, black); }
    // cable box where the wing meets the hall on Dunsmuir Street
    { const f = dunsmuir(27.175), z = ground(s, 28, 11), a = 9.55, b = 10.95; F.block(f, a, z - .05, b, z + .12, .35, 1.4, slab, { back: false }).block(f, a + .05, z + .12, b - .05, z + 1.32, .42, 1.32, kiosk, { back: true }); F.rect(f, (a + b) / 2 - .008, z + .16, (a + b) / 2 + .008, z + 1.28, 1.325, black); for (const x of [a + .2, b - .45]) F.rect(f, x, z + .85, x + .25, z + 1.05, 1.325, { c: '#c9b23a', r: .6 }); }
    // board on the end of the wing: dark, three stripes, pale; and the notice board with a small roof
    { const f = park(-27.175); F.block(f, -16.2, 23.1, -11.65, 24, .03, .08, white, NO); F.rect(f, -16.16, 23.14, -14.3, 23.96, .085, { c: '#1c1f2c', r: .6 }); ['#1f5a41', '#e3e2dc', '#a8262b'].forEach((c, i) => F.shape(f, [[-14.75 + i * .14, 23.14], [-14.61 + i * .14, 23.14], [-14.05 + i * .14, 23.96], [-14.19 + i * .14, 23.96]], .085, .088, { c, r: .6 })); }
    { const u = -27.9, v = 18.6, z = ground(s, u, v), f = street(v), x = -u; for (const d of [-.62, .56]) F.block(f, x + d, z, x + d + .07, z + 2.1, -.035, .035, box, { back: true }); F.block(f, x - .55, z + .85, x + .56, z + 1.85, -.05, .05, box, { back: true }).rect(f, x - .5, z + .9, x + .51, z + 1.8, .052, white); for (let i = 0; i < 4; i++) F.rect(f, x - .42 + .48 * (i % 2), z + 1.0 + .4 * (i >> 1), x - .05 + .48 * (i % 2), z + 1.32 + .4 * (i >> 1), .055, [{ c: '#6d8794', r: .7 }, { c: '#8e8f86', r: .7 }, { c: '#5e7a62', r: .7 }, { c: '#a08c6c', r: .7 }][i]); for (const e of [-1, 1]) { const q = [f(x - .75, z + 2.1, e * .3), f(x + .76, z + 2.1, e * .3), f(x + .76, z + 2.3, 0), f(x - .75, z + 2.3, 0)]; F.quad(...(e > 0 ? q : q.reverse()), box); } }
    s.rod(pt(-26.6, 9.5, ROOF), pt(-26.6, 9.5, 31.7), .04, white, 8);
  });
}
function plates(F, s) { for (const [u, v, dir] of TANKS) { const z = ground(s, u, v), a = dir > 0 ? 3.15 : 3.3; F.prism([pt(u - a, v - 1.75), pt(u + a, v - 1.75), pt(u + a, v + 1.75), pt(u - a, v + 1.75)], z - .3, z + .15, slab); } for (const [u] of GUNS) { const z = ground(s, u, 18); F.prism([pt(u - .95, 16.9), pt(u + .95, 16.9), pt(u + .95, 18.95), pt(u - .95, 18.95)], z - .3, z + .06, slab); } }

export function base(s) {
  for (const [u, v] of TANKS) s.solid([[-3, -1.45], [3, -1.45], [3, 1.45], [-3, 1.45]].map(([a, b]) => pt(u + a, v + b)), ground(s, u, v) + 2.1); for (const [u] of GUNS) s.solid([[-.55, 16.9], [.55, 16.9], [.55, 19.7], [-.55, 19.7]].map(([a, b]) => pt(u + a, b)), ground(s, u, 18) + 1.4);
  s.solid([[7.95, 16.65], [8.95, 16.65], [8.95, 17.5], [7.95, 17.5]].map((p) => pt(...p)), ground(s, 8.3, 17.2) + 1.2); s.solid([[27.5, 9.55], [28.6, 9.55], [28.6, 10.95], [27.5, 10.95]].map((p) => pt(...p)), ground(s, 28, 11) + 1.3);
  s.tree(...pt(-14.9, 21.35), 5.2, 1.1, 14 << 8 | 16, ground(s, -14.9, 21.35));      // the young street tree in front of the Ram
  s.shrub(...pt(-28.9, 14.4), ground(s, -28.9, 14.4), 1.35, 1.9);
}
const tank = ([u, v, , draw]) => ({ at: [...pt(u, v), 20.4], r: 3.6, far(s) { const F = make([0, 0, 0], 1, (F) => { const z = ground(s, u, v) + .15, B = (a0, b0, a1, b1, z0, z1, st) => F.prism([pt(u + a0, v + b0), pt(u + a1, v + b0), pt(u + a1, v + b1), pt(u + a0, v + b1)], z + z0, z + z1, st, st, true), d = draw === sherman ? 1 : -1, st = { c: d > 0 ? '#5b6c4d' : '#3c553f', r: .6 }; B(-2.7, -1.4, 2.7, 1.4, .1, 1.1, { c: '#2b2c28', r: .8 }); B(-2.75, -1.3, 2.3, 1.3, 1.1, 1.8, st); B(d > 0 ? -1.4 : -.7, -.85, d > 0 ? 1.1 : 1.1, .85, 1.8, 2.65, st); B(d > 0 ? 1.1 : -2.3, -.08, d > 0 ? 4.3 : -.7, .08, 2.3, 2.46, st); }); F.far(s); }, near(s) { const P = make([0, 0, 0], 1, (F) => { if (F.part !== 'fine') draw(F, s, u, v, ground(s, u, v) + .15); }); P.near(s); }, fine() {} });
export const parts = [make([...pt(0, 17.5, 21)], 29, (F, s) => { plates(F, s); if (!F.far) small(F, s); }), ...TANKS.map(tank), ...GUNS.map(([u]) => ({ at: [...pt(u, 18.3), 20], r: 1.7, far(s) { const z = ground(s, u, 18); s.rod(pt(u, 17, z + 1.1), pt(u, 19.95, z + 1.5), .24, jet, 6); }, near(s) { gun(null, s, u, ground(s, u, 18) + .06); }, fine() {} }))];
