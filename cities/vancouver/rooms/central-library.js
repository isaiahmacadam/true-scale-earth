// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Inside the Central Library, levels 2 to 8, from the glass-roofed passage up to the terraces.
// Known: what is on which level (the library's list of its floors and its own tour, December 2025), the glass wall to the passage with a
// table at every pane, round green columns, the light well with bridges to reading galleries inside the curved wall, glass balustrades,
// escalators in the middle (photos from 2008 to 2016, looked at on 2026-12-24). The heights of the floors are read from the outside.
// Guessed: where exactly shelves, desks, escalators, lifts and washrooms stand, how wide things are, and the colours of carpets and shelves.
// The words on the signs say what the library's own signs say. Its logo is left out.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { Inside, OWN, SLAB } from '../../../src/world/inside.js';
import { rnd } from '../../../src/world/front.js';
import { FINISH } from '../../../src/world/site.js';
import { passage } from './parts/central-library-passage.js';
import { BAYS, DEEP, ENDS, FIRST, GALLERY, GLASS, IN, LEVELS, LONG, PORTALS, RING, SIDE, TURNED, arc, oval, own, rim, sill, well } from './parts/central-library-plan.js';

const { PI, hypot, min, max, sin, cos, atan2, round, ceil } = Math, OPEN = [9.5, 20.5], ALONG = PI / 2;
const carpet = { c: '#6d6a62', r: .97, finish: OWN.carpet }, quiet = { c: '#5b6668', r: .97, finish: OWN.carpet }, sky = { c: '#d3cab8', r: .95, finish: OWN.ceiling }, pale = { c: '#c3bdae', r: .9, finish: FINISH.concrete }, stone = { c: '#ae8a6f', r: .9, finish: FINISH.panels }, plaster = { c: '#d9cfbb', r: .92 };
const green = { c: '#8fb3a0', r: .55 }, tube = { c: '#7fa997', r: .4, m: .25 }, steel = { c: '#5f7d74', r: .4, m: .4 }, wood = { c: '#c08d57', r: .5, finish: OWN.wood }, dark = { c: '#6b4a30', r: .5, finish: OWN.wood }, books = { c: '#a8794d', r: .75, finish: OWN.books }, black = { c: '#23282a', r: .5 }, chrome = { c: '#a9aeae', r: .3, m: .8 }, rubber = { c: '#17191a', r: .6 }, step = { c: '#7f8586', r: .45, m: .6, finish: OWN.steps }, screen = { c: '#1d252c', r: .3, finish: OWN.screen }, white = { c: '#efe9da', r: .6, glow: .25 }, clear = { c: '#8fb0b4' }, bulb = { c: '#ffe6bd', glow: 2 }, seat = ['#3e6b74', '#9b4b35', '#6a7a4a', '#b98a3c'].map((c) => ({ c, r: .9 }));
const rail = { glass: clear, steel, wood: tube };

// --- furniture, each one standing at 0, 0 and looking along x
const chair = (k) => { k.box(.44, .035, .44, wood, 0, .455, 0).box(.03, .30, .42, wood, -.21, .74, 0); for (const z of [-.2, .2]) k.box(.03, .90, .03, wood, -.21, .45, z).box(.03, .44, .03, wood, .19, .22, z); };
const table = (k) => { k.box(1.5, .04, .92, wood, 0, .73, 0); for (const x of [-.68, .68]) { for (const z of [-.4, .4]) k.box(.045, .71, .045, tube, x, .355, z); k.box(.04, .04, .8, tube, x, .66, 0); } };
const lounge = (c) => (k) => { k.box(.72, .26, .74, c, 0, .29, 0).box(.18, .52, .74, c, -.32, .58, 0); for (const z of [-.34, .34]) k.box(.62, .20, .10, c, .02, .50, z); k.box(.6, .12, .6, black, 0, .08, 0); };
const desk = (k) => { k.box(.62, .04, 1.1, wood, 0, .73, 0).box(.03, .52, 1.1, wood, .30, 1.0, 0); for (const z of [-.54, .54]) k.box(.60, 1.24, .03, wood, 0, .62, z); k.box(.10, .03, .5, white, .24, 1.2, 0); };
const computer = (k) => { k.box(.02, .33, .52, black, .1, 1.05, 0).box(.004, .29, .48, screen, .088, 1.05, 0).box(.03, .16, .05, black, .12, .83, 0).box(.18, .012, .2, black, .12, .757, 0).box(.14, .02, .42, black, -.14, .76, 0); };
const trolley = (k) => { for (const y of [.25, .62, .98]) k.box(.95, .03, .42, chrome, 0, y, 0); for (const x of [-.47, .47]) k.box(.03, 1.1, .42, chrome, x, .57, 0); k.box(.88, .24, .30, books, 0, .77, 0).box(.7, .24, .30, books, -.06, .40, 0); };
const plant = (k) => { k.cyl(.24, .19, .5, 12, pale, 0, .25, 0); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .1 + .36 * (i / 26), y = .62 + rnd(i, 3) * .85, g = new THREE.SphereGeometry(1, 5, 3); g.scale(.17, .035, .075); k.add(g, { c: i % 3 ? '#4d7340' : '#6b8f4e', r: .8 }, cos(a) * r, y, sin(a) * r, 0, -a, .5 + rnd(i) * .5); } k.cyl(.02, .015, .9, 5, dark, 0, .8, 0); };
// a run of shelves for both sides, 1 m long and a little over 2 m high; stretched to its length. Low ones reach to the chest
const shelf = (k) => { k.box(1, 2.02, .50, books, 0, 1.01, 0).box(1, .035, .54, wood, 0, 2.03, 0).box(1, .09, .54, wood, 0, .045, 0); }, low = (k) => { k.box(1, 1.12, .50, books, 0, .56, 0).box(1, .035, .54, wood, 0, 1.13, 0); };
const end = (k) => { k.box(.045, 2.1, .56, wood, 0, 1.05, 0).box(.008, .30, .22, white, .026, 1.62, 0).box(.006, .022, .15, black, .031, 1.68, 0).box(.006, .022, .11, black, .031, 1.59, 0); };
const lift = (k) => { k.box(.05, 2.35, 1.5, chrome, 0, 1.175, 0).box(.02, 2.1, .56, { c: '#8c9391', r: .25, m: .8 }, .03, 1.05, -.29).box(.02, 2.1, .56, { c: '#8c9391', r: .25, m: .8 }, .03, 1.05, .29).box(.02, .14, .4, black, .035, 2.24, 0); };

