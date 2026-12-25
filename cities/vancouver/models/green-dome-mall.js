// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The old mall on East Broadway at Kingsway (1974): a corner pavilion of brick arches under a green ribbed dome hung with lamps, a long low
// front with a green tile roof and dark murals, parking on the roof, and a taller block with the big shop to the east.
// Measured in the provincial laser scan of 2018: the parking roof, the tall block, the dome (base, widest ring, lantern, tip), the ramp from 10th Avenue.
// Worked out from an openly licensed photo of 2024 taken at night (link in docs/HOSPITALS-AND-MALLS.md): the pavilion, sign band, tiles, murals, glass arch over
// the entrance, the billboard. Its name and all shop names are our own jokes, the murals are plain shapes of our own.
// Estimated: the fronts on Broadway and on the east side, the tall block's walls.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { frame, rnd } from '../../../src/world/front.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { columns, mass, shops, standing } from './parts/massing.js';

const brick = { c: '#6f4236', r: .92, finish: FINISH.brick }, cream = { c: '#d9d6c6', r: .8 }, tile = { c: '#3f7560', r: .55, finish: FINISH.ribs }, dome = { c: '#4c8069', r: .5, m: .15 }, ridge = { c: '#a9c4ad', r: .5 }, deck = { c: '#7b7a77', r: 1 }, cap = { c: '#a9a69b', r: .9 }, stucco = { c: '#b7b09e', r: .92 }, black = { c: '#24262a', r: .85 }, bulb = { c: '#ffe7b8', r: .3, glow: 1.3 }, red = { c: '#b3262e', r: .5, glow: .3 }, white = { c: '#efece2', r: .5, glow: .25 }, navy = { c: '#23337a', r: .5, glow: .3 }, steel = { c: '#9aa0a2', r: .5, m: .4 }, green = { c: '#2f7a48', r: .6, glow: .2 }, paint = { c: '#c9c8c2', r: .95 }, dark = { c: '#33302c', r: 1 }, glass = [{ c: '#a99a66', r: .1, glow: .4 }, { c: '#4d5c5a', r: .08, m: .15 }, { c: '#5a6965', r: .08, m: .15 }];
const DECK = 42, D = [1652.4, -2438.6], NAME = 'QUEENSGATE MALL';
export const at = { x: 1697, y: -2471, radius: 80 };
export function build(s) { standing(s, [1697, -2471, 42], 80, draw); }

