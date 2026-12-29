// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The office tower at 320 Granville Street: a rounded front to the north between two hollows and two rounded wings, blue glass with a
// pale metal ledge at every floor, and stretches where the glass of a storey steps back under the ledge above it.
// Measured in the laser scan of 26 August 2025 (LidarBC): the outline between 45 and 118 m, the 27 ledges (3.658 m apart), roof, rim and
// plant on the roof, both canopies, the bay with fins and the wall in the north-west. Read off an open photo of 10 April 2026, laid
// flat on that outline (commons.wikimedia.org/wiki/File:Curved_glass_towers_against_a_blue_sky,_downtown_Vancouver_-_April_2026.jpg
// by Tetiana Stepanets, CC BY-SA 4.0, seen 27 December 2026): panes, the ledges' shape, the stretches that step back on the northern side, columns, colours.
// Estimated is also how blue the glass is: calmer than in that photo, for it mirrors the deep blue sky there.
// Estimated: the two straight sides in the south (their recesses follow the same rhythm), how deep the glass steps back (1.25 m), where
// the glass of the street floor stands, its doors, everything behind it, and the light at night.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, inset, pick } from '../../../src/world/front.js';
import { later } from '../../../src/world/later.js';
import { room } from '../../../src/world/lobby.js';

// half of the outline, from the middle of the north front to the rounded corner in the south: metres from the axis, metres north
const X = 592.15, HALF = [[0, 132.22], [.8, 132.15], [1.59, 132.05], [2.37, 131.83], [3.14, 131.55], [3.86, 131.14], [4.55, 130.73], [5.18, 130.18], [5.75, 129.6], [6.24, 128.94], [6.69, 128.26], [7.06, 127.53], [7.67, 126.04], [7.99, 125.31], [8.36, 124.59], [8.81, 123.92], [9.78, 122.63], [10.87, 121.45], [12.1, 120.42], [13.46, 119.55], [16.77, 117.3], [18.03, 116.31], [19.26, 115.28], [21.01, 113.64], [21.53, 113.03], [22.01, 112.37], [22.32, 111.59], [22.6, 110.82], [22.69, 109.97], [22.73, 109.15], [22.59, 108.32], [22.39, 107.52], [21.8, 106.84], [2.2, 86.98], [1.4, 86.6], [0, 86.35]];
const LINE = [...HALF.map(([x, y]) => [X + x, y]), ...HALF.slice(1, -1).reverse().map(([x, y]) => [X - x, y])], RUN = [0]; LINE.forEach((a, i) => { const b = LINE[(i + 1) % LINE.length]; RUN.push(RUN[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); });
const ROUND = RUN.at(-1), N = 81, BAY = ROUND / N;
// a place on the outline, s metres clockwise (east) from the middle of the north front
const on = (s) => { const t = ((s % ROUND) + ROUND) % ROUND; let i = RUN.findIndex((r) => r > t) - 1; if (i < 0) i = LINE.length - 1; const a = LINE[i], b = LINE[(i + 1) % LINE.length], k = (t - RUN[i]) / (RUN[i + 1] - RUN[i]); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
// the joints between the panes, counter-clockwise, each with its way out
const JOINT = Array.from({ length: N }, (_, i) => { const s = -.53 - i * BAY, [x, y] = on(s), a = on(s + .7), b = on(s - .7), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { s: ((s + ROUND * 1.5) % ROUND) - ROUND / 2, x, y, n: [(b[1] - a[1]) / l, (a[0] - b[0]) / l] }; });
const at3 = (j, d, z) => [j.x + j.n[0] * d, j.y + j.n[1] * d, z];

const FLOOR = 3.658, TOP = 119.85, K = 26, ledge = (k) => TOP - k * FLOOR, ROOF = 123.85, RIM = 125.42;
// where a storey steps back: middle and half width along the outline, and the ledges it lies under, counted from the top
const BACK = [[0, 6.6, [2, 6, 11, 17]], [11.6, 5.8, [1, 5, 9, 15, 21]], [24, 5.3, [2, 4, 8, 13]], [33.5, 4, [6, 12, 18]], [-11.6, 5.8, [2, 7, 12, 18]], [-21.6, 5.6, [0, 4, 9, 14]], [-32, 4, [1, 6, 10]],
  [45, 5.6, [3, 7, 11, 16]], [56, 5.6, [1, 5, 9, 14]], [-44, 5.6, [3, 8, 12, 17]], [-55, 5.6, [0, 5, 10, 15]], [66.8, 5, [2, 7, 12, 18]]];
const deep = (k, s) => { let d = .34; for (const [m, w, l] of BACK) if (l.includes(k)) { const o = Math.abs(((s - m + ROUND * 1.5) % ROUND) - ROUND / 2) / w; if (o < 1) d += 1.25 * Math.cos(o * Math.PI / 2) ** 1.3; } return -d; };

const glass = [{ c: '#48586a', r: .05, m: .68, glow: .22 }, { c: '#4b5b6e', r: .04, m: .76 }, { c: '#445366', r: .04, m: .78 }, { c: '#526477', r: .05, m: .75 }, { c: '#3e4d5e', r: .04, m: .79 }];
const metal = { c: '#aaa79f', r: .7 }, seam = { c: '#686a6c', r: .7 }, fin = { c: '#9c9e9e', r: .65 }, clear = { c: '#a9c4d2', r: .05 }, rim = { c: '#8ba3b4', r: .1, m: .5 }, tar = { c: '#77787a', r: 1 }, grey = { c: '#9b9ea0', r: .7, finish: FINISH.panels }, pale = { c: '#c9c6bd', r: .6 };
const bronze = { c: '#7a5a48', r: .45, m: .35 }, brown = { c: '#483b36', r: .4, m: .35 }, dark = { c: '#2b3036', r: .3, m: .4 }, ribbed = { c: '#8b867d', r: .8, finish: FINISH.strips }, column = { c: '#c4c3bd', r: .55 }, black = [{ c: '#5d5646', r: .08, m: .3, glow: .45 }, { c: '#2f3a44', r: .05, m: .5 }, { c: '#27313a', r: .05, m: .5 }];

// the storey at the street: canopies, the bay with fins in the north-east, the ribbed wall in the north-west, the columns
const EAST = [[600.5, 127.2], [602.7, 126.5], [604.6, 125.6], [606.3, 124.5], [607.8, 123.2], [609.2, 121.7], [611.8, 118.7], [614.6, 115.8], [617.6, 113.1], [619.1, 111.8], [620.5, 110.4], [621.1, 108.3], [620.3, 105.8]], WEST = [[588.8, 131.4], [588.2, 132.7], [586.4, 132.7], [584.7, 131.6], [581.6, 129], [578.6, 126.2], [575.7, 123.5], [573.1, 120.4], [570.5, 117.4], [567.9, 114.3], [566, 110.7]];
const BAYS = [[612.6, 105.4], [616.2, 104.3], [617.3, 106.2], [617.1, 108.5], [616.4, 110.7], [615.2, 112.3], [613.8, 113.8], [610.8, 116.3], [609.3, 117.7], [608, 119.2], [606.8, 120.8], [605.4, 122.1], [603.7, 123.2], [601.8, 124.2], [600, 125.2], [600.9, 122]], WALL = [[577.9, 117.2], [577.4, 119], [575.4, 118.3], [573.8, 117.1], [570.9, 114.3], [568.1, 111.5], [566.7, 109.6], [569.7, 106.4]];
const COLUMNS = [[596.7, 129.5], [585.6, 126.3], [581, 120.7]], GLASS = [[605.2, 119], [600.4, 123.4], [597.2, 126.4], [594.4, 129.2], [589.9, 129.2], [587, 126], [584.4, 121.6], [577.9, 117.2]].slice(1), SHOPS = [[612, 104.7], [616.3, 105.2], [616, 110.2], [612, 114.4], [606.4, 119.9], [600.4, 123.4]], CORNER = [[577.9, 117.2], [572.8, 114.6], [568, 109.4], [570.2, 106.4]];

export const at = { x: 592, y: 109, radius: 32 };

export function build(s) {
  later(s, [{ at: [X, 109, 70], r: 35, far: made((F, d) => { simple(F); street(F, d, true); }), near: made((F, d) => { tower(F); roof(F); street(F, d); }), fine: made(fins) }], { from: 200 });
  s.solid([...SHOPS, ...GLASS.slice(1, -1), ...CORNER, [589.9, 87], [594.4, 87]], ROOF);
  s.sparks([[X, 131.6, RIM + .3], [570, 109.5, RIM + .3], [614.3, 109.5, RIM + .3]], { c: '#ff5a3c', size: .5, power: .5 });
}

const made = (make) => (d) => { const F = new Front(d).glass(clear); make(F, d); F.done(); };

// from afar: every other joint where the wall bends, every fourth on the straight sides, ledges and glass in one plane, recesses as a slope under their ledge
const FEW = JOINT.map((j, i) => i).filter((i) => { const a = Math.abs(JOINT[i].s); return i % (a < 37 || a > 64.5 ? 2 : 4) === 0; });
function simple(F) {
  const each = (make) => FEW.forEach((i, n) => make(JOINT[i], JOINT[FEW[(n + 1) % FEW.length]], i)), wall = (a, b, z0, z1, st, d = -.1) => F.quad(at3(a, d, z0), at3(b, d, z0), at3(b, d, z1), at3(a, d, z1), st);
  for (let k = 0; k <= K; k++) each((a, b, i) => {
    const z = ledge(k), h = z - .78, foot = ledge(k + 1), da = Math.min(-.1, deep(k, a.s) + .24), db = Math.min(-.1, deep(k, b.s) + .24); wall(a, b, h, z, metal); if (k === K) return;
    F.quad(at3(a, -.1, foot), at3(b, -.1, foot), at3(b, db, h), at3(a, da, h), pick(glass, .13, k, i >> 1)); if (da + db < -.21) F.quad(at3(a, da, h), at3(b, db, h), at3(b, -.1, h), at3(a, -.1, h), metal);
  });
  each((a, b, i) => { wall(a, b, TOP, ROOF, pick(glass, .13, 40, i >> 1)); wall(a, b, ROOF, RIM, rim); }); F.flat(FEW.map((i) => at3(JOINT[i], -.1, ROOF)), tar); roof(F, 1);
}

function tower(F) {
  const each = (make) => JOINT.forEach((a, i) => make(a, JOINT[(i + 1) % N], i));
  for (let k = 0; k <= K; k++) {
    const z = ledge(k), foot = k < K ? ledge(k + 1) : 0, up = (j) => k ? deep(k - 1, j.s) : -.34;
    each((a, b, i) => {
      const da = deep(k, a.s), db = deep(k, b.s), q = (d0, z0, d1, z1, st) => F.quad(at3(a, d0, z0), at3(b, d0, z0), at3(b, d1, z1), at3(a, d1, z1), st);
      q(0, z - .78, 0, z - .47, metal); q(0, z - .47, -.17, z - .4, metal); q(-.17, z - .4, -.12, z - .12, seam); q(-.12, z - .12, -.04, z, metal);
      F.quad(at3(a, -.04, z), at3(b, -.04, z), at3(b, up(b), z), at3(a, up(a), z), metal); if (k === K) return;
      F.quad(at3(a, da, z - .78), at3(b, db, z - .78), at3(b, 0, z - .78), at3(a, 0, z - .78), metal).quad(at3(a, da, foot), at3(b, db, foot), at3(b, db, z - .78), at3(a, da, z - .78), pick(glass, .13, k, i >> 1));
    });
  }
  // the top storey and the clear rim above the roof
  each((a, b, i) => { const q = (d0, z0, d1, z1, st) => F.quad(at3(a, d0, z0), at3(b, d0, z0), at3(b, d1, z1), at3(a, d1, z1), st); q(-.34, TOP, -.34, ROOF - .1, pick(glass, .13, 40, i >> 1)); q(-.28, ROOF - .1, -.28, ROOF + .05, seam); q(-.28, ROOF + .05, -.28, RIM - .08, clear); q(-.2, RIM - .1, -.2, RIM, metal); q(-.2, RIM, -.34, RIM, metal); q(-.34, RIM - .1, -.2, RIM - .1, metal); F.quad(at3(b, -.34, RIM - .1), at3(a, -.34, RIM - .1), at3(a, -.34, RIM), at3(b, -.34, RIM), metal); });
  F.flat(JOINT.map((j) => at3(j, -.28, ROOF)), tar);
}

// the uprights between the panes, seen up close only
function fins(E) {
  JOINT.forEach((j) => { const t = [-j.n[1], j.n[0]], p = (u, d, z) => [j.x + j.n[0] * d + t[0] * u, j.y + j.n[1] * d + t[1] * u, z], up = (d, z0, z1, o = .2) => E.quad(p(-.035, d + o, z0), p(.035, d + o, z0), p(.035, d + o, z1), p(-.035, d + o, z1), fin).quad(p(-.035, d, z0), p(-.035, d + o, z0), p(-.035, d + o, z1), p(-.035, d, z1), fin).quad(p(.035, d + o, z0), p(.035, d, z0), p(.035, d, z1), p(.035, d + o, z1), fin);
    for (let k = 0; k < K; k++) up(deep(k, j.s), ledge(k + 1), ledge(k) - .78); up(-.34, TOP, RIM - .1, .12); });
}

// what stands on the roof: the plant in two steps and round coolers
function roof(F, most = 9) {
  F.prism([[583, 109], [596.6, 95.8], [603.6, 102.2], [601.6, 106.3], [603.7, 109.5], [593, 117.4]], ROOF, 127.7, grey, tar).prism([[579.8, 112.2], [583.3, 108.7], [593.3, 117.2], [588.6, 121.7]], ROOF, 127, grey, tar);
  for (const [x, y, r, h] of [[576.6, 109.9, 3.1, 3], [580.3, 106.3, 1.7, 2.9], [582.7, 104.2, 1.5, 2.6], [596.5, 121.7, 1.2, 2.6], [598.6, 119.7, 1.1, 2.8], [596.8, 117.6, 1, 2.6], [602.8, 115.6, 1.3, 2.5], [603, 111.6, 1.2, 2.6]].slice(0, most)) { const p = Array.from({ length: 12 }, (_, i) => [x + Math.cos(i * Math.PI / 6) * r, y + Math.sin(i * Math.PI / 6) * r]); F.prism(p, ROOF, ROOF + h, pale, tar); }
}

function street(F, s, far = false) {
  const G = 11.5, UNDER = 23.55, land = (x, y) => s.height([x, y]), along = (line, make) => line.slice(1).forEach((b, i) => make(frame(line[i], b), i));
  // the slab over the open corner, and closed walls on the two sides that look into the block
  const ring = far ? FEW.map((i) => JOINT[i]) : JOINT; ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], rear = a.y < 107.3 && b.y < 107.3; F.quad(at3(a, -.12, rear ? G : UNDER), at3(b, -.12, rear ? G : UNDER), at3(b, 0, ledge(K) - .78), at3(a, 0, ledge(K) - .78), rear ? grey : metal); }); F.flat(ring.map((j) => at3(j, -.12, UNDER)), pale, false);
  F.prism([...EAST, [616.5, 103.9], [611.8, 104.2], [611, 113], [604, 119], [599, 124]].reverse(), 16.72, 17.12, metal, tar, true).prism([...WEST, [566.2, 108.9], [570.4, 105.6], [576, 112], [579, 116.6], [583, 124.6], [586.6, 129.4]], 19.74, 20.16, metal, tar, true);
  // the bay: brown fins in front of dark glass under a white edge
  const cap = [...BAYS, [604, 116]], deepIn = inset(cap, .3); F.flat(cap.map((p) => [...p, far ? 24.87 : 24.7]), tar);
  along(BAYS, (f, i) => {
    if (far) return void F.rect(f, 0, 17.1, f.l, 24.28, 0, brown).rect(f, 0, 24.28, f.l, 24.87, 0, pale); const p = (q, z) => [...q, z], [a, b, c, d] = [BAYS[i], BAYS[i + 1], deepIn[i + 1], deepIn[i]], g = frame(d, c);
    F.rect(g, 0, 17.1, g.l, 24.3, 0, pick(black, .25, 60, i)).rect(f, 0, 24.28, f.l, 24.87, 0, pale).quad(p(d, 24.28), p(c, 24.28), p(b, 24.28), p(a, 24.28), pale).quad(p(a, 24.87), p(b, 24.87), p(c, 24.87), p(d, 24.87), pale).quad(p(c, 24.6), p(d, 24.6), p(d, 24.87), p(c, 24.87), pale).block(g, 0, 20.05, g.l, 20.25, 0, .16, dark, { back: false, ends: false });
    const n = Math.max(1, Math.round(f.l / .8)); for (let k = 0; k < n; k++) F.block(f, k * f.l / n - .05, 17.12, k * f.l / n + .05, 24.28, -.3, 0, bronze, { back: true, top: false, under: false });
  });
  // the ribbed wall above the western canopy, with a window at its far end
  along(WALL, (f, i) => { F.rect(f, 0, 20.1, f.l, 24.04, 0, ribbed); if (!far && (i === 4 || i === 5)) F.block(f, .25, 21.7, f.l - .25, 23.1, 0, .05, black[0], { back: false }); }); F.flat([...WALL, [577, 112]].map((p) => [...p, 24.04]), pale);
  // the glass of the street floor: the lobby in the middle, shops under the two canopies
  const front = (line, top, doors, kind) => along(line, (f, i) => { if (far) return void F.rect(f, 0, G, f.l, top, -.02, black[1 + i % 2]); const z = Math.max(land(...f(.5, 0, .8)), land(...f(f.l - .5, 0, .8))) + .02; F.rect(f, 0, G, f.l, z, -.02, dark); if (doors.includes(i)) room(F, s, f, .06, f.l - .06, z, Math.min(top, z + 5.6), { kind, deep: 4, id: 7 + i, d: -.02, bay: f.l / Math.round(f.l / 1.45), bar: dark, doors: [f.l / 2 - 1.13], land }); else F.rect(f, 0, z, f.l, Math.min(top, z + 5.6), -.02, pick(black, .4, 80, i, top)); if (top > z + 5.6) F.rect(f, 0, z + 5.6, f.l, top, -.02, pick(black, .3, 81, i)); const n = Math.round(f.l / 1.45); for (let k = 0; k <= n; k++) F.block(f, k * f.l / n - .04, doors.includes(i) && k && k < n ? z + 5.6 : z, k * f.l / n + .04, top, -.02, .22, dark, { back: false, top: false }); });
  front(GLASS, UNDER, [2], 'lobby'); front(SHOPS, 16.72, [1, 3], 'shop'); front(CORNER, 19.74, [0], 'shop');
  for (const [x, y] of COLUMNS) if (far) F.prism([[.5, 0], [0, .5], [-.5, 0], [0, -.5]].map(([a, b]) => [x + a, y + b]), 12.4, UNDER, column); else s.rod([x, y, land(x, y) - .4], [x, y, UNDER], .56, column, 20, true);
}
