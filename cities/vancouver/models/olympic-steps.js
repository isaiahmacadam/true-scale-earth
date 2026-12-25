// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The granite steps at the basin of the Olympic Village: long blocks of stone, each row half a metre above the one before it, that turn around the
// corner of the basin from the quay to the boardwalk of the Canoe Bridge and go on below the water.
// Where every row begins and ends and how high it lies: federal laser scan of 2016, which shows nine levels exactly .5 m apart. The direction of the
// blocks: the same scan. The look of the stone and the pebbles: Canmenwalker, "Waterfront steps near Canoe Bridge in Vancouver Olympic Village
// 2024", Wikimedia Commons, CC BY 4.0, looked at only. Granite in steps at the water: City of Vancouver, Southeast False Creek public realm plan, June 2006,
// https://vancouver.ca/docs/sefc/public-realm.pdf, read December 2026. Guessed: where a row is cut into single
// blocks, how wide a row is (90 cm). 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';

export const at = { x: 1004, y: -1410, radius: 27 };

const O = [1003, -1417], WAY = 235 * Math.PI / 180, U = [Math.cos(WAY), Math.sin(WAY)], WIDE = .9, LOWEST = -.1, RISE = .5, TOP = 8;      // m, and the level of the quay
// [row, from, to, level]: rows lie side by side, `from` and `to` are metres along them
const ROWS = [[-9, -1.25, .5, 0], [-9, 1.75, 6.25, 0], [-8, -7.5, 9.25, 0], [-7, -8.25, -4.75, 0], [-7, -4.75, 7, 1], [-7, 7, 9.25, 0], [-6, -8.75, -5.5, 0], [-6, -5.5, -3, 1], [-6, -3, 3, 2], [-6, 3, 7.75, 1], [-6, 7.75, 13.5, 0], [-5, -9.5, -6.25, 1], [-5, -6.25, -.75, 2], [-5, -.75, 1, 3], [-5, 1, 5.75, 2], [-5, 5.75, 11.75, 1], [-5, 11.75, 14, 0], [-4, -10, -3.25, 2], [-4, -3.25, 4.25, 3], [-4, 4.25, 7.75, 2], [-4, 7.75, 12.25, 1], [-4, 12.25, 14.75, 0], [-3, -10.75, -2, 3], [-3, -2, 2.25, 4], [-3, 2.25, 6.5, 3], [-3, 6.5, 10.25, 2], [-3, 10.25, 12.5, 1], [-3, 12.5, 14.25, 0], [-2, -11.5, -7.5, 4], [-2, -7.5, -5, 3], [-2, -5, 5.5, 4], [-2, 5.5, 9.5, 3], [-2, 9.5, 10.75, 2], [-2, 10.75, 13.5, 1], [-1, -12, -8.25, 5], [-1, -8.25, -2.75, 4], [-1, -2.75, 2, 5], [-1, 2, 7.75, 4], [-1, 7.75, 10, 3], [-1, 10, 13, 2], [0, -12.75, -8.5, 5], [0, -8.5, -5.75, 4], [0, -5.75, .5, 5], [0, .5, 3.25, 6], [0, 3.25, 5.25, 5], [0, 5.25, 7.5, 4], [0, 7.5, 12.25, 3], [1, -13.25, -11, 6], [1, -11, -4.5, 5], [1, -4.5, 3.75, 6], [1, 3.75, 6.75, 5], [1, 6.75, 10.5, 4], [1, 10.5, 11.75, 3], [2, -14, -12.25, 7], [2, -12.25, -3.25, 6], [2, -3.25, 2.75, 7], [2, 2.75, 6.75, 6], [2, 6.75, 11, 4], [3, -14.5, -9.25, 7], [3, -9.25, -7.5, 6], [3, -7.5, -2.25, 7], [3, -2.25, 2.5, 8], [3, 2.5, 7.25, 6], [3, 7.25, 10.25, 5], [4, -15.25, -12.5, 8], [4, -12.5, -2.5, 7], [4, -2.5, 1.75, 8], [4, 1.75, 5, 7], [4, 5, 8.5, 6], [4, 8.5, 9.75, 5], [5, -15.75, -8, 8], [5, -8, -3.25, 7], [5, -3.25, -.5, 8], [5, 0, 3.75, 8], [5, 3.75, 6.75, 7], [5, 6.75, 9, 6], [6, -14.25, -.75, 8], [6, 0, 5, 8], [6, 5, 8.5, 7], [7, -9.75, -1.5, 8], [7, 2, 7.75, 8], [8, 3.25, 7.25, 8]];
// the rows go on north, nearly up to the boardwalk of the Canoe Bridge, above a beach of small pebbles
const NORTH = [[-3, -21.25, -19, 6], [-3, -19, -17.25, 5], [-2, -22, -20.25, 7], [-2, -20.25, -19, 6], [-2, -19, -14.5, 5], [-1, -22.5, -21, 8], [-1, -21, -19.75, 7], [-1, -19.75, -17.25, 6], [-1, -17.25, -12, 5], [0, -22.5, -20.75, 8], [0, -20.75, -18.75, 7], [0, -18.75, -12.75, 6], [1, -22.5, -21, 8], [1, -21, -16.75, 7], [1, -16.75, -13.25, 6], [2, -22, -19, 8], [2, -19, -14, 7], [3, -21.5, -14.5, 8]];
const granite = ['#4f5348', '#6d7068', '#858889', '#929596', '#8b8d8c'].map((c) => ({ c, r: .93, finish: FINISH.granite })), foot = { c: '#4b4d4b', r: .95, finish: FINISH.granite }, wall = { c: '#8f8d87', r: .95, finish: FINISH.formwork };      // the lowest ones are dark and green from the tide
const chance = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
// One block, split by hand: its corners are a little off, its top is not quite level, no two have the same grey. Damp and shade darken its sides where the next row begins
const SHADES = [.80, .92, 1, 1.06, 1.14], tint = (style, k) => ({ ...style, c: '#' + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(style.c.slice(i, i + 2), 16) * k)).toString(16).padStart(2, '0')).join('') });
function block(s, poly, depth, style, seed) {
  const top = poly.map(([x, y, z], i) => [x + (chance(seed + i * 3.1) - .5) * .05, y + (chance(seed + i * 5.3) - .5) * .05, z - chance(seed + i * 7.7) * .035]), own = tint(style, SHADES[Math.floor(chance(seed + .5) * 5)]), turned = { ...own, run: chance(seed + 1.5) * 3 }; s.face(top, turned);
  top.forEach((a, i) => { const b = top[(i + 1) % top.length], low = (p, d) => [p[0], p[1], p[2] - d]; s.panel(low(a, .36), low(b, .36), b, a, own).panel(low(a, depth), low(b, depth), low(b, .36), low(a, .36), foot); });
}
const place = (u, v) => [O[0] + U[0] * u - U[1] * v, O[1] + U[1] * u + U[0] * v];