function draw(F, s) {
  const more = { roof: deck, top: cap, rim: .9 }, text = (f, t, u, z, h, d, st) => F.fine(() => letters(F, f, t, u - textWidth(t, h) / 2, z, h, d, st));
  // the green tile roof that leans on a wall
  const eave = (f, u0, u1, z, h = 1.6, out = 1.9) => { F.quad(f(u0, z, out), f(u1, z, out), f(u1, z + h, 0), f(u0, z + h, 0), tile).block(f, u0, z - .28, u1, z, 0, out, cream, { top: false }).tri(f(u0, z, 0), f(u0, z, out), f(u0, z + h, 0), tile).tri(f(u1, z, out), f(u1, z, 0), f(u1, z + h, 0), tile); };
  const front = (f, u0, u1, z0, z1, b, e, land) => {
    const L = f.l; if (!land || u1 - u0 < 6) return F.rect(f, u0, z0, u1, z1, 0, brick); const west = f.a < -1 && f.a > -2.6, north = Math.abs(f.a) > 2.8 && L > 40;
    if (west && L > 25) {      // towards the parking lot: murals on dark wall, the entrance under a glass arch at its south end
      const g = L - 9, z = Math.max(37.6, s.height(f(L / 2, 0, 1.5).slice(0, 2))); F.rect(f, 0, z0, .4, z1, 0, brick).rect(f, .4, z0, g - 5, z1, 0, brick).rect(f, .9, z + .5, g - 5.6, 40.4, .05, black); shops(F, s, frame(f(g - 5, 0).slice(0, 2), f(L, 0).slice(0, 2)), 41, ['', 'SNIFFLES DRUG MART'], { wall: brick, bar: steel, sign: white, ends: .5, high: 3, deep: 3, id: 3 }); F.rect(f, g - 5, 41, L, z1, 0, brick);
      F.fine(() => { for (let i = 0; i < 26; i++) { const u = 1.6 + i * (g - 8) / 26, h = 1 + rnd(i, 3) * 1.4, y = z + .7 + rnd(i, 5) * .7; F.tri(f(u, y, .1), f(u + 1.1 + rnd(i, 7), y + rnd(i, 9) * .6, .1), f(u + rnd(i, 11), y + h, .1), i % 3 ? white : steel); } });
      eave(f, 0, g - 5.6, 41); eave(f, g + 3, L, 41); const n = 8, m = g - 1.3, P = (i, r, d) => f(m + Math.cos(Math.PI * i / n) * r, 41 + Math.sin(Math.PI * i / n) * r * .75, d); for (let i = 0; i < n; i++) F.quad(P(i + 1, 3.6, 0), P(i, 3.6, 0), P(i, 3.6, 3.2), P(i + 1, 3.6, 3.2), glass[1]).tri(f(m, 41, 3.2), P(i, 3.6, 3.2), P(i + 1, 3.6, 3.2), glass[0]).quad(P(i, 3.6, 3.25), P(i, 3.95, 3.25), P(i + 1, 3.95, 3.25), P(i + 1, 3.6, 3.25), cream); F.block(f, m - 3.95, 40.2, m + 3.95, 41, 0, 3.2, green); text(f, NAME, m, 40.4, .45, 3.26, white); return F;
    }
    if (north) { const g = Math.max(...[2, L / 2, L - 2].map((u) => s.height(f(u, 0, 1).slice(0, 2)))), top = Math.min(z1 - .4, g + 4.4); shops(F, s, f, top, ['DOLLAR-ISH', 'KEYS WHILE YOU WAIT', '', 'SHEAR LUCK HAIR', 'FEELING LOTTO', 'NAILED IT', '', 'SOLE SURVIVOR SHOES', 'BUDGIE MART'].slice(0, Math.max(2, Math.round(L / 11))), { wall: brick, bar: steel, sign: white, ends: [3, 1.2], high: 3, deep: 3, id: 40 + e }); F.rect(f, 0, top, L, z1, 0, brick); return F; }
    F.rect(f, u0, z0, u1, z1, 0, brick); for (const m of columns(u0, u1, 6, 1.5)) F.rect(f, m - 1.8, z0 + 1.2, m + 1.8, Math.min(z1 - 1.2, z0 + 3.4), .06, black);
  };
  const tall = (f, u0, u1, z0, z1, b, e, land) => {
    const L = u1 - u0; if (land && Math.abs(f.a) > 2.8 && L > 40) { const top = 42; shops(F, s, f, top, ['', 'BUDGIE MART', 'BUDGIE MART', ''], { wall: brick, bar: steel, sign: white, ends: 1.2, high: 3.4, deep: 3, id: 70 }); F.rect(f, 0, top, f.l, z1, 0, stucco); F.block(f, f.l / 2 - 8, 43.4, f.l / 2 + 8, 46.4, 0, .25, navy, { back: false }); return text(f, 'BUDGIE MART', f.l / 2, 44.2, 1.4, .3, white); }
    F.rect(f, u0, z0, u1, z1, 0, stucco); if (L > 12) { F.block(f, u0, z1 - 1.3, u1, z1 - .9, 0, .1, green, { back: false }); for (const m of columns(u0, u1, 9, 2)) F.rect(f, m - 2.4, z1 - 4, m + 2.4, z1 - 2.4, .05, glass[1]); if (!land && f.a < 0) { F.block(f, L / 2 - 8, 43.6, L / 2 + 8, 46, .02, .25, navy, { back: false }); text(f, 'BUDGIE MART', L / 2, 44.2, 1.2, .3, white); } }
  };
  mass(F, s, [
    { p: [[1656.6, -2435.8], [1656.4, -2444.2], [1647.3, -2443.9], [1646.5, -2475.7], [1631.3, -2487.3], [1628.4, -2483.4], [1621.7, -2487.8], [1628, -2497.3], [1630.6, -2495.7], [1635, -2500], [1637.1, -2500.1], [1637, -2503.7], [1709, -2505.6], [1711.5, -2438]], z: DECK, face: front, ...more },
    { p: [[1711.5, -2438], [1709, -2505.6], [1745.6, -2506.6], [1745.8, -2499.6], [1756.6, -2499.8], [1757.4, -2472.4], [1766.4, -2472.6], [1766.8, -2441.6], [1748.4, -2438.9]], z: 48, face: tall, ...more, rim: .5 },
    { p: [[1757.4, -2472.4], [1756.6, -2499.8], [1757.2, -2487.3], [1766, -2487.5], [1766.4, -2472.6]], z: 41.3, face: front, ...more },
  ]);
  // The pavilion: brick arches on all sides, a white sign band, the dome of ribbed copper green with lamps on every rib
  const [x, y] = D, R = 4.2, zg = 37.5, q = [[x - R, y - R], [x + R, y - R], [x + R, y + R], [x - R, y + R]];
  q.forEach((a, i) => { const f = frame(a, q[(i + 1) % 4]), w = f.l / 3; for (let k = 0; k < 3; k++) F.arch(f, .0 + k * w, zg - .8, (k + 1) * w, 41, [k * w + .45, zg - .1, (k + 1) * w - .45, 39.2], .5, { wall: brick, side: brick, pane: k === 1 ? glass[0] : glass[1] }); for (const u of [.28, f.l - .28]) F.block(f, u - .28, zg - .5, u + .28, 41, 0, .16, cream, { back: false }); F.block(f, -.2, 41, f.l + .2, 41.25, 0, .3, cream).rect(f, -.1, 41.25, f.l + .1, 43.1, .1, cream).block(f, -.3, 43.1, f.l + .3, 43.4, 0, .42, cream); F.block(f, .7, 41.45, f.l - .7, 42.9, .1, .22, i % 2 ? red : navy, { back: false }); text(f, i % 2 ? 'SNIFFLES' : 'QUEENSGATE', f.l / 2, 41.85, i % 2 ? .75 : .62, .26, white); });
  F.flat(q.map((p) => [...p, 43.38]), cap); if (F.part !== 'fine') s.solid(q, 43.4);
  const N = F.far ? 8 : 16, ring = (r, z, i) => [x + Math.cos(i / N * Math.PI * 2) * r, y + Math.sin(i / N * Math.PI * 2) * r, z], spin = (l, st) => { for (let k = 0; k < l.length - 1; k++) for (let i = 0; i < N; i++) F.quad(ring(l[k][0], l[k][1], i), ring(l[k][0], l[k][1], i + 1), ring(l[k + 1][0], l[k + 1][1], i + 1), ring(l[k + 1][0], l[k + 1][1], i), st); };
  const PROFILE = [[3.55, 44.3], [3.5, 45], [3.25, 45.9], [2.75, 46.8], [2, 47.5], [1.25, 47.95]]; spin([[3, 43.38], [3, 44.2]], glass[1]); spin([[3.05, 44.1], [3.75, 44.1], [3.75, 44.32], [3.5, 44.32]], cream); spin(PROFILE, dome); spin([[1.3, 47.95], [1.3, 48.1], [.85, 48.1], [.85, 48.8]], cream); spin([[1.25, 48.75], [1.25, 48.9], [1, 49.4], [.5, 49.85], [.06, 50.05]], dome); if (F.part === 'main') s.rod([x, y, 50], [x, y, 53.7], .05, steel, 6);
  const lamps = []; for (let i = 0; i < N; i++) { for (let k = 0; k < PROFILE.length - 1; k++) { const [a, b] = [PROFILE[k], PROFILE[k + 1]]; F.fine(() => { const e = .012; F.quad(ring(a[0] + .06, a[1] + .02, i - e * N / 2), ring(a[0] + .06, a[1] + .02, i + e * N / 2), ring(b[0] + .06, b[1] + .04, i + e * N / 2), ring(b[0] + .06, b[1] + .04, i - e * N / 2), ridge); }); if (i % 2 === 0) lamps.push(ring(b[0] + .14, b[1] + .06, i)); } lamps.push(ring(3.85, 44.2, i)); if (i % 2) lamps.push(ring(1.3, 48.85, i)); }
  if (F.part === 'main') s.sparks(lamps, { c: '#ffdf9a', size: .5, power: .6 }); F.fine(() => { for (const p of lamps) s.kit.ball(.07, bulb, p[0], p[2], -p[1], 5); });
  // the billboard beside the lot, two green and red bands and our own words
  const g = frame([1636.2, -2482.6], [1629.4, -2477.4]), z = s.terrain.level(1633, -2480); for (const u of [1.6, g.l - 1.6]) if (F.part === 'main') s.rod([...g(u, 0, -.2).slice(0, 2), z - .3], [...g(u, 0, -.2).slice(0, 2), 45], .16, steel, 8); F.block(g, 0, 43.4, g.l, 47.4, -.35, 0, steel); for (const f of [g, frame(g(g.l, 0, -.35).slice(0, 2), g(0, 0, -.35).slice(0, 2))]) { F.rect(f, .1, 43.5, f.l - .1, 44.7, .05, red).rect(f, .1, 44.7, f.l - .1, 46.2, .05, green).rect(f, .1, 46.2, f.l - .1, 47.3, .05, red); text(f, 'SLEEP IN', f.l / 2, 45, 1, .1, white); text(f, 'IT IS SUNDAY SOMEWHERE', f.l / 2, 43.9, .36, .1, white); }
  // stalls on the roof
  F.fine(() => { for (const y of [-2446, -2462, -2478, -2494]) for (let u = 1662; u < 1704; u += 2.7) F.flat([[u, y - 5], [u + .1, y - 5], [u + .1, y + 5], [u, y + 5]].map((p) => [...p, DECK + .05]), paint); });
}