export const light = {};

const flip = (a, b) => [min(a, b), max(a, b)];

export async function build(rest = async () => {}, { bare = false } = {}) {
  const b = new Inside({ x: GLASS[0][0], y: GLASS[0][1], a: TURNED, levels: [...LEVELS, 62.75] }, { bare }), ring = RING.map((p) => own(...oval(p, -1.2))), S = b.k, frame = (k, u0, v0, u1, v1) => S[k].frame([u0, v0], [u1, v1]);
  const outline = [[0, 0], [LONG, 0], [65, .4], ...ring.slice(1, 28), [-3.6, .4]], bridges = [[9, 12], [48.5, 51.5]], wells = [[ENDS[0], 9], [12, 48.5], [51.5, ENDS[1]]];
  // the closed state is hidden within this outline: the library, and the passage as far as the thin wall, but not the glass at its ends
  const [p, q] = PORTALS.map((e) => { const [[x, y], [i, j]] = e, l = hypot(i - x, j - y), d = [(j - y) / l * -.3, (i - x) / l * .3]; return e.map(([a, c]) => own(a + d[0], c + d[1])); });
  b.gate = [p[0], p[1], ...Array.from({ length: BAYS - FIRST - 1 }, (_, i) => own(...arc(IN + 1.6, FIRST + 1 + i))), q[0], q[1], ...ring.slice(1, 28)];
  b.level = (u, v, z) => { if (v < -22 || v > 56 || u < -17 || u > 78 || z < LEVELS[0] - .5) return -1; for (let k = 5; k >= 0; k--) if (z > LEVELS[k] - 1) return v < -.2 ? (u > -5 && u < 66 && !k ? 0 : -1) : k; return -1; };

  // --- escalators: two side by side on every level, the next pair beside them the other way round
  const bands = [[11.6, 13.0, 13.2, 14.6], [15.3, 16.7, 16.9, 18.3]], holes = LEVELS.map(() => []);
  for (let k = 0; k < 6; k++) { const L = (LEVELS[k + 1] - LEVELS[k]) / Math.tan(PI / 6), [v0, v1, v2, v3] = bands[k % 2], [a, e] = k % 2 ? [33, 33 - L] : [24, 24 + L], st = { step, side: chrome, glass: clear, belt: rubber }, h = b.escalator(k, a, e, v0, v1, st); b.escalator(k, a, e, v2, v3, { ...st, down: true }); const u = h[0][0]; holes[k + 1].push([[u, v0 - .05], [e, v0 - .05], [e, v3 + .05], [u, v3 + .05]]); b.rail(k + 1, [[e, v0 - .07], [u, v0 - .07], [u, v3 + .07], [e, v3 + .07]], rail); }

  // --- the floors
  for (let k = 0; k < 6; k++) {
    const open = k ? wells.map(([a, c]) => well(a, c)) : []; b.deck(k, outline, [...holes[k], ...open], { top: k === 3 ? quiet : carpet, ceiling: k ? sky : null, edge: pale }); if (k) for (const o of open) b.rail(k, [...o, o[0]].map(([u, v], i) => [u, v]), { ...rail, posts: 2.2 }); await rest();
  }
  for (let k = 0; k < 6; k++) { walls(b, k, ring); await rest(); galleries(b, k); columns(b, k); core(b, k); signs(b, k); await rest(); LAYOUT[k](b, k); await rest(); }
  top(b, holes[6]); await rest(); passage(b);
  // a walk from the street through every floor to both terraces, which the tests follow
  b.walk = [[-15.6, 3.6], [-10.4, -1.2], [-2.5, -6.6], [5, -2.4], [27.5, -2.4], [27.5, 3, 0], [22, 8.4, 0], [22, 12.3, 0], [34.5, 12.3, 1], [35.2, 16, 1], [22.4, 16, 2], [21.6, 12.3, 2], [34.5, 12.3, 3], [35.2, 16, 3], [22.4, 16, 4], [21.6, 12.3, 4], [34.5, 12.3, 5], [35.2, 16, 5], [22.4, 16, 6], [2, 20.2, 6], [-3, 20.2, 6], [2, 20.2, 6], [20, 20.4, 6], [41, 20.6, 6], [58, 20.3, 6], [64, 20.3, 6]];
  return b;
}

