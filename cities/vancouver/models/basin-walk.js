// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The end of the harbour basin between the convention centre and Canada Place: a level walk above the water with a leaning
// rail, four glass canopies over benches, light posts and raised beds along the street.
// Heights and edge: federal LiDAR 2016. The edge is straight there, the mapped shoreline lies up to eight metres out. Trees: city
// data. Shapes and finishes: seen in video stills from 2025. Guessed: the plants in the beds, the exact spots of the light posts.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';

const brick = { c: '#5f5e60', r: .92, finish: FINISH.pavers }, band = { c: '#454548', r: .92, finish: FINISH.pavers }, pale = { c: '#a8a49b', r: .9, finish: FINISH.concrete }, wall = { c: '#a9a59c', r: .9, finish: FINISH.concrete };
const tube = { c: '#a3a7a8', r: .3, m: .75 }, post = { c: '#2b2f32', r: .5, m: .4 }, bar = { c: '#7d8386', r: .4, m: .6 }, steel = { c: '#6f7f8b', r: .5, m: .3 }, green = { c: '#7fc4b4' }, wood = { c: '#38221f', r: .7 }, shrub = { c: '#35562b', r: 1, finish: FINISH.meadow }, glow = { c: '#fff1d6', r: .4, glow: 1 };
const N = null, mix = (a, b, t) => a + (b - a) * t;     // N: this corner takes the height of the street it joins

export const at = { x: 468, y: 393, radius: 45 };

// Stations from Burrard Street to Canada Place: [street side, water side]
const ROWS = [[[436, 396, N], [443.2, 407.9, 13.9]], [[441, 388.6, N], [450, 405.1, 14.25]], [[450, 384.6, N], [458, 401.9, 14.7]], [[459, 380.8, N], [466.4, 398.5, 15.12]], [[466, 377.9, N], [474.4, 395.2, 15.55]], [[471, 372, N], [482.8, 391.8, 15.98]], [[486, 380.1, 16.4], [497, 386, 16.4]]];
const U = [.9262, -.377], W = [.377, .9262], A = Math.atan2(U[1], U[0]);      // along the edge, and out to the water
const CANOPY = [[447, 400.5], [459, 395.5], [469.2, 391.3], [480.2, 386.8]], BEDS = [[445.8, 394], [456.5, 390], [467.5, 385.6], [478, 381.2]], POSTS = [[453, 398], [464.1, 393.4], [474.7, 389]];

