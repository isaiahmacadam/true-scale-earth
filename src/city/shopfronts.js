// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Builds shop fronts from shops.bin: a shell that is always drawn (piers, glass, door, sign band, awning) and fine parts for close by
// (window bars, lamps, hanging sign, board on the sidewalk, tables). Runs in the tile worker, without three.js. A front lies in the
// frame (u, z, d): metres along the wall, height above the sea, metres out of the wall (negative is inwards).
// The look comes from the name, so every shop of a chain looks the same.
import { ENTRIES, entryDetail, entryShell } from './entries.js';

export const TYPES = ['cafe', 'food', 'quick', 'bar', 'sweets', 'fashion', 'shoes', 'beauty', 'salon', 'optical', 'jewel', 'grocery', 'conv', 'pharmacy', 'liquor', 'smoke', 'phone', 'bank', 'home', 'sport', 'books', 'gifts', 'flowers', 'clinic', 'gym', 'club', 'service', 'office', 'car', 'gallery', 'vacant', ...ENTRIES];      // must match pipeline/11_shops.py, and from `lobby` on 19_street.py
export const isShop = (type) => type < TYPES.length - ENTRIES.length;
// typical opening hours of each type, not the shop's own; past 24 is after midnight
export const FONTS = ['bold', 'heavy', 'narrow', 'italic', 'serif', 'smallcaps', 'plain', 'black', 'fine'];      // lettering of the signs, see FONTS in src/world/shops.js
const HOURS = { cafe: [7, 19], food: [11.5, 22.5], quick: [10.5, 24], bar: [15, 26], sweets: [9, 21], grocery: [8, 22], conv: [0, 24], pharmacy: [9, 21], liquor: [10, 23], smoke: [10, 23], bank: [9.5, 17], clinic: [8.5, 17.5], office: [8.5, 17], gym: [6, 22], club: [19, 27], salon: [10, 19.5], car: [8, 18], vacant: [0, 0], lobby: [6, 23], hotel: [0, 24], home: [0, 24], service: [8, 18], garage: [0, 24], default: [10, 20] };
export const hours = (type) => HOURS[TYPES[type]] || HOURS.default;
export const LOC = 500, FIELDS = 8, ALWAYS = 128;                                // numbers per shop in `rec`: type, name, line below it, sidewalk in 10 cm, house number (negative: the side windows of a corner shop), tile column and row, building. ALWAYS is added to the type of a shop that never closes
const M = { paint: 0, glass: 1, cloth: 2, wood: 3, lamp: 4, tiles: 5, paper: 6, metal: 7, goods: 8, dark: 9 }, FOOD = new Set(['cafe', 'food', 'quick', 'bar', 'sweets']), AWNING = { cafe: .7, food: .6, quick: .3, bar: .35, sweets: .75, flowers: .9, grocery: .6, gifts: .4, salon: .3, books: .4, jewel: .35, service: .3 };
const DARK = [[28, 29, 31], [22, 38, 34], [34, 26, 24], [24, 32, 48], [50, 24, 26], [40, 40, 42]], PALE = [[226, 222, 212], [205, 208, 206], [214, 200, 178]], BRIGHT = [[176, 44, 38], [22, 92, 78], [186, 104, 18], [30, 72, 128], [164, 62, 40], [88, 58, 110], [40, 110, 60], [164, 46, 78]], WOOD = [[120, 80, 48], [92, 60, 38], [150, 112, 72]];
const rnd = (...k) => { let h = 7; for (const v of k) h = Math.imul(h ^ (v * 7919 | 0), 1540483477) ^ h >>> 13; h = Math.imul(h ^ h >>> 15, 1540483477); return (h >>> 0) / 4294967296; };
const word = (t) => { let h = 3; for (let i = 0; i < t.length; i++) h = Math.imul(h, 31) + t.charCodeAt(i) | 0; return Math.abs(h) % 9973; }, of = (l, r) => l[Math.min(l.length - 1, r * l.length | 0)];