// the glass wall to the passage, the inner side of the curved wall with its tall windows, and the short walls between them
function walls(b, k, ring) {
  const S = b.k[k], F = S.F, z = LEVELS[k], up = LEVELS[k + 1] - z, n = 24, w = LONG / n, doors = k ? [] : [10, 11, 12, 13];
  if (!b.bare) {
    for (let i = 0; i < n; i++) if (!doors.includes(i)) b.pane(k, i * w, 0, i * w + w, 0, k ? .1 : 0, up - .85, clear); for (let i = 0; i <= n; i++) if (![11, 13].includes(i) || k) S.box(i * w - .025, -.03, 0, i * w + .025, .10, up - .85, steel);
    S.box(0, -.14, up - .85, LONG, .16, up + .06, pale).box(0, -.02, 1.02, k ? LONG : 10 * w, .06, 1.08, tube); if (!k) S.box(14 * w, -.02, 1.02, LONG, .06, 1.08, tube).box(10 * w, -.1, 2.75, 14 * w, .1, 2.95, steel);
  }
  if (k) b.stop(k, 0, 0, LONG, 0, 3); else { b.stop(0, 0, 0, 10 * w, 0).stop(0, 14 * w, 0, LONG, 0).door(0, 10 * w, 0, 14 * w, 0); for (const i of [10, 12, 14]) b.solid(0, i * w - .06, -.06, i * w + .06, .1); b.pane(0, 10 * w, 0, 14 * w, 0, 2.95, up - .85, clear); for (const [i, d] of [[10, 1], [12, -1], [12, 1], [14, -1]]) { b.pane(0, i * w + d * .05, 0, i * w + d * .12, 1.2, .05, 2.7, clear); S.box(i * w + d * .04, 0, .02, i * w + d * .10, 1.2, .14, steel).box(i * w + d * .04, 1.16, .02, i * w + d * .10, 1.2, 2.7, steel); } }
  for (const l of [[[LONG, .1], [65, .35], ring[1]], [ring[27], [-3.6, .35], [0, .1]]]) for (let i = 1; i < l.length; i++) { F.rect(frameOf(b, k, l[i], l[i - 1]), 0, z, hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]), z + up, 0, stone); b.stop(k, ...l[i - 1], ...l[i]); }
  for (let i = 1; i < 28; i++) {
    const f = frameOf(b, k, ring[i + 1] || ring[i], ring[i]); if (i === 27) break; b.stop(k, ...ring[i], ...ring[i + 1]); if (b.bare) continue; const l = f.l, x0 = 1.24, x1 = l - 1.24, base = [27.5, 36.8, 46.1][k >> 1], lo = k ? base + .35 : sill(i), hi = base + 7.25, y0 = max(z, lo), y1 = min(z + up, hi);
    F.rect(f, 0, z, x0, z + up, 0, stone).rect(f, x1, z, l, z + up, 0, stone); if (y0 > z) F.rect(f, x0, z, x1, y0, 0, stone); if (y1 < z + up) F.rect(f, x0, y1, x1, z + up, 0, stone); F.quad(f(x0, y0, 0), f(x0, y0, -.4), f(x0, y1, -.4), f(x0, y1, 0), stone).quad(f(x1, y0, -.4), f(x1, y0, 0), f(x1, y1, 0), f(x1, y1, -.4), stone); if (y0 > z) F.quad(f(x0, y0, 0), f(x1, y0, 0), f(x1, y0, -.4), f(x0, y0, -.4), pale); b.G.quad(f(x0, y0, -.38), f(x1, y0, -.38), f(x1, y1, -.38), f(x0, y1, -.38), clear);
  }
}
const frameOf = (b, k, p, q) => b.k[k].frame(p, q);

