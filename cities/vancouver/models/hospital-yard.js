// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Between St. Paul's Hospital and the sidewalk of Burrard Street: the driveway of the ambulances, beds with low walls and clipped shrubs, the steps with the
// hospital's name beside them, an iron fence; and from the middle of November to early January the wall of lit stars of the Lights of Hope.
// Worked out from openly licensed photos of 2008 to 2015: where walls, steps, fence, sign and hedges stand, and the look of the lights.
// Estimated: heights of beds and walls, every single shrub, the lawn behind the steps, place and size of the wall of stars and the order of the stars on it (it is new every year), the day it is taken down.
// Source of the shapes and measurements: docs/OLD-BUILDINGS.md names the scan and every photo.
// 3D made with: Claude Opus 5.6
import { Front, rnd } from '../../../src/world/front.js';
import { FINISH, Site } from '../../../src/world/site.js';
import { letters, neon, textWidth } from '../../../src/world/oldfront.js';
import { tubes } from '../../../src/world/neon.js';
import { shrubBody } from '../../../src/world/vines.js';
import { pt, south, NO, granite, iron, grey, cream } from './hospital-brick.js';
import { STAR } from './hospital-wings.js';
const asphalt = { c: '#4d4c4a', r: .95 }, line = { c: '#c9a63c', r: .8 }, lawn = { c: '#4d5a32', r: 1, finish: FINISH.meadow }, soil = { c: '#4a3f33', r: 1 }, cast = { c: '#8d877b', r: .92, finish: FINISH.concrete }, black = { c: '#1b1d1f', r: .45 }, steel = { c: '#a9adaf', r: .4, m: .5 }, leaf = ['#38492a', '#44542f', '#2f4027', '#516035'].map((c) => ({ c, r: 1 }));

// A thin surface laid over the ground: rows [v, from u, to u]
function drape(F, rows, st, up = .05, n = 8) {
  const h = (u, v) => { const p = pt(u, v); return [p[0], p[1], F.s.height(p) + up]; }, all = []; rows.slice(1).forEach(([v1, a1, b1], i) => { const [v0, a0, b0] = rows[i], k = Math.max(1, Math.ceil(Math.abs(v1 - v0) / 2.5)); for (let j = i ? 1 : 0; j <= k; j++) { const t = j / k; all.push([v0 + (v1 - v0) * t, a0 + (a1 - a0) * t, b0 + (b1 - b0) * t]); } });
  for (let i = 0; i < all.length - 1; i++) for (let j = 0; j < n; j++) { const q = ([v, a, b], k) => h(a + (b - a) * k / n, v); F.quad(q(all[i], j), q(all[i], j + 1), q(all[i + 1], j + 1), q(all[i + 1], j), st); }
}
// Beds: [from u, from v, to u, to v, top of the wall, height of the earth]
const BEDS = [[-15.6, -51.6, -3, -47.2, 37, 37.2], [-3, -51.6, 9.6, -47.2, 37.35, 37.6], [-33.4, -52, -22.6, -47.4, 36.5, 36.7], [-47.4, -52.2, -36.6, -47.2, 36.1, 36.3], [26.6, -50.6, 33, -46.4, 37.55, 37.7], [35.2, -50.6, 41, -46.4, 37.65, 37.8]];
const BUSH = BEDS.flatMap(([u0, v0, u1, v1, , z], b) => { const out = []; for (let u = u0 + .9, i = 0; u < u1 - .5; u += 1.15, i++) for (const [k, v] of [v0 + 1, (v0 + v1) / 2 + .3, v1 - .7].entries()) { const q = rnd(b, i, k), r = .55 + q * .4; if (b === 0 && k === 0 && u < -8.6) continue; out.push([u + (q - .5) * .5, v + (rnd(k, i, b) - .5) * .5, z - .1, r, i % 9 === 4 && k === 0 ? [.24, .05, .15, 1] : undefined, i + k]); } return out; });

