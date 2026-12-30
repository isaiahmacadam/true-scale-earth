// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The round landing at the foot of Drake Street: a walk close to the water that follows the quarter circle of the quay, six steps up to the
// plaza all around it, which swing back in a second circle in the middle. At both ends a ramp behind a low wall runs out to a point above the water and
// back up to the plaza. On the railing the letters of "Welcome to the Land of Light"
// (Henry Tsang, 1997, renewed in 2022): a line in Chinook Jargon, below it the same in English, and a line of coloured light at their feet.
// East of the landing a bank of stones lies at the foot of the quay, a metre above the sea. Circles, levels, steps, ramps and bank: federal laser scan 2016. Letters of aluminum along the railing in two lines, light
// in a cable in the walk below them: the City's register of public art, https://opendata.vancouver.ca/explore/dataset/public-art. Colours of the light: the
// artist's page, henrytsang.ca. Only two lines of the text are quoted. The light spells its first word in Morse code, as the artist describes
// it. Guessed: the railing's shape and colour, the paving, the stones on the bank, the material of the steps and of the crescent, where along the railing each line stands. 3D made with: Claude Opus 5.6, GPT Astra 6.3
import { FINISH } from '../../../src/world/site.js';
import { shoreRocks } from '../../../src/world/shorerocks.js';
import { visited } from '../../../src/world/later.js';
import { mistRail } from '../../../src/world/edges.js';
import { letters } from '../../../src/world/oldfront.js';

export const PLAIN = false;      // true leaves the artwork away: only the railing stays
export const at = { x: 50, y: -1484, radius: 50 };

const C = [33, -1467.7], IN = [66, -1500], AXIS = Math.atan2(IN[1] - C[1], IN[0] - C[0]), FAR = Math.hypot(IN[0] - C[0], IN[1] - C[1]);      // the two circles, and the line through their centres
const LOW = 2.16, HIGH = 3.1, QUAY = 40.65, RIM = 40.1, RAIL = 40.32, ENDS = [-102.3, 12.3].map((a) => a * Math.PI / 180);
const pebble = { c: '#77736b', r: .95, finish: FINISH.pebble }, pale = { c: '#a5a096', r: .9, finish: FINISH.concrete }, step = { c: '#a09b91', r: .9, finish: FINISH.concrete }, wall = { c: '#8f8b82', r: .95, finish: FINISH.formwork };
const gravel = { c: '#7d776c', r: .97, finish: FINISH.pebble };
const steel = { c: '#b9bcba', r: .42, m: .55 }, gold = { c: '#a57f33', r: .5, m: .5 }, MIST = { c: '#8fa3b4', r: .42, m: .35 }, dark = { c: '#1b1e20', r: .45, m: .35 }, globe = { c: '#fff1d8', r: .4, glow: 1 };
const polar = (r, a) => [C[0] + r * Math.cos(a), C[1] + r * Math.sin(a)], mix = (a, b, t) => a + (b - a) * t;

// The ramp at an end `e` of the walk, 0 in the west and 1 in the east. Both are alike, so their corners are given by distance from the first centre and
// angle from the axis: along the water from the quay to the point and back, and along the low wall inside.
const corner = (e, r, a) => polar(r, AXIS + (e ? 1 : -1) * a * Math.PI / 180), ramp = (e) => ({ out: [polar(QUAY, ENDS[e]), corner(e, 50.6, 63.6), corner(e, 45.9, 77.4)], wall: [corner(e, 39, 60.9), corner(e, 45.5, 66.3), corner(e, 43, 74.7)] }), RISE = [LOW, 2.6, HIGH];
const toward = (a, b, d) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l]; };

// A line around the lower walk, from the low wall of one ramp to that of the other: `r` around the first circle, `q` around the second. Every such line
// has the same number of points, so that two of them make a strip.
const FOOT = 36.15;
function around(r, q, z) {
  const p = [], d = FOOT - r, meet = Math.acos((r * r + FAR * FAR - q * q) / (2 * r * FAR)), arc = (a, b, n) => { for (let i = 0; i <= n; i++) p.push(polar(r, mix(a, b, i / n))); };
  const side = (e) => { const a = polar(FOOT, ENDS[e]), b = ramp(e).wall[0], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = e ? 1 : -1, n = [-k * (b[1] - a[1]) / l, k * (b[0] - a[0]) / l], end = ENDS[e] + k * d * .4 / r, from = polar(r, end), to = [b[0] + n[0] * d, b[1] + n[1] * d]; return { end, pts: [1, 2, 3].map((i) => [mix(from[0], to[0], i / 3), mix(from[1], to[1], i / 3)]) }; }, [west, east] = [side(0), side(1)];
  p.push(...west.pts.reverse()); arc(west.end, AXIS - meet, 10); const [a, b] = [AXIS - meet, AXIS + meet].map((t) => { const [x, y] = polar(r, t); return Math.atan2(y - IN[1], x - IN[0]); }), turn = ((b - a) % (2 * Math.PI) - 2 * Math.PI) % (2 * Math.PI);
  for (let i = 1; i < 14; i++) p.push([IN[0] + q * Math.cos(a + turn * i / 14), IN[1] + q * Math.sin(a + turn * i / 14)]);
  arc(AXIS + meet, east.end, 10); p.push(...east.pts); return p.map(([x, y]) => [x, y, z]);
}
const quay = (r, z, d = 0, n = 34) => Array.from({ length: n + 1 }, (_, i) => [...polar(r, mix(ENDS[0] - d / r, ENDS[1] + d / r, i / n)), z]);