// the reading galleries: square piers along the light well, a desk at every window
function galleries(b, k) {
  const S = b.k[k], up = LEVELS[k + 1] - LEVELS[k];
  for (let i = 2; i < 27; i++) {
    const [u, v] = own(...oval(RING[i], -GALLERY + .02)); if (v > SIDE && u > ENDS[0] - 1 && u < ENDS[1] + 1) { const [x, y] = own(...oval(RING[i], -GALLERY - .9)), a = atan2(y - v, x - u), m = [(u + x) / 2 + cos(a) * .02, (v + y) / 2 + sin(a) * .02]; if (!b.bare) { const g = new THREE.BoxGeometry(.9, up + (k % 2 ? 0 : 0), .82); S.put(g, stone, ...m, up / 2, a); } corners(b, k, m, a, .46, .42); }
    if (i > 25) continue; const [p, q] = [RING[i], RING[i + 1]], m = (p + q) / 2, c = own(...oval(m, -2.0)), o = own(...oval(m, -1.2)), a = atan2(o[1] - c[1], o[0] - c[0]), busy = v < 7 || (k === 0 && (i > 21 || i < 5)); if (busy) continue;
    for (const s of [-.62, .62]) { const at = [c[0] - sin(a) * s, c[1] + cos(a) * s], back = [at[0] - cos(a) * .62, at[1] - sin(a) * .62]; b.put(k, 'desk', desk, ...at, a).put(k, 'chair', chair, ...back, a + (rnd(i, k, s) - .5) * .5); const t = b.seat(k, ...back, .47, a, [back[0] - cos(a) * .75, back[1] - sin(a) * .75]); corners(b, k, [at[0] + cos(a) * .12, at[1] + sin(a) * .12], a, .24, .55); if (rnd(i, k, s, 4) < .30) sitter(b, k, ...back, a, t, i * 7 + k); }
  }
}
const corners = (b, k, [u, v], a, x, y) => { const c = cos(a), s = sin(a), p = [[-x, -y], [x, -y], [x, y], [-x, y]].map(([i, j]) => [u + c * i - s * j, v + s * i + c * j]); p.forEach((q, i) => b.stop(k, ...q, ...p[(i + 1) % 4], 1)); };
const sitter = (b, k, u, v, way, seat, id) => b.person({ k, u, v, way, seat, high: .47, clip: ['sit', 'sitPhone', 'sit', 'sit'][id % 4], hours: OPEN });

// --- what stands on every floor
const COLUMNS = [0, 1, 2, 3, 4, 5, 6].map((i) => 4.4 + i * 8.73), ROWS = [2.95, 10.2, 19.45, 27.05, 35.1];
function columns(b, k) { const S = b.k[k], h = LEVELS[k + 1] - LEVELS[k] - SLAB; for (const u of COLUMNS) for (const v of ROWS) { S.drum(u, v, 0, h, .52, .52, green, 18).drum(u, v, 0, .12, .56, .56, black, 18); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI, e = a + PI / 3; b.stop(k, u + cos(a) * .5, v + sin(a) * .5, u + cos(e) * .5, v + sin(e) * .5); } } }
// lifts and washrooms
const CORE = [44.6, 11.4, 53.4, 18.3];
function core(b, k) {
  const [u0, v0, u1, v1] = CORE, h = LEVELS[k + 1] - LEVELS[k] - SLAB, S = b.k[k]; S.box(u0, v0, 0, u1, v1, h, plaster); b.solid(k, ...CORE); for (const v of [13, 15, 17]) b.put(k, 'lift', lift, u0 - .03, v - .15, PI); S.box(u0 - .02, v0, h - .5, u0 - .01, v1, h - .42, wood);
  b.words(k, 'ELEVATORS', u0 - .06, 14.85, 2.62, .2, PI, black); b.words(k, 'WASHROOMS', 49, v0 - .05, 2.4, .2, -ALONG, black); if (!b.bare) for (const u of [47.2, 50.8]) S.box(u - .5, v0 - .04, 0, u + .5, v0, 2.15, dark).box(u + .32, v0 - .09, 1, u + .40, v0 - .04, 1.12, chrome);
}
const NAMES = [
  ['LEVEL 2', 'FICTION   NEW BOOKS   HOLDS', 'MULTILINGUAL   CHILDREN'], ['LEVEL 3', 'TEENS   COMPUTERS   INSPIRATION LAB', 'PHILOSOPHY   RELIGION   000 - 329'], ['LEVEL 4', 'BUSINESS   LAW   LANGUAGES   HEALTH', 'COOKING   GARDENING   330 - 699'],
  ['LEVEL 5', 'ARTS   DESIGN   PHOTOGRAPHY 700 - 779', 'NEWSPAPERS   MAGAZINES   QUIET FLOOR'], ['LEVEL 6', 'MUSIC   FILM   SPORTS   LITERATURE', 'TRAVEL   HISTORY   MAPS   780 - 999'], ['LEVEL 7', 'SPECIAL COLLECTIONS', 'HISTORY OF THE CITY AND THE PROVINCE'],
];
function hang(b, k, text, u, v, way, size = .2, h = 2.75) { if (b.bare) return; const S = b.k[k], n = [].concat(text), wide = max(...n.map((t) => t.length)) * size * .82 + .4, tall = n.length * size * 1.75 + .12, c = cos(way + ALONG), s = sin(way + ALONG), g = new THREE.BoxGeometry(.06, tall, wide); S.put(g, black, u, v, h + tall / 2, way); for (const e of [-.4, .4]) S.rod([u + c * wide * e, v + s * wide * e, h + tall], [u + c * wide * e, v + s * wide * e, S.head], .01, chrome, 3); for (const d of [0, PI]) n.forEach((t, i) => b.words(k, t, u + cos(way + d) * .035, v + sin(way + d) * .035, h + tall - (i + 1) * size * 1.7, size, way + d, white, .9)); }
function signs(b, k) { const u = k % 2 ? 24 : 34.6; hang(b, k, NAMES[k], k ? (k % 2 ? 34.6 : 22.6) : 30.6, k ? 13.1 + (k % 2 ? 0 : 3.7) : 7.4, k ? (k % 2 ? 0 : PI) : -ALONG, .2, 2.7); }