function yard(F, s) {
  const f = south(-51.6); drape(F, [[-24.75, 5.35, 26.85], [-34, 6.6, 26.6], [-45, 10, 26.4], [-52.4, 11.2, 26.2]], asphalt); if (F.far) { for (const [a, b, c, d, w, z] of BEDS) F.prism([pt(a, b), pt(c, b), pt(c, d), pt(a, d)], 34.6, w, cast, soil); return; }
  drape(F, [[-15, -33, -12.4], [-26, -33, -12.4], [-26.2, -33, -11.4], [-47, -33, -11.4]], lawn, .05, 6); drape(F, [[-15.4, -21.4, -18.6], [-51, -21.4, -18.6]], cast, .1, 2);
  // words and lines painted on the driveway
  const down = (x, y) => { const p = pt(x, -44.6 + y); return [p[0], p[1], s.height(p) + .1]; }; F.fine(() => letters(F, down, 'AMBULANCE ONLY', 18.4 - textWidth('AMBULANCE ONLY', 1.1) / 2, 0, 1.1, 0, line)); for (const u of [10.8, 15.2, 19.5, 23.6]) drape(F, [[-26.4, u - .06, u + .06], [-32.6, u - .06, u + .06]], line, .1, 1);
  for (const [a, b, c, d, w, z] of BEDS) { const q = [pt(a, b), pt(c, b), pt(c, d), pt(a, d)]; F.prism(q, 34.6, w, cast, soil); F.cornice(q, [[0, w - .14], [.06, w - .14], [.06, w + .03], [-.26, w + .03]], cast); F.flat([pt(a + .24, b + .24, z), pt(c - .24, b + .24, z), pt(c - .24, d - .24, z), pt(a + .24, d - .24, z)], soil); F.quad(pt(a + .26, b + .26, w), pt(c - .26, b + .26, w), pt(c - .26, b + .26, z), pt(a + .26, b + .26, z), soil); }
  // steps up from the sidewalk between two walls, with rails of steel; beside them the name
  const z0 = 36.05, z1 = 37; for (let i = 0; i < 6; i++) F.block(south(-51.9 + i * .34), -21.4, z0 - .8, -18.6, z0 + (i + 1) * (z1 - z0) / 6, -.36, 0, grey, { ends: false, back: false }); F.flat([pt(-21.4, -50.2, z1), pt(-18.6, -50.2, z1), pt(-18.6, -47.6, z1), pt(-21.4, -47.6, z1)], cast);
  for (const u of [-22.2, -18.6]) { F.block(f, u, 34.8, u + .5, 37.15, -4.2, .35, cast, { back: true }); F.fine(() => s.railing([[...pt(u + .25, -51.8), 37.15], [...pt(u + .25, -48), 37.15]], .85, steel, 1.9)); }
  F.block(f, -17.9, 34.8, -15.7, 37, -.5, 0, cast, { back: true }); F.fine(() => letters(F, f, '1081', -17.3, 36.5, .32, .05, { c: '#c8a95a', r: .5 })); const n = south(-50.2); F.block(n, -15.2, 36.9, -9, 38.1, -.2, 0, black, { back: true }); F.fine(() => { const t = "ST PAUL'S HOSPITAL", h = .42; letters(F, n, t, -12.1 - textWidth(t, h) / 2, 37.32, h, .05, cream); });
  // iron fence before the north wing, gate posts at the driveway
  F.fine(() => { for (const [a, b] of [[26.8, 33], [35.2, 40.8]]) s.railing([[...pt(a, -50.5), 37.62], [...pt(b, -50.5), 37.7]], .95, iron, 1.6); }); for (const u of [10.4, 27.1]) { const p = pt(u, -52.6), g = s.height(p); F.block(south(-52.6), u - .2, g - .2, u + .2, g + 1.3, -.4, 0, { c: '#b8402c', r: .6 }, { back: true }).block(south(-52.55), u - .16, g + .75, u + .16, g + 1.15, 0, .1, { c: '#2c4f8f', r: .5 }, NO); }
  for (const [u, v, z, r, , i] of BUSH) { const [x, y] = pt(u, v); s.kit.add(shrubBody(.62).scale(r * .82, r * .82, r * .82), leaf[i % 4], x, z + r * .4, -y, 0, i, 0); }
}