class Mesh {
  constructor() { this.p = []; this.n = []; this.l = []; this.k = []; this.c = []; this.i = []; this.text = []; }
  // the frame of one front: `a` its left end seen from the street, `t` along the wall, `o` out of it
  on(f, seed) { this.f = f; this.seed = seed; return this; }
  at([u, z, d]) { const { a, t, o } = this.f; return [a[0] + t[0] * u + o[0] * d, z, -(a[1] + t[1] * u + o[1] * d)]; }
  // four corners, counter-clockwise from where they are seen; `loc` is where they lie in the room behind, for glass
  quad(A, B, C, D, m, col, back = false) {
    const P = [A, B, C, D].map((q) => this.at(q)), [a, b, , d] = P, x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let N = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; const l = Math.hypot(...N); if (l < 1e-7) return this;
    for (const s of back ? [1, -1] : [1]) { const k = this.p.length / 3; P.forEach((q, i) => { const e = [A, B, C, D][i]; this.p.push(...q); this.n.push(...N.map((v) => v / l * s * 127), 0); this.l.push(e[0], e[1] - this.f.z, this.f.W, this.f.H); this.k.push(m, this.seed & 255, this.f.type + (this.f.own?.always ? ALWAYS : 0), this.f.no & 255); this.c.push(...col, 255); }); s > 0 ? this.i.push(k, k + 1, k + 2, k, k + 2, k + 3) : this.i.push(k, k + 2, k + 1, k, k + 3, k + 2); }
    return this;
  }
  rect(u0, z0, u1, z1, d, m, col) { return u1 - u0 < .004 || z1 - z0 < .004 ? this : this.quad([u0, z0, d], [u1, z0, d], [u1, z1, d], [u0, z1, d], m, col); }
  // a block between depths d0 (behind) and d1 (in front); `s` lists its sides: l, r, t, b for left, right, top and bottom, k for its back
  box(u0, z0, u1, z1, d0, d1, m, col, s = 'lrtb') {
    this.rect(u0, z0, u1, z1, d1, m, col); if (s.includes('l')) this.quad([u0, z0, d0], [u0, z0, d1], [u0, z1, d1], [u0, z1, d0], m, col); if (s.includes('r')) this.quad([u1, z0, d1], [u1, z0, d0], [u1, z1, d0], [u1, z1, d1], m, col);
    if (s.includes('t')) this.quad([u0, z1, d1], [u1, z1, d1], [u1, z1, d0], [u0, z1, d0], m, col); if (s.includes('b')) this.quad([u0, z0, d0], [u1, z0, d0], [u1, z0, d1], [u0, z0, d1], m, col); if (s.includes('k')) this.quad([u1, z0, d0], [u0, z0, d0], [u0, z1, d0], [u1, z1, d0], m, col); return this;
  }
  drum(u, d, z0, z1, r0, r1, n, m, col) { const c = (i, r, z) => [u + Math.cos(i / n * 6.2832) * r, z, d + Math.sin(i / n * 6.2832) * r]; for (let i = 0; i < n; i++) { this.quad(c(i + 1, r0, z0), c(i, r0, z0), c(i, r1, z1), c(i + 1, r1, z1), m, col); if (r1 > .01) this.quad([u, z1, d], c(i + 1, r1, z1), c(i, r1, z1), [u, z1, d], m, col); } return this; }
  // `more`: `space` between the letters in parts of their height, or `art`, a drawing in place of the text
  write(corners, say, col, glow, font, more) { this.text.push({ at: corners.flatMap((q) => this.at(q)), say, col, glow, font, ...more, type: this.f.type + (this.f.own?.always ? ALWAYS : 0) }); return this; }
  // Shells lie in memory by the hundred: their corners are whole numbers, `step` metres apart around `mid`. Places in the room behind come in steps of 1 / LOC m.
  done(small = false) {
    let mid = null, step = 1, pos; if (small) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; this.p.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); }); mid = lo.map((v, i) => (v + hi[i]) / 2); step = Math.max(...hi.map((v, i) => v - lo[i])) / 65000; pos = new Int16Array(this.p.length / 3 * 4); for (let i = 0; i < this.p.length; i++) pos[(i / 3 | 0) * 4 + i % 3] = Math.round((this.p[i] - mid[i % 3]) / step); } else pos = new Float32Array(this.p);
    return { pos, mid, step, nor: new Int8Array(this.n), loc: Int16Array.from(this.l, (v) => Math.round(v * LOC)), kind: new Uint8Array(this.k), tint: new Uint8Array(this.c), idx: this.p.length / 3 < 65536 ? new Uint16Array(this.i) : new Uint32Array(this.i), text: this.text };
  }
}