// a block of shelves from u0 to u1, each run going from v0 to v1. A sign says what is in them
function stacks(b, k, u0, u1, v0, v1, words, { every = 1.78, low: L = false, keep = () => true } = {}) {
  const n = Math.floor((u1 - u0) / every), l = v1 - v0, m = (v0 + v1) / 2; for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0 - n * every) / 2 + i * every; if (!keep(u)) continue; b.put(k, L ? 'low' : 'shelf', L ? low : shelf, u, m, ALONG, 0, [l, 1, 1]); if (!L) b.put(k, 'end', end, u, v0 - .02, -ALONG).put(k, 'end', end, u, v1 + .02, ALONG); b.solid(k, u - .27, v0 - .04, u + .27, v1 + .04, 2); if (rnd(u, v0, k) < .12) b.person({ k, u: u + every / 2, v: v0 + l * (.2 + .6 * rnd(u, k)), way: rnd(k, u) < .5 ? 0 : PI, clip: 'stand', hours: OPEN }); }
  if (words) hang(b, k, words, (u0 + u1) / 2, v0 - .55, -ALONG, .16, 2.55);
}
// a table with chairs at its long sides (1 or 2 on each), its length along `way`
function study(b, k, u, v, way, id, each = 1, share = .4) {
  b.put(k, 'table', table, u, v, way); corners(b, k, [u, v], way, .74, .45); const c = cos(way), s = sin(way); for (const d of [-1, 1]) for (let i = 0; i < each; i++) { const x = each > 1 ? (i - .5) * .74 : (rnd(id, d) - .5) * .3, y = d * .70, p = [u + c * x - s * y, v + s * x + c * y], a = way - d * ALONG, q = [u + c * x - s * y * 2.0, v + s * x + c * y * 2.0]; b.put(k, 'chair', chair, ...p, a + (rnd(id, d, i) - .5) * .35); const t = b.seat(k, ...p, .47, a, q); if (rnd(id, d, i, 5) < share) sitter(b, k, ...p, a, t, id * 3 + d + i + 9); }
}
// the row of tables along the glass, one at every second pane
function window_(b, k, skip = () => false) { for (let i = 0; i < 20; i++) { const u = 1.9 + i * 3.03; if (skip(u) || COLUMNS.some((c) => Math.abs(c - u) < .1)) continue; study(b, k, u, 1.22, ALONG, i + k * 31, 1, .45); } }
// where somebody helps you: a counter with two screens
function help(b, k, u, v, way, words) { if (!b.bare) { const S = b.k[k], g = (x, y, h, w, d, t, st) => { const q = new THREE.BoxGeometry(d, t, w), c = cos(way), s = sin(way); S.put(q, st, u + c * y - s * x, v + s * y + c * x, h + t / 2, way); }; g(0, .3, 0, 3.4, .1, 1.05, wood); g(0, 0, 1.05, 3.6, .75, .045, dark); for (const x of [-1.65, 1.65]) g(x, -.05, 0, .1, .7, 1.05, wood); for (const x of [-.8, .8]) b.put(k, 'computer', computer, u - sin(way) * x + cos(way) * .06, v + cos(way) * x + sin(way) * .06, way + PI, .34); b.words(k, words, u + cos(way) * .362, v + sin(way) * .362, .46, min(.34, 2.9 / (words.length * .82)), way, black); } corners(b, k, [u, v], way, .4, 1.8); b.person({ k, u: u - cos(way) * .75, v: v - sin(way) * .75, way, clip: 'stand', hours: OPEN, role: 'gather', top: '#2f5a66' }); }
function computers(b, k, u0, v, n, id) { for (let i = 0; i < n; i++) for (const d of [-1, 1]) { const u = u0 + i * 1.5, w = d * ALONG + PI; if (d < 0) { b.put(k, 'table', table, u, v, 0); corners(b, k, [u, v], 0, .74, .45); } b.put(k, 'computer', computer, u, v + d * .24, -d * ALONG); const p = [u, v + d * .72], t = b.seat(k, ...p, .47, -d * ALONG, [u, v + d * 1.45]); b.put(k, 'chair', chair, ...p, -d * ALONG + (rnd(id, i, d) - .5) * .4); if (rnd(id, i, d, 3) < .5) sitter(b, k, ...p, -d * ALONG, t, 4 * i); } }
function sofas(b, k, u, v, n, c = 0) { for (let i = 0; i < n; i++) for (const d of [-1, 1]) { const p = [u + i * 1.15, v + d * .95], a = -d * ALONG, t = b.seat(k, ...p, .43, a, [p[0], p[1] - d * .75]); b.put(k, `sofa${(c + i) % 4}`, lounge(seat[(c + i) % 4]), ...p, a); corners(b, k, [p[0], p[1] + d * .12], a, .22, .36); if (rnd(u, i, d) < .4) sitter(b, k, ...p, a, t, i); } }