// the bank: its upper edge lies under the quay, its lower one in the water
const BANK = [[[76.4, -1450.4], [77.6, -1456]], [[77, -1447.6], [84, -1456.8]], [[79.4, -1444.8], [87.6, -1454]], [[82.6, -1442], [90.2, -1448.5]], [[83.2, -1437], [92, -1441.5]], [[85, -1432.5], [93.6, -1435]], [[87.2, -1428.4], [94.4, -1429.6]], [[88, -1426], [94.2, -1425.6]]];
function bank(s) {
  const at = (i, t) => { const [a, b] = BANK[i], z = t < .5 ? 1.12 - t * .5 : .87 - (t - .5) * 2.6; return [mix(a[0], b[0], t), mix(a[1], b[1], t), z]; }, cuts = [0, .25, .5, .65, .8, 1], hash = (n) => { const v = Math.sin(n * 91.7) * 43758.5; return v - Math.floor(v); };
  for (let i = 0; i + 1 < BANK.length; i++) for (let k = 0; k + 1 < cuts.length; k++) s.panel(at(i, cuts[k]), at(i, cuts[k + 1]), at(i + 1, cuts[k + 1]), at(i + 1, cuts[k]), gravel);
  const list = []; for (let n = 0; n < 46; n++) {
    const place = hash(n) * (BANK.length - 1.02), i = Math.floor(place), t = .3 + .62 * hash(n + 50) ** .7, [a, b] = [at(i, t), at(i + 1, t)]; list.push([...[0, 1, 2].map((d) => mix(a[d], b[d], place - i)), .65 + 1.15 * hash(n + 99) ** 2]);
  }
  shoreRocks(s, list);
}

// The east ramp returns beside higher ground. Face the ramp up to the paving, with a lip tucked beneath its cut edge.
function returnFace(s, a, b) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(length), dx = (b[1] - a[1]) / length, dy = (a[0] - b[0]) / length;
  const za = s.height(a), zb = s.height(b);
  const section = (t) => {
    const x = mix(a[0], b[0], t), y = mix(a[1], b[1], t), z = mix(za, zb, t), h = Math.max(z, s.height([x, y]));
    return [[x, y, z - .02], [x, y, h], [x + dx * .15, y + dy * .15, h - .15]];
  };
  let p = section(0);
  for (let i = 1; i <= n; i++) {
    const q = section(i / n);
    s.panel(q[0], p[0], p[1], q[1], wall).panel(p[1], p[2], q[2], q[1], wall);
    p = q;
  }
}