// The Lights of Hope: a scaffold behind the steps, hung with strings of lamps and stars in every colour, its name over it, strings of blue down the
// south gable, and lamps on the burst of rods over it
const ON = 316, OFF = 7, W0 = -31.6, W1 = -13.2, Z0 = 37.1, HIGH = 8.4, TONE = ['#ffb13a', '#ff3b3f', '#2fd67c', '#4a9dff', '#b068ff', '#fff0cc', '#ff6fc0', '#ffd23f'];
export const lightsOn = (day) => day >= ON || day <= OFF;
export function hope(s) {
  const f = south(-44.2), m = (W0 + W1) / 2, top = (x) => Z0 + HIGH - 1.5 * ((x - m) / (W1 - m)) ** 2, runs = [], dots = TONE.map(() => []), add = (p, c, r = .02, glow = .2, power = .8, closed = false) => runs.push({ p, c, r, glow, power, closed });
  const star = (x, z, r, c, d = .3) => { const p = Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5, q = i % 2 ? r * .42 : r; return f(x + Math.sin(a) * q, z + Math.cos(a) * q, d); }); add(p, c, .02 + r * .008, .16 + r * .05, .8, true); }, set = [[m, Z0 + 5.3, 2]]; star(...set[0], TONE[0], .4); star(...set[0].slice(0, 2), 1.1, TONE[1], .4);
  for (let i = 0; i < 900 && set.length < 74; i++) { const r = [.92, .62, .62, .46, .46, .46][i % 6], x = W0 + .9 + rnd(i, 3) * (W1 - W0 - 1.8), z = Z0 + .5 + rnd(i, 7) * (HIGH - 1); if (z + r > top(x) - .35 || set.some(([a, b, q]) => Math.hypot(a - x, b - z) < (q + r) * .86)) continue; set.push([x, z, r]); star(x, z, r, TONE[Math.floor(rnd(i, 5) * TONE.length)]); }
  for (let x = W0 + .25, i = 0; x < W1; x += .42, i++) { if (i % 3 === 0) add([f(x, Z0, .1), f(x, top(x), .1)], '#ff6a1c', .012, .09, .5); else for (let z = Z0 + rnd(i) * .3; z < top(x); z += .34) dots[0].push(f(x, z, .12)); }
  add(Array.from({ length: 21 }, (_, i) => { const x = W0 + (W1 - W0) * i / 20; return f(x, top(x), .15); }), '#8b5cff', .03, .25, .9);
  { const t = 'LIGHTS OF HOPE', h = 1.15, k = textWidth(t, h); neon({ rod: (a, b) => add([a, b], '#ff8a2a', .04, .3, 1) }, (x, z) => f(x, z, .2), t, m - k / 2, Z0 + HIGH + .25, h, null); }
  const g = south(-45.95); for (let i = 0; i < 11; i++) { const x = -40.25 + (i - 5) * .92, n = 120; for (let j = 0; j < n; j++) { const q = j / n; dots[i % 3 === 1 ? 2 : 3].push(g(-40.25 + (x + 40.25) * q, 66.1 - q * 22.6, .3)); } }
  const c = pt(...STAR); for (let i = 0; i < 46; i++) { const y = 1 - (i + .5) / 46 * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; for (const l of [1.1, 1.5, 1.9, 3.3]) dots[l > 3 ? [0, 5, 3][i % 3] : 2].push([c[0] + Math.cos(a) * r * l, c[1] + Math.sin(a) * r * l, c[2] + y * l]); }
  const parts = [tubes(s, runs, { reach: 600 }), s.shine([[dots[0], .16], [dots[2], .3], [dots[3], .32], [dots[5], .24]].map(([p, size], i) => [p, rgb(['#ffc26a', '#38e08a', '#3f8dff', '#fff2d8'][i]), size]))]; s.extra.push(parts[1]);
  // the dark cloth and the scaffold behind the lamps
  const d = new Site(s.terrain), F = new Front(d, 'main'), cloth = { c: '#1f2226', r: .95 }; F.shape(f, [[W0, 36], [W1, 36], ...Array.from({ length: 13 }, (_, i) => { const x = W1 + (W0 - W1) * i / 12; return [x, top(x)]; })], -.08, 0, cloth); F.rect((x, z, e) => south(-44.12)(-x, z, -e), -W1, 36, -W0, top(W0), 0, cloth); for (let x = W0; x < W1 + .1; x += (W1 - W0) / 6) { d.rod(f(x, 35.8, -.25), f(x, top(x) + 1.2, -.25), .035, steel, 6); d.rod(f(x, 35.9, -2), f(x, top(x) - 1.5, -.25), .035, steel, 6); } for (const z of [Z0 + 2.4, Z0 + 4.8]) d.rod(f(W0, z, -.25), f(W1, z, -.25), .035, steel, 6); F.done();
  const back = d.finish(); s.extra.push(back); parts.push(back); let on = false; for (const p of parts) p.visible = false; s.moving.push((dt, w) => { if (w.day !== undefined) on = lightsOn(w.day); if (!on) for (const p of parts) p.visible = false; else back.visible = true; }); return parts;
}
const rgb = (c) => { const v = parseInt(c.slice(1), 16); return { r: ((v >> 16) / 255) ** 2.2, g: ((v >> 8 & 255) / 255) ** 2.2, b: ((v & 255) / 255) ** 2.2 }; };

export function base(s) { for (const [a, b, c, d, w] of BEDS) s.solid([[a, b], [c, b], [c, d], [a, d]].map((p) => pt(...p)), w + .6); for (const [u, v, z, r, tone] of BUSH) s.shrub(...pt(u, v), z, r, r * 1.3, tone); s.lamp(...pt(-12, -52.4), 36.9, .6, { reach: 5, power: .35, glow: false }); hope(s); }
const make = (place, r, draw) => ({ at: place, r, far(s) { const F = new Front(s, 'main'); F.far = true; draw(F, s); F.done(); }, near(s) { const F = new Front(s, 'main'); draw(F, s); F.done(); }, fine(s) { const F = new Front(s, 'fine'); draw(F, s); F.done(); } });
export const parts = [make([...pt(0, -44), 38], 34, yard)];