const LAYOUT = [
  // level 2: in through the doors, past the desk; new books on the right, holds on the left, stories behind the escalators
  (b, k) => {
    help(b, k, 38.6, 7.2, -ALONG, 'INFORMATION'); for (const u of [17, 18.6, 20.2, 21.8]) { b.put(k, 'check', (q) => { q.box(.5, .95, .75, wood, 0, .475, 0).box(.52, .04, .8, dark, 0, .97, 0).box(.04, .4, .5, black, .12, 1.28, 0).box(.006, .34, .44, screen, .097, 1.28, 0); }, u, 6.6, ALONG); b.solid(k, u - .4, 6.3, u + .4, 6.9, 1); } hang(b, k, 'CHECK OUT', 19.4, 6.6, -ALONG);
    stacks(b, k, 1.4, 14.5, 5.2, 8.8, 'NEW BOOKS', { low: true, every: 2.1 }); stacks(b, k, 45, 60, 5.0, 8.9, 'HOLDS'); stacks(b, k, 1.4, 19, 21, 26, 'FICTION'); stacks(b, k, 1.4, 19, 28.4, 34, 'MYSTERY   FANTASY'); stacks(b, k, 42, 60, 21, 26, 'MULTILINGUAL'); stacks(b, k, 42, 60, 28.4, 34, 'GRAPHIC NOVELS   LARGE PRINT'); stacks(b, k, 21, 40, 28.4, 34, 'FICTION');
    for (let i = 0; i < 4; i++) study(b, k, 23.4 + i * 4.6, 23.4, 0, 60 + i, 2); window_(b, k, (u) => u > 22 && u < 39); sofas(b, k, 4.4, 14.8, 5, 1); children(b, k); for (let i = 0; i < 6; i++) study(b, k, 9 + i * 8, 42.5 - Math.abs(i - 2.5) * .3, ALONG, 80 + i, 2); for (const [u, v] of [[24, 3], [41.6, 3.4], [21.3, 9.5]]) { b.put(k, 'plant', plant, u, v); b.solid(k, u - .22, v - .22, u + .22, v + .22, .6); } b.put(k, 'trolley', trolley, 42.8, 6.4, ALONG); b.solid(k, 42.5, 5.9, 43.1, 6.9, 1);
    for (let i = 0; i < 4; i++) study(b, k, 66.5 + (i & 1) * 3.4, 14 + i * 3.2, 0, 130 + i, 2);
  },
  // level 3: computers, teens and the media lab
  (b, k) => { help(b, k, 38.6, 8.2, PI, 'HELP'); window_(b, k); computers(b, k, 3, 6.6, 9, 1); computers(b, k, 20.5, 6.6, 9, 2); computers(b, k, 3, 14.8, 9, 3); stacks(b, k, 1.4, 27, 21, 26, '000 - 199   COMPUTING   PHILOSOPHY'); stacks(b, k, 1.4, 27, 28.4, 34, '200 - 294   RELIGION'); stacks(b, k, 28.6, 42, 28.4, 34, '294 - 329   SOCIETY'); studios(b, k); sofas(b, k, -8, 22, 4, 0); hang(b, k, 'TEENS', -4, 14, 0, .3); stacks(b, k, -9, -1, 27.5, 31, null, { low: true, every: 2.2 }); ends(b, k, 1); },
  // level 4
  (b, k) => { help(b, k, 15.6, 16.8, PI, 'HELP'); window_(b, k); stacks(b, k, 1.4, 27, 4.6, 8.9, '330 - 341   ECONOMICS'); stacks(b, k, 29, 60, 4.6, 8.9, '341 - 399   LAW   SOCIAL ISSUES'); stacks(b, k, 1.4, 30, 21, 26, '400 - 599   LANGUAGES   SCIENCE'); stacks(b, k, 31.6, 60, 21, 26, '600 - 629   HEALTH   ENGINEERING'); stacks(b, k, 1.4, 30, 28.4, 34, '630 - 649   GARDENING   COOKING'); stacks(b, k, 31.6, 60, 28.4, 34, '650 - 699   BUSINESS   BUILDING'); sofas(b, k, 4, 14.8, 6, 2); ends(b, k, 2); },
  // level 5: the quiet floor, with newspapers
  (b, k) => { help(b, k, 38.6, 8.2, PI, 'HELP'); window_(b, k); stacks(b, k, 1.4, 27, 21, 26, '700 - 729   ARTS   ARCHITECTURE'); stacks(b, k, 1.4, 27, 28.4, 34, '730 - 749   DESIGN   CRAFTS'); stacks(b, k, 28.6, 60, 28.4, 34, '750 - 779   PAINTING   PHOTOGRAPHY'); stacks(b, k, 28.6, 60, 21, 26, 'MAGAZINES'); hang(b, k, 'NEWSPAPERS', 11, 5, -ALONG); for (let i = 0; i < 3; i++) sofas(b, k, 2 + i * 7, 7.2, 4, i); for (let i = 0; i < 4; i++) study(b, k, 4 + i * 4.4, 14.8, 0, 210 + i, 2, .5); ends(b, k, 3); },
  // level 6
  (b, k) => { help(b, k, 15.6, 16.8, PI, 'HELP'); window_(b, k); stacks(b, k, 1.4, 27, 4.6, 8.9, 'MUSIC   FILMS'); stacks(b, k, 29, 60, 4.6, 8.9, '780 - 799   PERFORMING ARTS   SPORTS'); stacks(b, k, 1.4, 30, 21, 26, '800 - 827   LITERATURE'); stacks(b, k, 31.6, 60, 21, 26, '827 - 917   TRAVEL'); stacks(b, k, 1.4, 30, 28.4, 34, '917 - 952   HISTORY'); stacks(b, k, 31.6, 60, 28.4, 34, '952 - 999   HISTORY'); for (let i = 0; i < 4; i++) study(b, k, 2.2 + i * 3.6, 14.8, 0, 260 + i, 2); hang(b, k, 'MAPS', 10, 12.4, -ALONG); ends(b, k, 4); },
  // level 7: special collections. The rest belongs to the staff, behind a wall
  (b, k) => { const S = b.k[k], h = S.head; S.box(0, 20.6, 0, 42, 20.75, h, plaster); b.stop(k, -14, 20.68, 42, 20.68).stop(k, 42, 20.68, 42, SIDE); S.box(41.9, 20.6, 0, 42.05, SIDE - .1, h, plaster).box(-14.5, 20.6, 0, 0, 20.75, h, plaster); help(b, k, 38.6, 8.2, PI, 'SPECIAL COLLECTIONS'); window_(b, k); stacks(b, k, 1.4, 20, 4.6, 8.9, 'RARE BOOKS'); for (let i = 0; i < 4; i++) study(b, k, 4 + i * 4.3, 14.8, 0, 300 + i, 2, .25); stacks(b, k, 43.6, 60, 21, 26, 'DIRECTORIES'); stacks(b, k, 43.6, 60, 28.4, 34, 'MICROFILM'); cabinets(b, k); for (let i = 0; i < 4; i++) study(b, k, 66 + (i & 1) * 3.2, 14 + i * 3.4, 0, 310 + i, 2, .2); },
];
// the wide rooms at both ends, inside the curve
function ends(b, k, id) { for (let i = 0; i < 3; i++) { study(b, k, -8 + (i & 1) * 3.2, 14.6 + i * 3.1 - (k === 1 ? 5 : 0), ALONG, id * 40 + i, 2); study(b, k, 66 + (i & 1) * 3.2, 15 + i * 4.2, 0, id * 40 + 10 + i, 2); } for (const [u, v] of [[-2.6, 8.2], [63.6, 8.4], [63.4, 33]]) { b.put(k, 'plant', plant, u, v); b.solid(k, u - .22, v - .22, u + .22, v + .22, .6); } }
function children(b, k) { const S = b.k[k]; for (const [u, v, r, c] of [[-6, 17, 3, '#c9a13f'], [-5.2, 23.4, 2.4, '#4f8a8f'], [-9.4, 21, 1.6, '#b4513b']]) S.drum(u, v, 0, .02 + r * .002, r, r, { c, r: .97, finish: OWN.carpet }, 28); stacks(b, k, -8.5, -1.5, 26.8, 29.6, null, { low: true, every: 2.3 }); stacks(b, k, -7, -1.5, 9.4, 12, null, { low: true, every: 2.3 }); for (let i = 0; i < 5; i++) { const a = i * 1.26, p = [-6 + cos(a) * 1.7, 17 + sin(a) * 1.7]; b.put(k, `stool${i % 4}`, (q) => { q.cyl(.2, .22, .34, 14, seat[i % 4], 0, .17, 0); }, ...p); b.solid(k, p[0] - .14, p[1] - .14, p[0] + .14, p[1] + .14, .4); } hang(b, k, 'CHILDREN', -1.2, 19, 0, .3); }
// small rooms of glass, for recording
function studios(b, k) { const S = b.k[k], h = S.head; hang(b, k, 'INSPIRATION LAB', 46, 20.2, -ALONG, .3); for (let i = 0; i < 3; i++) { const u0 = 44 + i * 5.4, u1 = u0 + 4.6, v0 = 22.4, v1 = 26.4; for (const [a, c, d, e, door] of [[u0, v0, u1, v0, 1], [u1, v0, u1, v1], [u1, v1, u0, v1], [u0, v1, u0, v0]]) { const m = door ? a + 1.1 : a; b.pane(k, m, c, d, e, .1, 2.6, clear).stop(k, m, c, d, e, 2.7); S.rod([m, c, 2.62], [d, e, 2.62], .04, steel, 4).rod([d, e, 0], [d, e, 2.62], .04, steel, 4); if (door) S.rod([m, c, 0], [m, c, 2.62], .04, steel, 4).rod([a, c, 2.62], [m, c, 2.62], .04, steel, 4); } b.put(k, 'table', table, u0 + 2.9, v1 - .8, 0).put(k, 'computer', computer, u0 + 2.6, v1 - .66, ALONG).put(k, 'computer', computer, u0 + 3.2, v1 - .66, ALONG); corners(b, k, [u0 + 2.9, v1 - .8], 0, .74, .45); b.put(k, 'chair', chair, u0 + 2.9, v1 - 1.5, ALONG); b.seat(k, u0 + 2.9, v1 - 1.5, .47, ALONG, [u0 + 2.9, v1 - 2.3]); } stacks(b, k, 43.6, 60, 28.4, 34, null, { low: true, every: 2.3 }); }
// drawers with cards, as every library once had
function cabinets(b, k) { const S = b.k[k]; for (let i = 0; i < 5; i++) { const u = 22.6 + i * 1.3; b.put(k, 'cards', (q) => { q.box(.5, 1.35, 1.1, dark, 0, .72, 0); for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) q.box(.01, .14, .19, { c: '#8a5f3c', r: .4 }, .255, .22 + r * .175, -.42 + c * .21).box(.012, .035, .07, { c: '#c9b98d', r: .3, m: .5 }, .262, .22 + r * .175, -.42 + c * .21); }, u, 19.9, -ALONG); } b.solid(k, 22, 19.6, 28.4, 20.3); }