const HILL = .12;      // m that the sidewalk climbs along a front. The floor lies as high as its upper end, so from there on the door is there too, or people would face a step half a metre high
// f.back: the ground rises behind the wall. A door set back there would have grass on its floor, so it stands in the wall.
// Everything about a front that both of its meshes need, worked out once from the name, the type and the width.
export function plan(f) {
  const own = f.own || {}, t = TYPES[f.type], id = word(f.name || 'empty' + f.no), r = (k) => rnd(id, k), W = f.W, H = f.H, band = Math.min(1.05, Math.max(.5, H * .21)), dark = of(DARK, r(1)), pale = r(2) < .3, bright = t === 'quick' || t === 'conv' || t === 'phone' || t === 'pharmacy' || t === 'grocery' || t === 'liquor' ? r(3) < .85 : r(3) < .22;
  const board = own.board || (t === 'vacant' ? of(PALE, r(4)) : bright ? of(BRIGHT, r(4))  : pale ? of(PALE, r(4)) : dark), wood = !own.board && !bright && r(5) < .28 && FOOD.has(t), frame = own.frame || (pale ? [58, 56, 54] : wood ? of(WOOD, r(6)) : r(6) < .5 ? dark : [120, 122, 122]), ink = own.ink || ((board[0] + board[1] + board[2]) / 3 > 150 ? [34, 32, 30] : bright ? [250, 247, 238] : of([[246, 240, 226], [240, 214, 160], [250, 250, 250]], r(7)));
  const wide = W > 9 && ['fashion', 'shoes', 'grocery', 'pharmacy', 'bank', 'home', 'sport', 'club', 'beauty'].includes(t), pier = Math.min(.3, W * .045), door = f.side ? 0 : wide ? 1.9 : 1.02, deep = !f.side && !f.back && W > 5.2 && r(8) < .55 ? .95 : .16, side = Math.abs(f.tilt || 0) > HILL ? (f.tilt > 0 ? W - door - pier - .1 : pier + .1) : W < 5 ? (rnd(f.no, 2) < .5 ? .3 : W - door - .3) : wide || r(9) < .4 ? (W - door) / 2 : rnd(f.no, 3) < .5 ? W * .2 : W * .8 - door;
  const rise = t === 'quick' || t === 'phone' || t === 'fashion' ? .12 : r(10) < .5 ? .5 : .28, sz = f.top - .1 - band, head = Math.min(sz - .08, f.z + 3.7), awning = own.awning !== false && r(11) < (AWNING[t] ?? .12) && sz - f.high > 2.75 ? { z: Math.min(sz - .03, f.high + 3.3), out: Math.min(1.35, Math.max(.8, f.walk * .3)), drop: .5, cloth: bright ? board : of([...BRIGHT, ...DARK], r(12)), stripe: r(13) < .4 } : null;
  return { t, id, r, W, H, band, board, frame, ink, wood, door, deep, side: f.side ? W - pier : Math.max(.25, Math.min(W - door - .25, side)), wide, rise, sz, head, awning, pier, foot: f.low - .5, tile: r(14) < .3 };
}