export function build(s) {
  bank(s);
  const foot = around(FOOT, 17.9, LOW + .06), top = around(34.05, 20, HIGH), edge = around(33.75, 20.3, HIGH), lawn = around(31.4, 23, HIGH + .02), end = around(31, 23.4, null), rows = (...l) => foot.map((_, i) => l.map((q) => q[i]));
  s.ground([...quay(RIM, LOW), ...[...foot].reverse()], pebble, { under: .5 }); s.run(quay(RIM, LOW).map((p, i) => [p, quay(QUAY, LOW)[i]]), pale, { step: 9, under: .5 });
  for (let i = 0; i + 1 < foot.length; i++) s.steps(foot[i], foot[i + 1], top[i], top[i + 1], step, { rise: .157 });
  s.run(rows(top, edge, lawn, end), [pale, pebble, pale]);
  for (const e of [0, 1]) {
    const { out, wall: low } = ramp(e), n = foot.length - 1, i = e ? n : 0, last = [top, edge, lawn, end].map((l) => l[i]), before = e ? top[n - 1] : top[1], far = toward(before, last[0], 1), by = [far[0] - before[0], far[1] - before[1]].map((v) => v * .5);
    s.run([last, last.map(([x, y]) => [x + by[0], y + by[1], null])], [pale, pebble, pale]); const cheek = [foot[i], last[0], [last[0][0] + by[0], last[0][1] + by[1]]].map(([x, y], k) => [x, y, k < 2 ? HIGH : s.height([x, y])]);
    for (let k = 0; k < 2; k++) { const [a, b] = [cheek[k], cheek[k + 1]], [c, d] = [b, a].map(([x, y]) => [x, y, LOW - .2]); s.panel(d, c, b, a, step); }      // the plaza goes on, and a cheek closes the steps and its end, down into the land
    const cut = out.map((o, k) => { const w = low[k], m = k ? toward(o, w, k === 1 ? .8 : .55) : polar(RIM, ENDS[e]); return [[...o, RISE[k]], [...m, RISE[k]], [...w, k ? RISE[k] : LOW + .06]]; }), on = cut[2].map(([x, y], k) => { const [a, b] = [cut[1][k], cut[2][k]], q = toward(a, b, 1); return [x + (q[0] - a[0]) * .5, y + (q[1] - a[1]) * .5, null]; });
    s.run([...cut, on], [pale, pebble], { step: 4, under: .5 });
    if (e) {
      returnFace(s, cut[1][0], cut[2][0]);
      returnFace(s, cut[2][0], on[0]);
      returnFace(s, on[2], cut[2][2]);
    }
    for (let k = 0; k < 2; k++) { const a = cut[k][0], b = cut[k + 1][0]; s.panel(...(e ? [[a[0], a[1], -2.4], [b[0], b[1], -2.4], b, a] : [[b[0], b[1], -2.4], [a[0], a[1], -2.4], a, b]), wall); }
    // the low wall, a hand higher than a seat, and the railing that climbs along the water
    const C1 = corner(e, 44.9, 66.6), back = [toward(low[0], polar(30, ENDS[e]), .36), C1, toward(low[2], corner(e, 30, 66), .36)];
    for (let k = 0; k < 2; k++) s.prism([low[k], low[k + 1], back[k + 1], back[k]], LOW - .2, HIGH + .42, pale, { solid: true });
    for (let k = 0; k < 2; k++) {
      const [a, b] = [0, 1].map((i) => { const [o, , w] = cut[k + i], q = toward(o, w, k + i === 1 ? .48 : .33); return [...q, o[2]]; }), L = Math.hypot(b[0] - a[0], b[1] - a[1]), out_ = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L].map((v) => e ? v : -v), p = (t, x, z) => [mix(a[0], b[0], t) + out_[0] * x, mix(a[1], b[1], t) + out_[1] * x, mix(a[2], b[2], t) + z], m = Math.round(L);
      s.rod(p(0, -.1, 1.05), p(1, -.1, 1.05), .055, MIST, 8); for (const z of [.17, .36, .57, .76]) s.rod(p(0, -.012, z), p(1, -.012, z), .017, MIST, 4); s.rod(p(0, 0, .9), p(1, 0, .9), .011, MIST, 4);
      for (let i = 0; i <= m; i++) { const t = i / m; s.rod(p(t, .03, 0), p(t, .028, .78), .034, MIST, 6).rod(p(t, .028, .78), p(t, -.09, 1.04), .034, MIST, 6); }
      s.rails.push(...a.slice(0, 2), ...b.slice(0, 2), Math.max(a[2], b[2]) + 1.05, Math.min(a[2], b[2]) - .4);
    }
  }
  // the quay below, and open water in front of it
  // The map has the quay up to half a metre further out than the scan shows it, and higher: that strip is taken away
  const off = (line, d) => { const n = line.slice(1).map((b, i) => { const a = line[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l * d, -(b[0] - a[0]) / l * d]; }); return line.map((p, i) => { const u = n[Math.max(0, i - 1)], v = n[Math.min(n.length - 1, i)], k = 1 / Math.max(.3, 1 + (u[0] * v[0] + u[1] * v[1]) / d / d); return [p[0] + (u[0] + v[0]) * k, p[1] + (u[1] + v[1]) * k]; }); };
  const [west, east] = [0, 1].map((e) => ramp(e).out), shore = [toward(west[2], west[1], 2.5), west[1], ...quay(QUAY, 0), toward(east[0], east[1], 6)].map(([x, y]) => [x, y]); s.clear([...shore, ...off(shore, 1.2).reverse().slice(0, -1), off(shore.slice(0, 2), .06)[0]], -2);      // it begins as a point, where the map and the scan agree: a blunt end would open the side of the quay that goes on there
  const q = quay(QUAY, LOW); for (let i = 0; i + 1 < q.length; i++) s.panel([q[i][0], q[i][1], -2.4], [q[i + 1][0], q[i + 1][1], -2.4], q[i + 1], q[i], wall);
  // a low crescent of concrete to sit on, with one step on the side of the plaza
  const horn = (r, bulge, a = -56, b = -33, n = 12) => Array.from({ length: n + 1 }, (_, i) => polar(r - bulge * Math.sin(Math.PI * i / n), (a + (b - a) * i / n) * Math.PI / 180)), back = horn(37.4, 0);
  s.prism([...back, ...horn(37.3, 2.4).reverse()], LOW - .1, LOW + .8, pale, { solid: true }); s.prism([...horn(37.2, 2.3, -53, -36), ...horn(36.7, 2.35, -53, -36).reverse()], LOW - .1, LOW + .4, pale, { solid: true });

  const steps = Math.round((ENDS[1] - ENDS[0]) * RAIL / 2), rail = Array.from({ length: steps }, (_, i) => mix(ENDS[0], ENDS[1], (i + .5) / steps)), post = [[AXIS - .36, 33.4], [AXIS + .36, 33.4], [AXIS - 1.075, 38.2], [AXIS + 1.075, 38.2]];
  s.instances(mistRail(), rail.map((a) => { const [x, y] = polar(RAIL, a); return { x, y, z: LOW, a }; }));
  for (let i = 0; i < 24; i++) { const [a, b] = [i, i + 1].map((k) => polar(RAIL, mix(ENDS[0], ENDS[1], k / 24))); s.rails.push(...a, ...b, LOW + 1.05, LOW - .4); }
  // the lamps stand on the steps, not at the height of the plaza above them
  for (const [a, r] of post) { const [x, y] = polar(r, a), z = s.land.at(x, y, HIGH + .3) ?? HIGH; s.rod([x, y, z - .2], [x, y, z + .45], .12, dark, 10).rod([x, y, z + .45], [x, y, HIGH + 3.65], .05, dark, 8).foot([[x - .1, y - .1], [x + .1, y - .1], [x + .1, y + .1], [x - .1, y + .1]], z); s.lamp(x, y, HIGH + 3.9, 3.9); }
  visited(s, [at.x, at.y], 160, [(d) => {
    for (const [a, r] of post) { const [x, y] = polar(r, a); for (let i = 0; i < 6; i++) for (let k = 0; k < 10; k++) { const f = (i, k) => { const u = -Math.PI / 2 + Math.PI * i / 6, v = k / 5 * Math.PI; return [x + .21 * Math.cos(u) * Math.cos(v), y + .21 * Math.cos(u) * Math.sin(v), HIGH + 3.86 + .21 * Math.sin(u)]; }; d.panel(f(i, k), f(i, k + 1), f(i + 1, k + 1), f(i + 1, k), globe); } }
    if (PLAIN) return;
    // letters: u runs to the right for whoever looks out over the water
    const on = (from) => (u, z, o) => [...polar(RAIL - .025 - o, from - u / RAIL), LOW + z], F = { quad: (a, b, c, e, st) => d.panel(a, b, c, e, st) };
    for (const [from, jargon, english] of [[AXIS + .62, 'KLAHOWYA', 'GREETINGS'], [AXIS + .16, 'ALKI YAKA ALTA YUKWA', 'FUTURE IT BE NOW']]) { letters(F, on(from), jargon, 0, .5, .26, .012, gold, 1.9); letters(F, on(from - .5 / RAIL), english, 0, .15, .24, .012, steel, 1.5); }
    // the light: long and short, KLAHOWYA in Morse code, over and over
    let a = ENDS[1] - .02; const code = '-.- .-.. .- .... --- .-- -.-- .-', at_ = (t, z) => [...polar(RAIL - .06, t), LOW + z];
    for (let i = 0; a > ENDS[0] + .02; i++) { const c = code[i % (code.length + 2)], long = c === '-' ? .9 : c === '.' ? .3 : 0, b = a - (long || .45) / RAIL; if (long) d.panel(at_(a, .065), at_(b, .065), at_(b, .1), at_(a, .1), LIGHT[i % 11 % LIGHT.length]); a = b - .3 / RAIL; }
    for (let i = 0; i < 12; i++) { const [x, y] = polar(RAIL - .3, mix(ENDS[0], ENDS[1], (i + .5) / 12)); d.lamp(x, y, LOW + 1.8, 1.8, { reach: 4, power: .16, glow: false }); }      // counted as higher than it is: what lies above the mean height of the lamps around stays dark, and so did the seat
  }], { solid: true });
}
const LIGHT = ['#e4352b', '#e4352b', '#2fae55', '#f3efe2', '#e4352b', '#f0b429'].map((c) => ({ c, r: .5, glow: 1.6 }));