// level 8: a reading room and a lounge in the square block, with a terrace at both ends under the open arches
function top(b, holes) {
  const k = 6, S = b.k[k], h = S.head + SLAB - .4, W = [[.3, 4.95], [60.8, 5.5], [60.4, 35.7], [.3, 35.4]], line = RING.slice(1, 28).map((p) => own(...oval(p, -1.7))), paving = { c: '#a99c8c', r: .9, finish: FINISH.slabs }; b.deck(k, W, holes, { top: quiet, ceiling: sky, edge: pale }); if (!b.bare) { const p = [[.3, 5.3], [60.5, 5.3], [60.5, 35.5], [.3, 35.5]].map(([u, v]) => [...b.at(u, v), LEVELS[6] + h]); S.F.quad(p[3], p[2], p[1], p[0], sky); }
  for (const l of [[[.3, 1.4], [LONG, 1.4], [64, 1.8], ...line, [-4, 2.4]]]) b.floors.push({ poly: l.map((p) => b.at(...p)), z: LEVELS[6] - .03, up: 0, holes: [well().map((p) => b.at(...p)), ...holes.map((o) => o.map((p) => b.at(...p)))] });
  // its own walls, with a door to each terrace
  const gap = [[1, 13.4, 17], [3, 13.4, 17]]; W.forEach((p, i) => { const q = W[(i + 1) % 4], d = gap.find((g) => g[0] === i), l = hypot(q[0] - p[0], q[1] - p[1]), at = (t) => [p[0] + (q[0] - p[0]) * t / l, p[1] + (q[1] - p[1]) * t / l]; if (!d) b.stop(k, ...p, ...q).pane(k, ...p, ...q, .35, 6.9, clear); else { b.stop(k, ...p, ...at(d[1])).stop(k, ...at(d[2]), ...q); for (const [e, f, h0] of [[0, d[1], .35], [d[2], l, .35], [d[1], d[2], 2.6]]) b.pane(k, ...at(e), ...at(f), h0, 6.9, clear); if (!b.bare) { S.rod([...at(d[1]), 0], [...at(d[1]), 2.6], .05, steel, 4).rod([...at(d[2]), 0], [...at(d[2]), 2.6], .05, steel, 4).rod([...at(d[1]), 2.6], [...at(d[2]), 2.6], .05, steel, 4); for (const [t, w] of [[d[1], 1], [d[2], -1]]) { const [u, v] = at(t), o = i === 1 ? 1.5 : -1.5; b.pane(k, u, v, u + o, v, .05, 2.5, clear).stop(k, u, v, u + o, v); S.rod([u + o, v, 0], [u + o, v, 2.5], .03, steel, 4).rod([u, v, 2.5], [u + o, v, 2.5], .03, steel, 4).rod([u, v, .06], [u + o, v, .06], .03, steel, 4); } } } });
  const m = [...well(), well()[0]]; for (let i = 1; i < m.length; i++) b.stop(k, ...m[i - 1], ...m[i], 1); b.rail(k, [[-4, 1.7], [0, .9], [LONG, .9], [64.5, 1.4]], rail); for (let i = 1; i < line.length; i++) b.stop(k, ...line[i - 1], ...line[i], 1.2);
  for (const u of COLUMNS) for (const v of [10.2, 19.45, 27.05]) { S.drum(u, v, 0, h, .4, .4, plaster, 16); b.solid(k, u - .3, v - .3, u + .3, v + .3); }
  hang(b, k, ['LEVEL 8', 'READING ROOM   LOUNGE   TERRACES'], 22.4, 16.8, PI, .2, 2.4); for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) study(b, k, 4 + i * 3.4, 23.2 + j * 7.8, 0, 400 + i * 2 + j, 2, .35); sofas(b, k, 4, 8.2, 5, 0); sofas(b, k, 12, 8.2, 5, 2); for (let i = 0; i < 5; i++) study(b, k, 46 + i * 3, 8.4, ALONG, 430 + i, 2, .4); stacks(b, k, 44, 58, 29, 32, null, { low: true, every: 3.5 }); for (const [u, v] of [[2, 11], [2, 32], [58, 11], [58, 33], [40, 7]]) { b.put(k, 'plant', plant, u, v); b.solid(k, u - .22, v - .22, u + .22, v + .22, .6); }
  for (const [u, v, w] of [[-6, 14, ALONG], [-8, 22, ALONG], [66, 14, ALONG], [68, 24, ALONG]]) { b.put(k, 'terrace', table, u, v, w); corners(b, k, [u, v], w, .74, .45); for (const d of [-1, 1]) { const p = [u + d * .75, v], a = d > 0 ? PI : 0; b.put(k, 'out', chair, ...p, a); b.seat(k, ...p, .47, a, [u + d * 1.5, v]); } }
}