function shell(m, f) {
  if (ENTRIES.includes(TYPES[f.type])) return entryShell(m, f, TYPES[f.type], rnd);
  const q = plan(f), { W, frame, board, sz, head, pier: e, rise, deep, side: s, door: w, foot } = q, z = f.z, m0 = q.wood ? M.wood : M.paint, base = q.tile ? M.tiles : m0, baseC = q.tile ? of([[40, 62, 60], [210, 206, 196], [52, 54, 60], [120, 46, 40]], q.r(15)) : frame, G = -.16, glass = q.t === 'vacant' ? M.paper : M.glass, tint = q.t === 'smoke' ? [110, 116, 120] : [250, 250, 250]; m.on(f, q.id);
  // piers at both ends, with the reveal behind them
  for (const [a, b, side] of [[0, e, 'r'], [W - e, W, 'l']]) m.box(a, foot, b, sz, G, .04, base, baseC, side);
  m.quad([0, foot, 0], [0, foot, .04], [0, sz, .04], [0, sz, 0], base, baseC).quad([W, foot, .04], [W, foot, 0], [W, sz, 0], [W, sz, .04], base, baseC);
  // window bases, sills and glass left and right of the door
  for (const [a, b] of [[e, s], [s + w, W - e]]) { if (b - a < .05) continue; m.rect(a, foot, b, z + rise, 0, base, baseC).quad([a, z + rise, 0], [b, z + rise, 0], [b, z + rise, G], [a, z + rise, G], M.metal, frame).rect(a, z + rise, b, head, G, glass, tint); }
  // the door in its recess: step, cheeks, ceiling, two leaves for wide shops and a pane above
  const D = -deep, dh = Math.min(z + 2.35, head - .12), leaf = q.t === 'vacant' ? M.paper : M.glass; if (w) { m.rect(s, foot, s + w, z, 0, M.paint, [96, 94, 90]).quad([s, z, 0], [s + w, z, 0], [s + w, z, D], [s, z, D], M.tiles, [92, 90, 88]);
  if (deep > .3) { m.quad([s, z, 0], [s, z, D], [s, head, D], [s, head, 0], M.glass, tint).quad([s + w, z, D], [s + w, z, 0], [s + w, head, 0], [s + w, head, D], M.glass, tint); for (const u of [s, s + w]) m.box(u - .03, z, u + .03, head, D, .01, M.metal, frame, ''); } else for (const u of [s, s + w]) m.box(u - .035, z, u + .035, head, G, -.02, m0, frame, 'lr');
  m.rect(s, z, s + w, dh, D, leaf, tint).rect(s, dh + .09, s + w, head, D, leaf, tint); m.box(s, dh, s + w, dh + .09, D, D + .06, m0, frame, 'tb'); }
  // head of the window, sign band and the moulding on top
  m.quad([0, head, G], [W, head, G], [W, head, 0], [0, head, 0], M.paint, frame).quad([s, head, D], [s + w, head, D], [s + w, head, G], [s, head, G], M.paint, frame).rect(e, head, W - e, sz, 0, m0, frame);
  m.box(0, sz, W, f.top - .1, 0, .13, q.wood && q.r(16) < .5 ? M.wood : M.paint, board).box(0, f.top - .1, W, f.top, 0, .2, M.paint, frame);
  const a = q.awning; if (a) {
    const u0 = .12, u1 = W - .12, zl = a.z - a.drop, c = a.cloth, k = M.cloth; m.seed = (q.id & 254) | +a.stripe;
    m.quad([u0, zl, a.out], [u1, zl, a.out], [u1, a.z, .05], [u0, a.z, .05], k, c, true).quad([u0, zl - .24, a.out], [u1, zl - .24, a.out], [u1, zl, a.out], [u0, zl, a.out], k, c, true); for (const u of [u0, u1]) m.quad([u, zl, a.out], [u, a.z, .05], [u, zl, .05], [u, zl, .05], k, c, true); m.seed = q.id;
  }
  return q;
}