// the edge of the quay above the steps, and the part of an outline that lies north of it
const quay = (x) => -1426.5 - (x - 961.8) * .0213;
function clip(poly) {
  const out = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], [p, q] = [a[1] - quay(a[0]), b[1] - quay(b[0])]; if (p >= 0) out.push(a); if (p * q < 0) { const t = p / (p - q), x = a[0] + (b[0] - a[0]) * t; out.push([x, quay(x)]); } });
  return out;
}

// The beach between the steps and the boardwalk, and below that: [x, height] on the line y = -1404. It climbs northward, slowly at first.
// Its height: the scan. Small dark pebbles, wet and green below the tide: a photo of 2024, see the head of this file
const FALL = [[988, -2.2], [998, -.75], [1002, 0], [1004, .25], [1006, .55], [1008, .92], [1010, 1.35], [1014, 2.25], [1019, 3.3], [1040, 3.7]], [FAR, NEAR] = [-1390.7, -1409];
const pebbles = { c: '#63676b', r: .95, finish: FINISH.shingle }, gravel = { c: '#8b8880', r: .95, finish: FINISH.shingle };
function beach(s) {
  const height = (x, y) => { const up = y + 1404, q = x + .35 * Math.min(up, 4.75) + .8 * Math.max(0, up - 4.75), i = Math.max(1, FALL.findIndex(([x]) => x >= q)), [a, b] = [FALL[i - 1], FALL[i]]; return a[1] + (b[1] - a[1]) * Math.max(0, q - a[0]) / (b[0] - a[0]) + (chance(x * 3.1 + y) - .5) * .05; };
  const rows = Array.from({ length: 16 }, (_, i) => { const y = FAR + (NEAR - FAR) * i / 15, end = y > -1398 ? 1017 : 1012.6; return Array.from({ length: 15 }, (_, k) => { const x = 992 + (end - 992) * k / 14, z = height(x, y), free = [x, y, null]; return i && (k < 14 || y < -1398) ? [x, y, z] : [x, y, x < 1001 ? z : s.height(free) - .04]; }); });
  rows.slice(1).forEach((r, i) => r.slice(1).forEach((_, k) => s.ground([rows[i][k], r[k], r[k + 1], rows[i][k + 1]], pebbles)));
}

// fine gravel between the steps and the path instead of a lawn: the same photo. How far it reaches is a guess
const EDGE = [[1016.4, -1397.6], [1015.6, -1403], [1015.9, -1408.4], [1013.8, -1413], [1010.6, -1419], [1007.4, -1425.4]], PATH = 1021.7;
function behind(s) {
  s.run(EDGE.map(([x, y]) => [0, .7, 3, PATH - x].map((d, i) => { const q = [x + d, y, null]; return [...q.slice(0, 2), s.height(q) + (i ? .02 : -.12)]; })), gravel, { step: 4 });
}

export function build(s) {
  let n = 0;
  for (const [row, from, to, level] of [...ROWS, ...NORTH]) {
    const end = place(to, row * WIDE)[1] < -1425.8 ? to + 2.4 : to, count = Math.max(1, Math.round((end - from) / 2.1)), cut = Array.from({ length: count + 1 }, (_, i) => from + (end - from) * (i + (i && i < count ? (chance(++n) - .5) * .5 : 0)) / count);
    for (let i = 0; i < count; i++) {
      const box = (gap) => clip([[cut[i] + gap, row * WIDE + gap], [cut[i + 1] - gap, row * WIDE + gap], [cut[i + 1] - gap, (row + 1) * WIDE - gap], [cut[i] + gap, (row + 1) * WIDE - gap]].map(([u, v]) => place(u, v))), z = LOWEST + RISE * level, stone = box(.018), step = box(0);
      if (step.length < 3) continue;
      const high = (p) => level === TOP ? [p[0], p[1], Math.max(z, s.height(p))] : [p[0], p[1], z], dent = chance(++n) * .02; s.ground(step.map(high), null);
      if (stone.length > 2) block(s, stone.map(high).map(([x, y, h]) => [x, y, h - dent]), level ? 1.15 : .8, granite[Math.min(level, 4)], ++n);
    }
  }
  beach(s); behind(s);
  s.ledges(null);
  // the side of the quay above the steps
  for (let x = 987.5; x < 1005; x += 2.5) { const [a, b] = [x, x + 2.5].map((x) => [x, quay(x) + .02]); s.panel([...b, -2.4], [...a, -2.4], [...a, s.height(a)], [...b, s.height(b)], wall); }
}
