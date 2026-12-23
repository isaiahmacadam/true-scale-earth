// 400 West Georgia (2022): four-storey glass cubes piled round a core, each level shifted against the one below, with mirrored
// undersides. Sources: lot and height (91.7 m) from OpenStreetMap; an architecture magazine (2023) for six cubes to a level,
// two arrangements that repeat, one metal face on each cube and the mirrored soffits. It is newer than the laser scan.
// Estimated: how far each cube is shifted, and the lobby. 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, near, rnd } from '../../../src/world/front.js';

const glass = [{ c: '#565c59', r: .06, m: .6, glow: .55 }, { c: '#50656f', r: .04, m: .7 }, { c: '#5d727c', r: .04, m: .7 }, { c: '#475a64', r: .05, m: .7 }], line = { c: '#c3c9cb', r: .35, m: .6 }, metal = { c: '#b4babc', r: .4, m: .5, finish: FINISH.ribs }, mirror = { c: '#c7d0d3', r: .03, m: 1, glow: .02 }, deck = { c: '#a9a59c', r: .9, finish: FINISH.slabs }, leaf = { c: '#566b34', r: 1, finish: FINISH.meadow }, core = [{ c: '#4d4a42', r: .1, m: .4, glow: 1.1 }, { c: '#2b363b', r: .08, m: .5 }, { c: '#323f45', r: .08, m: .5 }], pillar = { c: '#d6d6d2', r: .5 }, dark = { c: '#33393c', r: .5, m: .4 }, wood = { c: '#a5703f', r: .6, glow: .25, finish: FINISH.slats };

const C = [371.2, -454.6], K = Math.SQRT1_2, plan = (u, v) => [C[0] + (u + v) * K, C[1] + (v - u) * K], A = 15, LOW = 35.2, H = 14.1;    // u runs south-east to Homer Street, v north-east to Georgia Street
// the shift of each of the six cubes [u, v], in the two arrangements that take turns
const SHIFT = [[[-1.6, .8], [1.4, -1.8], [-.4, 1.6], [2.0, .6], [-1.8, -1.2], [.8, 1.9]], [[1.5, -1.4], [-1.9, 1.2], [1.8, -.6], [-.9, -1.9], [1.2, 1.7], [-1.7, -.7]]];

export const at = { x: C[0], y: C[1], radius: 32 };

export function build(s) {
  const F = new Front(s), lines = [], ground = s.terrain.ground(...C), box = (u, v, a, b = a) => [plan(u - a, v - b), plan(u + a, v - b), plan(u + a, v + b), plan(u - a, v + b)];
  // folded glass: every pane is bent along its middle, now one way and now the other, so that each catches another piece of sky
  const face = (f, z0, id, solid) => {
    if (solid) { F.rect(f, 0, z0, f.l, z0 + H - .5, 0, metal); return; } const n = 5, w = f.l / n, h = (H - .5) / 4;
    for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) { const e = .34 * ((i + k) & 1 ? 1 : -.6), z = z0 + k * h, m = w * (.3 + .4 * rnd(id, i, k)), g = (j) => { const r = rnd(id, i, k, j); return glass[r < .3 ? 0 : 1 + Math.floor((r - .3) / .7 * 2.99)]; }, a = f(i * w, z), b = f(i * w + w, z), c = f(i * w + w, z + h), d = f(i * w, z + h), p = f(i * w + m, z, e), q = f(i * w + m, z + h, e); F.quad(a, p, q, d, g(0)).quad(p, b, c, q, g(1)).tri(a, b, p, line).tri(d, q, c, line); }
    lines.push([f, z0, h, n]);
  };
  for (let t = 0; t < 6; t++) for (let i = 0; i < 6; i++) {
    const [du, dv] = SHIFT[t & 1][(i + (t >> 1)) % 6], u = (i & 1 ? 1 : -1) * 8.1 + du, v = ((i >> 1) - 1) * 14.7 + dv, z = LOW + t * H, a = A / 2, p = box(u, v, a), odd = (t * 5 + i * 3) % 4;
    p.forEach((q, k) => face(frame(q, p[(k + 1) % 4]), z, t * 100 + i * 10 + k, k === odd)); F.flat(p.map((q) => [...q, z]), mirror, false).flat(p.map((q) => [...q, z + H - .5]), t === 5 ? deck : deck);
    p.forEach((q, k) => F.block(frame(q, p[(k + 1) % 4]), 0, z + H - .5, A, z + H - .3, -.3, .05, line)); const e = box(u + Math.sign(u) * a * .55, v, a * .36, a * .9); F.prism(e, z + H - .5, z + H - .1, dark, leaf);
  }
  // what shows in the gaps, and the crown
  const inner = box(0, 0, 12.4, 19.4); inner.forEach((a, i) => { const f = frame(a, inner[(i + 1) % 4]); F.glazing(f, 0, f.l, LOW, LOW + 6 * H, { bay: 3.1, floor: H / 4, list: core, lit: .45, id: 50 + i, line: dark, w: .08 }); }); F.prism(box(0, 0, 6, 9), LOW + 6 * H - .5, 120.4, metal, deck);
  // lobby: tall glass set well back, six round columns, a wood-lined core, everything mirrored overhead
  const hall = box(-1, -2, 9.5, 15.5); hall.forEach((a, i) => { const f = frame(a, hall[(i + 1) % 4]); F.glazing(f, 0, f.l, ground - 1, LOW, { bay: 2.4, floor: 9, list: [{ c: '#7c6a4c', r: .12, m: .2, glow: .5 }, { c: '#3c484a', r: .06, m: .4 }], lit: .7, id: 60 + i, line: dark, w: .09 }); }); s.solid(hall, LOW); F.prism(box(-1, -2, 5, 9), ground - 1, LOW, wood);
  for (const u of [-11.6, 11.6]) for (const v of [-16, 0, 16]) { const [x, y] = plan(u, v); s.kit.cyl(.75, .75, LOW - ground + 1, 16, pillar, x, (LOW + ground - 1) / 2, -y); s.solid([[x - .7, y - .7], [x + .7, y - .7], [x + .7, y + .7], [x - .7, y + .7]], LOW); }
  s.roofs.push(LOW + 6 * H - .5, 1, 4, ...box(0, 0, 15, 22).flat(), 0); F.done();
  near(s, C, 260, (d) => { const E = new Front(d); for (const [f, z, h, n] of lines) { for (let k = 1; k < 4; k++) E.bar(f, 0, z + k * h - .05, f.l, z + k * h + .05, -.05, .03, line); for (let i = 0; i <= n; i++) E.bar(f, i * f.l / n - .04, z, i * f.l / n + .04, z + h * 4, -.05, .05, line); } E.done(); });
}