function detail(m, f, say) {
  if (ENTRIES.includes(TYPES[f.type])) return entryDetail(m, f, TYPES[f.type], rnd);
  const q = plan(f), { W, frame, board, ink, sz, head, pier: e, rise, deep, side: s, door: w, r } = q, z = f.z, G = -.16, D = -deep, m0 = q.wood ? M.wood : M.metal, ground = (u, d) => f.ground(f.a[0] + f.t[0] * u + f.o[0] * d, f.a[1] + f.t[1] * u + f.o[1] * d); m.on(f, q.id);
  const bar = (u0, z0, u1, z1, d0, d1) => m.box(u0, z0, u1, z1, d0, d1, m0, frame, u1 - u0 > z1 - z0 ? 'tb' : 'lr');
  // `put` writes a line whose letters are `k` high around a middle, `draw` puts an emblem `h` high there; a poster on the inside of the glass: its paper and its lines in narrow letters, as large as fit
  const put = (t, u, y, k, d, col, glow, font, space = 0) => { const l = (say(t) + space * t.length) * k / 2, h = k / .74 / 2; m.write([[u - l, y - h, d], [u + l, y - h, d], [u + l, y + h, d], [u - l, y + h, d]], t, col, glow, font, { space }); };
  const draw = (art, h, at, glow) => { const w = h * art.wide / 200; m.write([[-w, -h / 2], [w, -h / 2], [w, h / 2], [-w, h / 2]].map(at), '', ink, glow, 0, { art }); };
  const panes = [], poster = (u, w, { paper, ink, text }) => { if (w < .4) return; const h = w * 1.36, a = u - w / 2, y = z + Math.max(rise + .16, 1.6 - h / 2), k = Math.min(h * .84 / text.length / 1.16, ...text.map((t) => w * 1.2 / say(t))); m.rect(a, y, a + w, y + h, G + .008, M.paint, paper); text.forEach((t, i) => put(t, u, y + h / 2 + ((text.length - 1) / 2 - i) * k * 1.16, k, G + .014, ink, 0, 2)); };
  // window bars, with a level one for the small panes at the top
  const top = r(20) < .55 && head - z > 2.9 ? head - .55 : 0; for (const [a, b] of [[e, s], [s + w, W - e]]) { const L = b - a; if (L < .3) continue; const n = Math.max(1, Math.round(L / (r(21) < .5 ? 1.3 : 2.1))); for (let i = 0; i <= n; i++) { const u = a + L * i / n; if (i) panes.push([u - L / n, u]); bar(Math.max(a, u - .025), z + rise, Math.min(b, u + .025), head, G, G + .055); } bar(a, z + rise, b, z + rise + .05, G, G + .06); bar(a, head - .06, b, head, G, G + .06); if (top) bar(a, top, b, top + .05, G, G + .055); }
  // leaves of the door, their handles, the plate at the foot
  const n = f.side ? 0 : q.wide ? 2 : 1, lw = w / n, dh = Math.min(z + 2.35, head - .12); for (let i = 0; i < n; i++) { const a = s + i * lw, b = a + lw; bar(a + .01, z + .02, a + .09, dh, D, D + .05); bar(b - .09, z + .02, b - .01, dh, D, D + .05); bar(a + .09, z + .02, b - .09, z + .24, D, D + .05); bar(a + .09, dh - .1, b - .09, dh, D, D + .05); const h = n > 1 ? (i ? a + .13 : b - .13) : b - .15; m.box(h - .014, z + .85, h + .014, z + 1.45, D + .07, D + .1, M.metal, [190, 190, 186], 'lrtbk'); }
  if (!f.name) { m.write([[W * .3, z + 1.3, G + .02], [W * .3 + 1.1, z + 1.3, G + .02], [W * .3 + 1.1, z + 1.72, G + .02], [W * .3, z + 1.72, G + .02]], 'FOR LEASE', [150, 30, 26], 0, 0); return; }
  // the name on the band, and what the shop sells in small letters on its glass
  const own = f.own, long = say(f.name), size = Math.min(q.band * .62, (W - .5) / long), half = size * long / 2, mid = r(22) < .75 ? W / 2 : Math.min(W / 2, half + .35), zc = sz + q.band * .5, font = 1 + (r(23) * 5 | 0), lit = r(24) < .7 ? 1 : 0;
  if (!own) m.write([[mid - half, zc - size / 2, .15], [mid + half, zc - size / 2, .15], [mid + half, zc + size / 2, .15], [mid - half, zc + size / 2, .15]], f.name, ink, lit, font);
  else {                                               // a sign of its own: emblem, name and the line below it, stripes if it has some, posters in the windows
    const { emblem: e2, stripes = [], space = 0 } = own, name = own.case === 'upper' ? f.name.toUpperCase() : own.case === 'lower' ? f.name.toLowerCase() : f.name, B = q.band * (stripes.length ? .74 : 1), eh = e2 ? B * .8 : 0, ew = e2 ? eh * e2.wide / 100 + B * .2 : 0, n = say(name) + space * name.length, k = Math.min(B * .48, (W - .5 - ew) / n), kl = Math.min(B * .21, (W - .5 - ew) / say(f.line)), wide = Math.max(k * n, kl * say(f.line)), u = (W + ew) / 2;
    stripes.forEach((c, i) => { const h = q.band * .26 / stripes.length, y = f.top - .1 - q.band * .03 - h * (i + 1); m.rect(.02, y + h * .12, W - .02, y + h, .136, M.paint, c); });
    if (e2) draw(e2, eh, ([x, y]) => [u - wide / 2 - B * .2 - eh * e2.wide / 200 + x, sz + B * .5 + y, .15], 3 + lit);
    put(name, u, sz + B * .64, k, .15, ink, lit, own.font ? FONTS.indexOf(own.font) : font, space); put(f.line, u, sz + B * .2, kl, .15, ink, lit, 6);
    panes.filter((p, i) => panes.length < 4 || i % 2 === 0).slice(0, own.few || 2 * own.posters.length).forEach(([a, b], i) => poster((a + b) / 2, Math.min(.74, b - a - .16), own.posters[(i + f.no) % own.posters.length]));
    if (own.cacti && w && f.walk > 2) for (const [i, u] of [s - .38, s + w + .38].entries()) { const g = ground(u, .36), h = .75 + .2 * i, c = [58, 98, 54]; m.drum(u, .36, g, g + .4, .15, .2, 8, M.paint, [168, 88, 58]).drum(u, .36, g + .4, g + .4 + h, .085, .075, 7, M.paint, c); for (const o of [-1, 1]) { const y = g + .62 + .14 * (o + i); m.box(u + Math.min(o * .07, o * .2), y, u + Math.max(o * .07, o * .2), y + .08, .32, .4, M.paint, c).drum(u + o * .2, .36, y, y + .3, .045, .04, 6, M.paint, c); } }
  }
  if (!own && f.line) { const [a, b] = s - e > W - e - s - w ? [e, s] : [s + w, W - e], L = b - a, c = (a + b) / 2, len = say(f.line), k = Math.min(.17, (L - .3) / len), h = k * len / 2; if (k > .05) m.write([[c - h, z + 1.5, G + .012], [c + h, z + 1.5, G + .012], [c + h, z + 1.5 + k, G + .012], [c - h, z + 1.5 + k, G + .012]], f.line, [238, 236, 228], 0, 6); }
  const oz = z + 1.62; if (w) m.write([[s + .14, oz, D + .012], [s + .52, oz, D + .012], [s + .52, oz + .13, D + .012], [s + .14, oz + .13, D + .012]], 'OPEN', [255, 70, 48], 2, 0);
  // lamps over the sign
  if (!lit) for (let i = 0, k = Math.max(2, Math.round(W / 2.2)); i < k; i++) { const u = W * (i + .5) / k, t = f.top + .02; m.box(u - .012, t, u + .012, t + .03, .1, .55, M.metal, [30, 30, 30]).box(u - .07, t - .06, u + .07, t + .03, .48, .64, M.metal, [30, 30, 30], 'lrt').quad([u - .06, t - .062, .49], [u + .06, t - .062, .49], [u + .06, t - .062, .63], [u - .06, t - .062, .63], M.lamp, [255, 226, 176]); }
  // a sign that hangs out over the sidewalk
  if (w && (r(25) < .5 || own?.emblem) && f.walk > 2 && !q.awning && sz - f.high > 2.75) { const u = s > W / 2 ? e + .1 : W - e - .1, o = .3, art = own?.emblem, h = art ? .62 : .5, L = art ? .5 * art.wide / 100 + .14 : Math.min(.95, .32 * long * .5 + .3), a = sz - .02 - h; m.box(u - .03, a, u + .03, a + h, o, o + L, M.paint, board, 'lrtbk').box(u - .012, a + h, u + .012, a + h + .025, 0, o + L, M.metal, [30, 30, 30], 'lrtb'); const k = Math.min(h * .5, (L - .12) / long), y = k * long / 2, c = o + L / 2, v = a + h / 2; for (const g of [1, -1]) if (art) draw(art, .5, ([x, y]) => [u + .036 * g, v + y, c - x * g], 3); else m.write([[u + .036 * g, v - k / 2, c - y * -g], [u + .036 * g, v - k / 2, c + y * -g], [u + .036 * g, v + k / 2, c + y * -g], [u + .036 * g, v + k / 2, c - y * -g]], f.name, ink, 0, font); }
  // menu beside the door
  if (w && !own && FOOD.has(q.t) && deep < .3 && s > e + .9) m.box(s - .62, z + 1.2, s - .2, z + 1.8, G, G + .1, M.wood, [70, 46, 30]).rect(s - .58, z + 1.24, s - .24, z + 1.76, G + .104, M.paper, [240, 236, 222]);
  const room = f.walk > 3.6; let from = s + w > W * .6 ? e + .3 : s + w + .4, to = s + w > W * .6 ? s - .4 : W - e - .3;
  if (room && (q.t === 'cafe' || q.t === 'food' || q.t === 'bar') && r(26) < .6 && to - from > 1.7) {      // small tables along the window
    const step = 1.75, k = Math.min(4, Math.floor((to - from) / step)), c = of([[40, 40, 42], [150, 60, 44], [60, 84, 70], [168, 128, 84]], r(27)); for (let i = 0; i < k; i++) { const u = from + step * (i + .5), g = ground(u, .75); m.drum(u, .72, g + .7, g + .73, .33, .33, 10, M.wood, [146, 108, 70]).drum(u, .72, g, g + .7, .03, .03, 5, M.metal, [40, 40, 42]).drum(u, .72, g, g + .03, .22, .2, 8, M.metal, [40, 40, 42]); for (const o of [-1, 1]) { const x = u + o * .6; m.box(x - .19, g + .43, x + .19, g + .46, .53, .91, M.wood, c, 'lrtbk'); m.box(x + o * .17 - .012, g + .46, x + o * .17 + .012, g + .84, .55, .89, M.wood, c, 'lrtk'); for (const [a, b] of [[-.16, .56], [.14, .56], [-.16, .87], [.14, .87]]) m.box(x + a, g, x + a + .02, g + .43, b, b + .02, M.metal, [40, 40, 42], 'lrk'); } }
  } else if (room && (q.t === 'flowers' || q.t === 'grocery') && to - from > 1.2) for (let u = from; u + 1 < to; u += 1.05) { const g = ground(u + .5, .45); m.box(u, g + .05, u + 1, g + .55, .06, .8, M.wood, [128, 96, 62], 'lr').quad([u, g + .55, .8], [u + 1, g + .55, .8], [u + 1, g + .95, .06], [u, g + .95, .06], M.goods, q.t === 'flowers' ? [255, 0, 0] : [0, 255, 0]); }
  if (room && w && ['cafe', 'quick', 'sweets', 'salon', 'food'].includes(q.t) && r(28) < .5) {                      // board on the sidewalk
    const u = s + w + .55 < W ? s + w + .5 : s - .5, d = 1.55, g = ground(u, d); for (const o of [-1, 1]) { const x = u + o * .2, A = [x, g, d + .27], B = [x, g, d - .27], C = [u + o * .03, g + .95, d - .27], E = [u + o * .03, g + .95, d + .27]; o > 0 ? m.quad(A, B, C, E, M.paint, [30, 32, 32], true) : m.quad(B, A, E, C, M.paint, [30, 32, 32], true); const P = (t, y) => { const b = o > 0 ? 1 : -1; return [u + o * (.2 - .17 * y / .95 + .008), g + y, d + .23 * t * -b]; }; const l = of(['TODAY: YES', 'COME ON IN', 'FRESH NOW', 'HELLO!', 'YOU MADE IT'], rnd(f.no, 5)); m.write([P(-1, .5), P(1, .5), P(1, .62), P(-1, .62)], l, [245, 240, 225], 0, 6); }
  }
}

// `fronts` come from the wall builder: a, t, o (left end, along, out), W, z (floor), low and high (sidewalk), top, H (top above floor), type, name, line, walk, no, `side` for the windows of a corner shop on its other street, which have no door, and `own` for a front with a sign and posters of its own (`front` in cities/<city>/shops.json)
// Close by, shell and fine parts come as one shape, so that a street costs no more draw calls than before.
export function buildShells(fronts) { const m = new Mesh(); for (const f of fronts) shell(m, f); return m.done(true); }
export function buildDetails(fronts) { const m = new Mesh(), say = (t) => { let n = 0; for (const c of t) n += /[ijl.,'!| ]/i.test(c) ? .34 : /[mwMW&]/.test(c) ? .88 : /[A-Z0-9]/.test(c) ? .68 : .56; return n + .1; }; for (const f of fronts) { shell(m, f); detail(m, f, say); } return m.done(); }