export function build(s) {
  const rows = ROWS.map(([a, b]) => { const z = s.height(a), at = (t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(z, b[2], t)]; return [0, .06, .30, .34, .62, .66, .965, 1].map(at); }), rim = ROWS.map(([, b]) => b), go = (p, u, w, z = 0) => [p[0] + U[0] * u + W[0] * w, p[1] + U[1] * u + W[1] * w, p[2] + z], on = ([x, y]) => [x, y, s.land.at(x, y)];
  // open water beyond the edge, as far as the quay wall of the convention centre: nothing of the mapped shore is left in front of it
  s.clear([[441, 407], [443.2, 407.9], [497, 386], [506, 400], [476, 426], [476, 470], [466, 473], [455, 456.3], [444.3, 439.5], [440.3, 430.5], [438.5, 425], [438.5, 419], [440, 412.5]], -2);
  s.ground([[436, 396, N], [446, 402, 14.05], [441, 407, 13.74], ROWS[0][1], ROWS[1][1], ROWS[1][0]], brick); s.run(rows.slice(1), [pale, brick, band, brick, band, brick, pale]); s.ledges(wall);
  // the same rail as along the convention centre, from its last post to the deck of Canada Place
  s.seaRail([[441, 407, 13.74], ...rim], { top: tube, post, bar }, { bars: 7 });

  for (const c of CANOPY) {
    // a concrete block carries the bench and the post; a bent beam holds cross beams and sloping green glass
    const p = on(c), q = (u, w, z) => go(p, u, w, z), size = [[-2.1, -1], [2.1, -1], [2.1, .75], [-2.1, .75]].map(([u, w]) => q(u, w)); s.prism(size, p[2] - .3, p[2] + .46, pale, { solid: true });
    const bow = (u) => 2.62 + .3 * Math.cos(u / 4 * 1.2), box = (u, w, z, l, d, h, st) => s.box(...q(u, w, z), l, d, h, st, A);
    box(-1.75, -.35, .46, .42, .42, 2.3, steel); s.solid([q(-2, -.6), q(-1.5, -.6), q(-1.5, -.1), q(-2, -.1)], p[2] + 3); box(-1.75, -.35, 2.76, .3, .3, .35, green);
    for (let i = 0; i < 6; i++) { const a = -4 + i * 8 / 6, b = a + 8 / 6, d = [.14, -.14], z = [bow(a), bow(b)]; for (const w of d) s.panel(q(a, w - .35, z[0] - .34), q(b, w - .35, z[1] - .34), q(b, w - .35, z[1]), q(a, w - .35, z[0]), steel); for (const k of [0, -.34]) s.panel(q(a, -.21, z[0] + k), q(b, -.21, z[1] + k), q(b, -.49, z[1] + k), q(a, -.49, z[0] + k), steel); }
    for (const u of [-4, 4]) s.panel(q(u, -.21, bow(u) - .34), q(u, -.49, bow(u) - .34), q(u, -.49, bow(u)), q(u, -.21, bow(u)), steel);
    for (let i = 0; i < 7; i++) { const u = -3.75 + i * 1.25, z = bow(u); s.rod(q(u, -1.45, z - .17), q(u, 1.05, z + .2), .055, steel, 4); }
    for (let i = 0; i < 6; i++) { const a = -4 + i * 8 / 6 + .02, b = a + 8 / 6 - .04; s.panel(q(a, -1.5, bow(a) - .1), q(b, -1.5, bow(b) - .1), q(b, 1.1, bow(b) + .28), q(a, 1.1, bow(a) + .28), green, s.glass); }
    box(.35, .3, .46, 3.2, .62, .05, wood); s.panel(q(-1.25, -.02, .5), q(1.95, -.02, .5), q(1.95, -.2, 1.16), q(-1.25, -.2, 1.16), wood); s.panel(q(-1.25, -.27, .46), q(1.95, -.27, .46), q(1.95, -.27, 1.16), q(-1.25, -.27, 1.16), wood); s.panel(q(-1.25, -.2, 1.16), q(1.95, -.2, 1.16), q(1.95, -.27, 1.16), q(-1.25, -.27, 1.16), wood);
    s.solid([q(-1.25, -.25), q(1.95, -.25)], p[2] + 1.16, false); s.lamp(...q(0, .3, 2.6), 2.6, { reach: 8, power: .5, glow: false });
  }
  for (const c of POSTS) lightPost(s, on(c), A);
  for (const c of BEDS) {
    // raised beds with a hedge below the trees
    const p = on(c), o = [[-3.3, -1.1], [3.3, -1.1], [3.3, 1.1], [-3.3, 1.1]].map(([u, w]) => go(p, u, w)), top = Math.max(...o.map(([x, y]) => s.land.at(x, y) ?? p[2])) + .45; s.prism(o, top - 1.1, top, pale, { solid: true }); s.box(p[0], p[1], top, 6, 1.6, .38, shrub, A);
  }
}

// the slim light of this waterfront: two flat posts on a concrete block with the light between them
export function lightPost(s, [x, y, z], a, { block = pale, metal = steel, shine = glow } = {}) {
  const c = Math.cos(a), n = Math.sin(a); s.box(x, y, z - .2, .55, .5, .45, block, a); s.box(x, y, z + .25, .3, .26, 1.5, metal, a); for (const o of [-.12, .12]) s.box(x + c * o, y + n * o, z + 1.75, .06, .2, 3.1, metal, a); s.box(x, y, z + 4.85, .32, .24, .14, metal, a); s.box(x, y, z + 2, .1, .08, 2.8, shine, a);
  s.solid([[x - .3, y - .3], [x + .3, y - .3], [x + .3, y + .3], [x - .3, y + .3]], z + 4.9); s.lamp(x, y, z + 3.6, 3.6, { reach: 15 });
}
