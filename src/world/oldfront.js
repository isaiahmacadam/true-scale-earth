// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Old main-street buildings, drawn from a short description each: outline, heights, and how the front is put together.
// Knows nothing about any one city. The descriptions live in cities/<city>/models/*.json; docs/OLD-STREETS.md lists the words.
// 3D made with: Claude Opus 5.6
import { GLYPHS, LOW, TALL, read } from './lettering.js';
import { Front, frame, pick, rnd, len } from './front.js';
import { later } from './later.js';
import { FINISH } from './site.js';
import { hand, onWall, lunette, pane, trade, write } from './oldshops.js';

const styles = new Map();
const TEETH = .4;       // m from one small tooth under a cornice to the next, at least: nobody counts them from the street, and a long row costs thousands of triangles
export const st = (c, o = {}) => { const k = c + JSON.stringify(o); if (!styles.has(k)) styles.set(k, { c, r: .85, ...o }); return styles.get(k); };
const WALL = { brick: FINISH.brick, painted: FINISH.painted, stone: FINISH.rough, smooth: FINISH.concrete };
const below = (L) => L.gc ? { ...L, c: L.gc, fin: L.gfin || L.fin } : L;                 // a ground floor in its own colour and stone
const wallOf = (L) => st(L.c, { r: .9, finish: WALL[L.fin || 'brick'] });
// the first is a window with the light on after dark
const PANES = [st('#4a4236', { r: .1, m: .4, glow: .4 }), st('#5a676d', { r: .2, m: .8 }), st('#78868d', { r: .17, m: .8 }), st('#465054', { r: .22, m: .75 }), st('#8c999f', { r: .19, m: .8 })];      // glass by day: old panes mirror about a sixth of what is opposite, a little blurred
export const EXTRA = {}, WAYS = [];                                                   // words that only some streets need, added by the file that knows them: see worn.js
const BLOCK = st('#a8b4b0', { r: .4, glow: .1 }), PLY = st('#a88c62', { r: .95 }), DECK = st('#17191a', { r: .95 }), glassOf = (L, ...id) => L.block ? BLOCK : L.open ? DECK : L.ply && rnd(...id, 9) < L.ply ? PLY : pick(PANES, L.kind === 'empty' ? .06 : .34, ...id);
const BLIND = st('#cfc8b8', { r: .9 }), DRAPES = ['#d8d2c4', '#c4c7c4', '#b7a992', '#e2ddd2', '#8f9698', '#a58d78'].map((c) => st(c, { r: .95 })), PAPER = st('#b7a88c', { r: .95 }), SHEET = ['#a98f69', '#b39a73', '#9f8560', '#bba47e', '#d5d2c8', '#cbc9c0', '#dcd9d0'].map((c) => st(c, { r: .95 })), ROOF = st('#6f6d69', { r: .97 }), TAR = st('#3b3a39', { r: .95 }), IRON = st('#1d1f20', { r: .5, m: .5 });

// Letters as a few strokes on a grid two wide and four high, so that signs need no picture and no font. Small letters are drawn as capitals.
const ABC = { A: '0003142320 0222', B: '000414231202 12211000', C: '231403011021', D: '00041423211000', E: '24040020 0212', F: '240400 0212', G: '2314030110212212', H: '0004 2024 0222', I: '1014', J: '24211001', K: '0004 240220', L: '040020', M: '0004122420', N: '00042024', O: '01031423211001', P: '000414231202', Q: '01031423211001 1120', R: '000414231202 1220', S: '23140312211001', T: '0424 1410', U: '0401102124', V: '041024', W: '0400122024', X: '0024 0420', Y: '041224 1210', Z: '04240020', 0: '0004242000', 1: '031410', 2: '031424230020', 3: '042412212000', 4: '040222 2420', 5: '240402222000', 6: '240400202202', 7: '042400', 8: '0004242000 0222', 9: '2202042420', '-': '0222', '&': '2003142302011022', "'": '1314' };
// Four plain Chinese words for the kind of shop, on a grid twice as fine: rice, tea, jade, flowers.
const HAN = { '米': '4840 0585 1736 7756 4501 4581', '茶': '0787 3836 5856 4604 4684 2363 4440 3211 5271', '玉': '1777 1474 0181 4741 5362', '花': '0787 3836 5856 2503 1410 7543 4541 4150 5070 7082' };
// How far each letter reaches, as a share of its height, from the real letters in lettering.js. Tubes of glass follow single strokes and keep the same widths
const GAP = .055, shapes = {}, shape = (c) => shapes[c] ||= (() => { const g = GLYPHS[c]; if (!g) return { w: HAN[c] ? 1.25 : .28, p: [], t: [] }; const [w, ...p] = read(g[0]); return { w: w / TALL, p: p.map((v, i) => (i % 2 ? v - LOW : v) / TALL), t: read(g[1]) }; })();
export const textWidth = (t, h) => { const all = [...t.toUpperCase()]; return (all.reduce((n, c) => n + shape(c).w, 0) + GAP * (all.length - 1)) * h; };
function strokes(t, h, each) { let x = 0; const k = h / 4; for (const c of t.toUpperCase()) { const thin = c === 'I' || c === "'" || c === '1', w = shape(c).w * h, m = HAN[c] ? .5 : 1, wide = (w - h * .12) / 2 / k; for (const line of (HAN[c] || ABC[c] || '').split(' ')) for (let i = 0; i + 3 < line.length; i += 2) { const at = (v) => HAN[c] ? x + v * m * k : thin ? x + w / 2 + (v - 1) * k * .8 : x + h * .06 + v * wide * k; each(at(+line[i]), line[i + 1] * m * k, at(+line[i + 2]), line[i + 3] * m * k); } x += w + GAP * h; } }
// the same words as lines [[x, z], ...] with their corners, for glass tubes that bend round them (see neon.js)
export function written(t, h) {
  let x = 0; const k = h / 4, out = []; for (const c of t.toUpperCase()) { const thin = c === 'I' || c === "'" || c === '1', w = shape(c).w * h, wide = (w - h * .12) / 2 / k, at = (v) => thin ? x + w / 2 + (v - 1) * k * .8 : x + h * .06 + v * wide * k;
    for (const line of (ABC[c] || '').split(' ')) if (line) out.push([...line.matchAll(/../g)].map(([p]) => [at(+p[0]), +p[1] * k])); x += w + GAP * h; } return out;
}
// Painted or raised letters on a wall. Everything goes through quad, which is all that some callers have
export function letters(F, f, t, u, z, h, d, style) {
  const put = (a, b, c) => F.tri ? F.tri(a, b, c, style) : F.quad(a, b, c, c, style);
  for (const c of t.toUpperCase()) {
    const { w, p, t: tri } = shape(c); if (HAN[c]) strokes(c, h, (x0, y0, x1, y1) => { const l = Math.hypot(x1 - x0, y1 - y0) || 1, a = (x1 - x0) / l * h * .06, b = (y1 - y0) / l * h * .06; F.quad(f(u + x0 - a + b, z + y0 - b - a, d), f(u + x1 + a + b, z + y1 + b - a, d), f(u + x1 + a - b, z + y1 + b + a, d), f(u + x0 - a - b, z + y0 - b + a, d), style); });
    const q = []; for (let i = 0; i < p.length; i += 2) q.push(f(u + p[i] * h, z + p[i + 1] * h, d)); for (let i = 0; i < tri.length; i += 3) put(q[tri[i]], q[tri[i + 1]], q[tri[i + 2]]); u += (w + GAP) * h;
  }
}
// bent glass tubes that light up after dark
export function neon(s, at, t, u, z, h, style) { strokes(t, h, (x0, y0, x1, y1) => s.rod(at(u + x0, z + y0), at(u + x1, z + y1), h * .035, style, 5)); }

// a moulding along one stretch of wall, closed at both ends; profile: [out, height] from the bottom up
function mould(F, f, u0, u1, profile, style, m0 = 0, m1 = 0) {
  for (let i = 0; i < profile.length - 1; i++) { const [a, z] = profile[i], [b, y] = profile[i + 1]; F.quad(f(u0 - a * m0, z, a), f(u1 + a * m1, z, a), f(u1 + b * m1, y, b), f(u0 - b * m0, y, b), style); }
  const z0 = profile[0][1]; for (const [u, m, e] of [[u0, m0, -1], [u1, m1, 1]]) if (!m) for (let i = 0; i < profile.length - 1; i++) { const p = f(u, profile[i][1], profile[i][0]), q = f(u, profile[i + 1][1], profile[i + 1][0]), o = f(u, z0, 0); e < 0 ? F.tri(o, p, q, style) : F.tri(o, q, p, style); }
}

// One window: opening, sash bars, blind, sill and what sits above it.
function win(F, D, f, u0, z0, u1, z1, [x0, y0, x1, y1], L, id) {
  const wall = wallOf(L), trim = st(L.t, { r: .8 }), bar = st(L.k || '#23282a', { r: .55 }), deep = L.deep || .24, e = -deep, pane = glassOf(L, ...id), w = x1 - x0, arch = L.arch, r = w / 2, flat = arch === 'seg' ? .3 : 1, spring = arch ? y1 - r * flat : y1, opt = { wall, side: L.reveal ? trim : wall, pane };
  arch ? F.arch(f, u0, z0, u1, z1, [x0, y0, x1, spring], deep, { ...opt, flat, n: L.few ? 5 : 8 }) : F.hole(f, u0, z0, u1, z1, [x0, y0, x1, y1], deep, opt);
  const b = .065, strip = (a, c, g, h) => F.rect(f, a, c, g, h, e + .045, bar), cols = L.cols || 1; strip(x0, y0, x0 + b, spring); strip(x1 - b, y0, x1, spring); strip(x0, y0, x1, y0 + b); if (!arch) strip(x0, y1 - b, x1, y1);
  const mid = L.light ? y0 + (y1 - y0) * .68 : (y0 + y1) / 2; strip(x0, mid - b * .6, x1, mid + b * .6); for (let i = 1; i < cols; i++) strip(x0 + w * i / cols - b * .6, y0, x0 + w * i / cols + b * .6, L.light && cols > 2 ? y1 : spring);
  // how people live and work behind it: a blind drawn some of the way, curtains at both sides, or nothing
  const q = rnd(...id, 5), cloth = DRAPES[Math.floor(rnd(...id, 7) * DRAPES.length)], up = arch ? spring : y1 - b; if (pane === PANES[0] || q > .56 || L.ply || L.kind === 'empty' || L.open || L.block) ; else if (q < .3) F.rect(f, x0 + b, arch ? Math.min(spring, mid) - .02 : y1 - (y1 - y0) * (.12 + .5 * rnd(...id, 6)), x1 - b, up, e + .02, q < .12 ? BLIND : cloth);
  else if (w > .7) { const c = w * (.12 + .14 * rnd(...id, 8)); F.rect(f, x0 + b, y0 + b, x0 + b + c, up, e + .02, cloth); if (q > .36) F.rect(f, x1 - b - c, y0 + b, x1 - b, up, e + .02, cloth); }
  if (L.sill !== 0) F.block(f, x0 - .1, y0 - .16, x1 + .1, y0, -.05, .1, trim, { ends: true });
  if (L.hood === 'lintel') F.block(f, x0 - .16, y1, x1 + .16, y1 + .26, 0, .05, trim);
  else if (L.hood === 'cap') { F.block(f, x0 - .2, y1 + .03, x1 + .2, y1 + .2, 0, .1, trim); F.block(f, x0 - .28, y1 + .2, x1 + .28, y1 + .32, 0, .2, trim); if (L.crown === 'v') D.shape(f, [[x0 - .28, y1 + .32], [x1 + .28, y1 + .32], [(x0 + x1) / 2, y1 + .36 + w * .3]], .02, .2, trim); else if (L.crown) D.shape(f, Array.from({ length: 9 }, (_, i) => [(x0 + x1) / 2 - Math.cos(i / 8 * Math.PI) * w * .32, y1 + .32 + Math.sin(i / 8 * Math.PI) * w * .3]), .02, .16, trim); }
  if (L.surround) { F.rect(f, x0 - .2, y0, x0, y1 + .03, .05, trim).rect(f, x1, y0, x1 + .2, y1 + .03, .05, trim); }
  if (arch && L.hood === 'arch') { const n = L.few ? 5 : 10, h = L.ring || .2, P = (i, R) => { const a = i / n * Math.PI; return [(x0 + x1) / 2 - Math.cos(a) * (r + R), spring + Math.sin(a) * (r * flat + R)]; }, tone = L.ringc ? st(L.ringc, { r: .9 }) : trim; for (let i = 0; i < n; i++) { const [a, c, g, o] = [P(i, .03), P(i + 1, .03), P(i + 1, h), P(i, h)]; F.quad(f(...a, .07), f(...c, .07), f(...g, .07), f(...o, .07), tone).quad(f(...o, .07), f(...g, .07), f(...g, 0), f(...o, 0), tone); } }
}

// Where the openings of a shop front lie: how many, from where, how wide, and the heights of the sign and of the small lights above.
export const shopBays = (L, u0, u1, top) => { const w = u1 - u0, n = Math.max(1, Math.round((w - .6) / (L.bay || 3.3))), pw = L.pier || .34, b = (w - pw) / n, sign = top - .75; return { n, pw, b, sign, lights: sign - .75 }; };
export const doorAt = (i, n, id) => n < 2 ? i === 0 : i % 3 === (id % 3 + 3) % Math.min(3, n);

// A front with a list of its shops: closed or not is then a matter of each shop, and housing with shops below has shop windows.
const open_ = (L, shops) => shops ? { ...L, shops, kind: L.kind === 'empty' || L.kind === 'home' ? 'shop' : L.kind } : L;
// those of the shops along a wall whose middle lies between two shares of its length
const between = (shops, from, to) => { if (!shops) return shops; const all = shops.reduce((s, q) => s + (q.n || 1), 0); let at = 0; const some = shops.filter((q) => { const m = (at + (q.n || 1) / 2) / all; at += q.n || 1; return m >= from && m < to; }); return some.length ? some : [shops.reduce((a, q) => a.is === 'vacant' ? q : a)].map((q) => ({ is: q.is })); };

// Which shop window i of n belongs to: L.shops lists the shops from left to right, each with its kind `is` and how many windows `n` it has
const shopsOf = (L, n, id) => { const list = L.shops || [{}], all = list.reduce((s, q) => s + (q.n || 1), 0); let at = 0, sum = 0; return list.map((q, k) => { const i = at; sum += q.n || 1; at = k === list.length - 1 ? n : Math.min(n, Math.round(sum / all * n)); return { ...q, i, n: at - i, k, own: L.shops ? q.own : !k, t: L.shops ? q.t : L.sign?.[0], is: q.is || (L.kind === 'empty' ? 'vacant' : k ? trade(L, id + k) : [].concat(L.is || trade(L, id))[0]), seed: Math.abs(id * 7 + k * 31) }; }).filter((q) => q.n > 0); };
export const shopOf = (L, i, n, id) => shopsOf(L, n, id).findLast((q) => q.i <= i);
// Ink that reads on this ground: the one asked for, or cream on dark and near black on light where it would drown.
const bright = (c) => [.2126, .7152, .0722].reduce((s, k, i) => s + k * (parseInt(c.slice(1 + i * 2, 3 + i * 2), 16) / 255) ** 2.2, 0), full = (c) => c.length === 4 ? '#' + [...c.slice(1)].map((x) => x + x).join('') : c;
const readable = (ink, ground) => { const a = bright(full(ink)), b = bright(full(ground)); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05) > 5 ? ink : b < .2 ? '#f3ecda' : '#1f1a16'; };
const shade = (c, k) => '#' + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * k + 6)).toString(16).padStart(2, '0')).join('');

// Paper on the inside of an empty shop's windows: wrapping paper or old newsprint in strips that overlap, none of them quite straight.
function sheets(F, D, f, x0, y0, x1, y1, d, tone, id) {
  F.rect(f, x0, y0, x1, y1, d, SHEET[tone]); const n = Math.max(1, Math.round((x1 - x0) / .8)), w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) { const a = x0 + i * w, r = (k) => rnd(id, i, k, Math.round(x0 * 7)), s = SHEET[tone + 1 + Math.floor(r(1) * (tone ? 2 : 3))], low = y0 + (r(2) < .3 ? r(3) * .5 : 0), t = (r(4) - .5) * .1; D.quad(f(Math.max(x0, a + t), low, d + .008), f(Math.min(x1, a + w * .94 + t), low + (r(5) - .5) * .06, d + .008), f(Math.min(x1, a + w * .94 - t), y1, d + .008), f(Math.max(x0, a - t), y1, d + .008), s); }
}

// Diamonds of bricks in a second colour, laid between the windows of the floors from `dia[1]` up.
function diamonds(D, f, x0, b, bays, g, fh, L) {
  const [c, from = 0] = L.dia, S = st(c, { r: .95, finish: WALL.brick }), H = .4, W = .34, t = .13, taken = (u, z) => { const k = Math.floor((z - g) / fh), Q = { ...L, ...(L.rows?.[k] || {}) }, cb = b / (Q.per || 1), x = ((u - x0) % cb + cb) % cb, ww = cb * (Q.w || .5) / 2 + .1, hh = fh * (Q.h || .62), y0 = (fh - hh) * .52; return Math.abs(x - cb / 2) < ww + W - .06 && z - g - k * fh > y0 - H - .16 && z - g - k * fh < y0 + hh + H; };
  for (let r = 0, z = g + from * fh + .6; z < g + L.n * fh - .4; z += H + .1, r++) for (let u = x0 + (r % 2 ? .5 : 1) * (W * 2 + .16); u < x0 + b * bays - W; u += (W * 2 + .16)) if (!taken(u, z)) { const p = [[0, -H], [W, 0], [0, H], [-W, 0]]; for (let i = 0; i < 4; i++) { const [a, e] = [p[i], p[(i + 1) % 4]], q = 1 - t / W; D.quad(f(u + a[0], z + a[1], .012), f(u + e[0], z + e[1], .012), f(u + e[0] * q, z + e[1] * q, .012), f(u + a[0] * q, z + a[1] * q, .012), S); } }
}

// The ground floor: columns, a low panel, shop windows with a small room behind them, small lights above, doors set back.
function shop(F, D, f, u0, u1, lo, zz, top, L, id, kind) {
  const S = st(L.s || '#22282a', { r: .55 }), wall = L.base ? st(L.base, { r: .95, finish: FINISH.rough }) : L.pier ? wallOf(L) : S, trim = st(L.t, { r: .8 }), { n, pw, b, sign: high, lights: small } = shopBays(L, u0, u1, top), foot = lo - .4, KICK = st(shade(L.s || '#22282a', 1.35), { r: .5 });
  F.rect(f, u0, high, u1, top, .06, L.pier && !L.band ? wall : S); mould(F, f, u0, u1, [[.06, top - .16], [.2, top - .06], [.3, top], [0, top + .1]], L.base ? trim : S);
  for (let i = 0; i <= n; i++) { const a = u0 + i * b, e0 = i ? 0 : .05, e1 = i < n ? 0 : .05; F.block(f, a + e0, foot, a + pw - e1, high, -.5, .06, wall); if (e0) F.block(f, a, foot, a + e0, high, 0, .06, wall); if (e1) F.block(f, a + pw - e1, foot, a + pw, high, 0, .06, wall);   // clear of the side wall at the corners
    if (!L.base && !L.pier) { D.block(f, a - .03, foot, a + pw + .03, zz + .5, .06, .12, S); D.block(f, a - .03, high - .22, a + pw + .03, high, .06, .14, S); } }
  for (let i = 0; i < n; i++) {
    const a = u0 + i * b + pw, c = a + b - pw, U = shopOf(L, i, n, id), door = doorAt(i - U.i, U.n, id + U.k), q = rnd(id, i, 3), shut = U.is === 'vacant', m = (a + c) / 2;
    // on a slope the floor of each window steps down with the sidewalk, and a high opening is closed above
    const z = L.fall ? Math.min(zz, L.fall(m)) : zz, sign = Math.min(high, z + 4.6), lights = Math.min(small, sign - .75); if (sign < high - .02) F.rect(f, a, sign, c, high, .0, wall).block(f, a, sign - .02, c, sign + .22, 0, .1, trim);
    F.rect(f, a, lights - .05, c, lights + .05, .0, S).block(f, a, sign - .06, c, sign, -.3, 0, S); for (let k = 1; k < 4; k++) F.rect(f, a + (c - a) * k / 4 - .03, lights, a + (c - a) * k / 4 + .03, sign, .0, S);
    // the room behind the glass goes on from one window to the next of the same shop
    const room = { x: u0 + U.i * b, z, W: U.n * b + pw, H: sign - z, type: U.is, seed: U.seed }, bare = shut && L.shops && rnd(U.seed, 81) < .4, tone = rnd(U.seed, 82) < .65 ? 0 : 4, glass = (x0, y0, x1, y1, d) => shut && !bare && y1 < sign - .1 ? sheets(F, D, f, x0, y0, x1, y1, d, tone, id * 9 + i) : pane(F, f, x0, y0, x1, y1, d, room); glass(a, lights, c, sign - .06, -.08);
    const front = (x0, x1) => { F.block(f, x0, foot, x1, z + .5, -.3, .02, S, { ends: false }); D.rect(f, x0 + .12, z + .1, x1 - .12, z + .4, .035, KICK); glass(x0, z + .5, x1, lights, -.08); if (x1 - x0 > 1.9) F.rect(f, (x0 + x1) / 2 - .03, z + .5, (x0 + x1) / 2 + .03, lights, -.05, S); };
    if (door && D !== NONE) WAYS.push(f(m, z, 0));
    if (door) {
      const e = Math.min(.62, Math.max(.44, (c - a) * .28), (c - a) / 2 - .06), back = i === n - 1 ? -.8 : -1; front(a, m - e); front(m + e, c); for (const x of [m - e, m + e]) F.block(f, x - .04, z - .2, x + .04, lights, back, .02, S);
      F.quad(f(m - e, lights, back), f(m + e, lights, back), f(m + e, lights, 0), f(m - e, lights, 0), S).rect(f, m - e, foot, m + e, z + .02, .0, trim).quad(f(m - e, z + .02, back), f(m + e, z + .02, back), f(m + e, z + .02, 0), f(m - e, z + .02, 0), trim).rect(f, m - e, z, m + e, z + .32, back, S).rect(f, m - e, z + .32, m - e + .13, lights, back, S).rect(f, m + e - .13, z + .32, m + e, lights, back, S).rect(f, m - e, z + 2.1, m + e, z + 2.22, back, S); glass(m - e + .1, z + .3, m + e - .1, lights, back - .02); D.block(f, m + e - .2, z + .95, m + e - .16, z + 1.35, back, back + .07, st('#b89b5e', { r: .35, m: .7 }));
    } else front(a, c);
    if (L.aw && (L.aw.length < 2 || q > .15)) {                                     // sloping awning with a loose front edge
      const A = st(L.aw[i % L.aw.length], { r: .95 }), out = 1.15, t = sign + .05, y = sign - .72; F.quad(f(a - .1, y, out), f(c + .1, y, out), f(c + .1, t, .08), f(a - .1, t, .08), A).rect(f, a - .1, y - .24, c + .1, y, out, A); for (const x of [a - .1, c + .1]) F.tri(f(x, y, out), f(x, t, .08), f(x, y, .08), A);
    }
  }
}

// The back of a building, towards a yard, a lane or the tracks: shallow brick arches, and below them loading doors, barred windows and
// walled-up openings, down to the ground there, which may lie a storey lower than the street.
const old = (L) => L.fin !== 'smooth' && L.sill !== 0, behind = (L) => ({ ...L, arch: old(L) ? 'seg' : null, hood: old(L) ? 'arch' : 'lintel', ring: .24, ringc: L.back || L.c, surround: 0, cols: 2, light: 0, reveal: 0, few: 1, deep: .3, kind: L.kind === 'empty' ? 'empty' : 'shop' });
const backBays = (w) => Math.max(1, Math.round(w / 3.3)), DOORS = [st('#4d3b2c', { r: .85 }), st('#3f4a45', { r: .7 }), st('#5a2f28', { r: .8 }), st('#6d7274', { r: .6, m: .2 })];
function yard(F, D, f, u0, u1, lo, g, L, id) {
  const wall = wallOf(L), H = g - lo, k = Math.max(1, Math.round(H / 4.6)), h = H / k, n = backBays(u1 - u0), b = (u1 - u0) / n, trim = st(L.t, { r: .8 }), Q = behind(L);
  F.rect(f, u0, lo - .6, u1, lo, 0, wall).block(f, u0 + .3, lo - .6, u1 - .3, lo + .5, 0, .09, st('#77736c', { r: .95, finish: FINISH.rough }), { ends: true });
  for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) {
    const a = u0 + i * b, c = a + b, m = a + b / 2, y = lo + j * h, q = rnd(id, i, j, 41);
    if (!j && q < .34) { const e = q < .2 ? 1.25 : .55, t = y + (e > 1 ? 2.9 : 2.3), s = DOORS[Math.floor(q * 97) % 4]; F.hole(f, a, y, c, y + h, [m - e, y + .02, m + e, t], .3, { wall, side: wall, pane: s }); for (let x = -e + .4; x < e; x += .42) D.rect(f, m + x - .012, y + .1, m + x + .012, t - .05, -.24, IRON); D.block(f, m - e - .2, t, m + e + .2, t + .28, 0, .06, trim).block(f, m - .12, t + .5, m + .12, t + .66, 0, .3, IRON); }
    else if (q > .86) { F.rect(f, a, y, c, y + h, 0, wall); D.rect(f, m - b * .2, y + h * .3, m + b * .2, y + h * .74, .05, st(L.back || L.c, { r: .97 })).block(f, m - b * .2 - .1, y + h * .3 - .15, m + b * .2 + .1, y + h * .3, 0, .09, trim); }
    else { const x0 = m - b * .2, x1 = m + b * .2; win(F, D, f, a, y, c, y + h, [x0, y + h * .32, x1, y + h * .76], Q, [id, i, j, 42]); if (!j) for (let x = x0 + .12; x < x1; x += .16) D.rect(f, x - .012, y + h * .32, x + .012, y + h * .74, -.06, IRON); }
  }
}

// A ground floor without shops, for housing, halls, courts and offices: windows like those above, and here and there an entrance under a
// small flat roof with its light on.
const LOBBY = st('#5a4527', { r: .12, m: .3, glow: .5 });
const homeBays = (L, w) => { const n = Math.max(1, Math.round(w / Math.max(2.6, L.b ? w / L.b : L.bw || 3))); return { n, b: w / n, door: (i) => i % 7 === Math.min(3, n >> 1) }; };
function homes(F, D, f, u0, u1, lo, zz, g, L, id) {
  const wall = wallOf(L), trim = st(L.t, { r: .8 }), S = st(L.s || '#22282a', { r: .55 }), foot = st(L.base || '#8b867c', { r: .95, finish: FINISH.rough }), { n, b, door } = homeBays(L, u1 - u0), Q = { ...L, arch: L.arch === 'seg' ? 'seg' : null, light: 0 }, ww = b * Math.min(.62, L.w || .5);
  for (let i = 0; i < n; i++) {
    const a = u0 + i * b, c = a + b, m = a + b / 2, z = L.fall ? Math.min(zz, L.fall(m)) : zz;
    if (door(i)) {
      if (D !== NONE) WAYS.push(f(m, z, 0));
      const e = Math.min(.95, b * .34), t = z + 2.55; F.hole(f, a, lo - .4, c, g, [m - e, z + .02, m + e, t], .55, { wall, side: trim, pane: LOBBY }); for (const x of [m - e + .04, m, m + e - .04]) F.rect(f, x - .04, z + .02, x + .04, t, -.5, S); F.rect(f, m - e, t - .08, m + e, t, -.5, S).rect(f, m - e, z + .02, m + e, z + .28, -.5, S);
      F.block(f, m - e - .35, t + .12, m + e + .35, t + .3, 0, 1, trim, { under: true }); F.block(f, a, lo - .4, m - e, z + .5, 0, .07, foot).block(f, m + e, lo - .4, c, z + .5, 0, .07, foot);
    } else { win(F, D, f, a, lo - .4, c, g, [m - ww / 2, zz + 1.05, m + ww / 2, Math.max(zz + 1.9, g - .85)], Q, [id, 60, i, Math.round(u0 * 10)]); F.block(f, a, lo - .4, c, z + .5, 0, .07, foot); }
  }
  mould(F, f, u0, u1, [[0, g - .24], [.1, g - .16], [.15, g - .02], [0, g + .05]], trim);
}

// Warehouse arches at street level, with glass far back in a thick wall.
function arcade(F, D, f, u0, u1, lo, z, top, L, id) {
  const wall = wallOf(L), base = st(L.base || L.t, { r: .95, finish: FINISH.rough }), bar = st(L.s || '#1f2425', { r: .5 }), n = Math.max(1, Math.round((u1 - u0) / (L.bay || 4))), b = (u1 - u0) / n;
  F.block(f, u0, lo - .4, u1, z + .55, 0, .1, base);
  for (let i = 0; i < n; i++) { const a = u0 + i * b, r = Math.min(b * .37, (top - z - .9) * .55), m = a + b / 2, sp = top - .75 - r, d = i % 3 === 1; F.arch(f, a, z + .55, a + b, top, [m - r, z + .56, m + r, sp], .55, { wall, n: 12 }); const U = shopOf(L, i, n, id), R = { x: m - r - .3, z, W: r * 2 + .6, H: top - z - .4, type: U.is, seed: U.seed }; pane(F, f, m - r, z + .56, m + r, sp, -.55, R); lunette(F, f, m, r, sp, -.55, R);
    for (const x of [-r / 3, r / 3]) F.rect(f, m + x - .04, z + .56, m + x + .04, sp + r * .9, -.5, bar); F.rect(f, m - r, sp - .06, m + r, sp + .06, -.5, bar); if (d) F.rect(f, m - r / 3, z + .3, m + r / 3, z + 2.3, -.47, bar);
    const N = 12, P = (k, R) => { const t = k / N * Math.PI; return [m - Math.cos(t) * (r + R), sp + Math.sin(t) * (r + R)]; }; for (let k = 0; k < N; k++) for (const [r0, r1, o] of [[.04, .3, .05], [.34, .42, .09]]) F.quad(f(...P(k, r0), o), f(...P(k + 1, r0), o), f(...P(k + 1, r1), o), f(...P(k, r1), o), r0 > .3 ? st(L.t, { r: .8 }) : wall); }
}

// A row of upright brackets under a cornice, or small blocks close together.
// a small one is a single block: nobody sees a step of 5 cm from the street
function brackets(D, f, u0, u1, z, h, d, every, style) { const n = Math.max(2, Math.round((u1 - u0) / every)); for (let i = 0; i <= n; i++) { const u = u0 + .15 + (u1 - u0 - .3) * i / n, w = Math.min(.09, every * .28); if (h < .3) { D.block(f, u - w, z - h, u + w, z, 0, d, style); continue; } D.block(f, u - w, z - h, u + w, z, 0, d * .55, style).block(f, u - w, z - h * .45, u + w, z, d * .55, d, style); } }

// The same front as it looks from over 150 m away: flat, with every window in its place.
const SHOP = st('#4f412c', { r: .5, glow: .14 });
const SHADE = st('#33312e', { r: .8, glow: .1 });
function distant(F, f, u0, u1, { lo, z, top }, L, id, { m0, m1, plain, above }) {
  const wall = wallOf(L), trim = st(L.t, { r: .8 }), S = st(L.s || '#22282a', { r: .55 }), n = L.n, g = z + (L.g || 4.6), roof = top + (L.par ?? .9), fh = n ? (top - .35 - g) / n : 0, w = u1 - u0, cor = L.cor ?? .7;
  if (above) ; else if (plain) { F.rect(f, u0, lo - .4, u1, g, 0, wall); const k = Math.max(1, Math.round((g - lo) / 4.6)), h = (g - lo) / k, n = backBays(w), b = w / n; for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) { const q = rnd(id, i, j, 41), m = u0 + (i + .5) * b; if (q > .86) continue; !j && q < .34 ? F.rect(f, m - (q < .2 ? 1.25 : .55), lo, m + (q < .2 ? 1.25 : .55), lo + (q < .2 ? 2.9 : 2.3), .06, DOORS[Math.floor(q * 97) % 4]) : F.rect(f, m - b * .2, lo + j * h + h * .32, m + b * .2, lo + j * h + h * .76, .06, glassOf(L, id, i, j, 42)); } }
  else if (L.kind === 'home' && !L.arcade) { const { n, b, door } = homeBays(L, w), ww = b * Math.min(.62, L.w || .5), e = Math.min(.95, b * .34); F.rect(f, u0, lo - .4, u1, g, 0, wall); for (let i = 0; i < n; i++) { const m = u0 + (i + .5) * b; door(i) ? F.rect(f, m - e, z, m + e, z + 2.55, .06, LOBBY) : F.rect(f, m - ww / 2, z + 1.05, m + ww / 2, Math.max(z + 1.9, g - .85), .06, glassOf(L, id, 60, i, Math.round(u0 * 10))); } }
  else {
    const c = L.arcade || L.pier ? wallOf(below(L)) : S, k = Math.max(1, Math.round(w / (L.bay || 3.3))), b = w / k, pw = L.arcade ? b * .14 : .2, hi = L.arcade ? g - 1.1 : g - .8, glass = L.kind === 'empty' ? PAPER : SHOP; F.rect(f, u0, lo - .4, u1, g, 0, c); for (let i = 0; i < k; i++) F.rect(f, u0 + i * b + pw, z + .5, u0 + i * b + b - pw, hi, .06, glass);
    if (L.shut) EXTRA.shut?.(F, null, null, f, u0, u1, lo, z, g, L, id);
    if (L.tub) EXTRA.tub?.(F, null, f, u0, u1, z, g, L, id);
    if (L.aw) for (let i = 0; i < k; i++) F.quad(f(u0 + i * b + .1, g - 1.6, 1.15), f(u0 + i * b + b - .1, g - 1.6, 1.15), f(u0 + i * b + b - .1, g - .7, .08), f(u0 + i * b + .1, g - .7, .08), st(L.aw[i % L.aw.length], { r: .95 }));
  }
  const pier = plain ? 0 : L.pil || 0, bays = baysOf(L, w, plain), edge = pier || Math.min(.45, w * .06), b = (w - edge * 2) / bays;
  if (L.mez && !plain && !above) F.rect(f, u0 + .3, g - L.mez + .3, u1 - .3, g - .3, .04, SHOP);
  // one flat wall, or one for each floor where the colours change, with the windows and balconies as patches just in front of it
  const O = .06, mixed = L.rows?.some((q) => q.c); if (!mixed) F.rect(f, u0, g, u1, roof, 0, wall); else F.rect(f, u0, g + n * fh, u1, roof, 0, wall);
  for (let k = 0; k < n; k++) {
    const Q = { ...L, ...(L.rows?.[k] || {}) }, a = g + k * fh, per = plain ? 1 : Q.per || 1, m = plain ? bays : L.rows?.[k]?.b || bays, cb = b * bays / m / per; if (mixed) F.rect(f, u0, a, u1, a + fh, 0, wallOf(Q));
    if (Q.log && !plain) { for (let i = 0; i < bays; i++) F.rect(f, u0 + edge + i * b + (i && .12), a + .15, u0 + edge + (i + 1) * b - (i < bays - 1 && .12), a + fh - .5, O, SHADE); continue; }
    const ww = cb * (plain ? .4 : Q.w || .5), hh = fh * (plain ? .56 : Q.h || .62), y0 = a + (fh - hh) * (Q.arch || plain ? .42 : .52);
    for (let i = 0; i < m * per; i++) { const x = u0 + edge + i * cb + cb / 2 - ww / 2; F.rect(f, x, y0, x + ww, y0 + hh, O, glassOf(L, id, k, i, Math.round(u0 * 10))); }
  }
  if (pier && L.rows?.some((q) => q.pilc)) for (const [a, c, tone] of piersOf(L)) for (let i = 0; i <= bays; i++) { const m = u0 + edge / 2 + (w - edge) * i / bays; F.rect(f, m - pier / 2, g + a * fh, m + pier / 2, g + c * fh, .05, st(tone, { r: .9, finish: WALL[L.fin || 'brick'] })); }
  if (plain || !cor) return;
  const y = L.corAt ? roof - .1 : top + .1; mould(F, f, u0, u1, [[0, y - .75], [cor * .5, y - .26], [cor, y + .02], [cor, y + .16], [0, y + .24]], L.corc ? st(L.corc, { r: .7 }) : trim, m0, m1);
}
// Where the piers run and in which colour: all the way up, or only at floors whose row names one.
const piersOf = (L) => { if (!L.rows?.some((q) => q.pilc)) return [[0, L.n, L.pilc]]; const out = []; for (let k = 0; k < L.n; k++) { const c = L.rows[k]?.pilc, q = out.at(-1); if (c && q?.[2] === c && q[1] === k) q[1]++; else if (c) out.push([k, k + 1, c]); } return out; };
const baysOf = (L, w, plain) => Math.max(1, plain ? backBays(w) : L.b ? Math.round(L.b * (L.of ? w / L.of : 1)) : Math.round(w / (L.bw || 2.8)));

// One front from the ground to the cornice, between u0 and u1 on wall f. m0, m1: 1 where the cornice turns a corner.
export function facade(F, D, s, f, u0, u1, { lo, z, top }, L, id, { m0 = 0, m1 = 0, plain = false, above = false } = {}) {
  if (F.far) return distant(F, f, u0, u1, { lo, z, top }, L, id, { m0, m1, plain, above });
  const wall = wallOf(L), trim = st(L.t, { r: .8 }), n = L.n, g = z + (L.g || 4.6), par = L.par ?? .9, roof = top + par, fh = n ? (top - .35 - g) / n : 0, w = u1 - u0, cor = L.cor ?? .7;
  if (above) ; else if (plain) yard(F, D, f, u0, u1, lo, g, L, id); else if (L.arcade) arcade(F, D, f, u0, u1, lo, z, g, below(L), id); else if (L.kind === 'home') homes(F, D, f, u0, u1, lo, z, g, L, id); else { shop(F, D, f, u0, u1, lo, z, g - (L.mez || 0), below(L), id, L.kind); if (L.mez) half(F, f, u0, u1, g - L.mez, g, L, id); if (L.shut) EXTRA.shut?.(F, D, s, f, u0, u1, lo, z, g - (L.mez || 0), L, id); }
  if (L.grand && !plain) { const { at, w: W, c } = L.grand, m = u0 + w * at, r = W * .36, sp = g - .55 - r; F.arch(f, m - W / 2, lo - .4, m + W / 2, g, [m - r, z, m + r, sp], .2, { wall, d: .34, pane: st(c, { r: .6 }), n: 14 }); for (const e of [-1, 1]) F.rect(frame(f(m + e * W / 2, 0, e < 0 ? 0 : .34), f(m + e * W / 2, 0, e < 0 ? .34 : 0)), 0, lo - .4, .34, g, 0, wall); const wood = st('#5d4a34', { r: .7 }); D.rect(f, m - .95, z, m + .95, z + 2.4, .2, wood); for (const e of [-1, 1]) D.rect(f, m + e * .48 - .3, z + .45, m + e * .48 + .3, z + 2.2, .26, PANES[0]); D.rect(f, m - .95, z + 2.6, m + .95, z + 3.1, .2, PANES[1]); }      // a big round arch over the main door
  const pier = plain ? 0 : L.pil || 0, bays = baysOf(L, w, plain), edge = pier ? pier : Math.min(.45, w * .06), b = (w - edge * 2) / bays;
  F.rect(f, u0, g, u0 + edge, roof, 0, wall).rect(f, u1 - edge, g, u1, roof, 0, wall);
  for (let k = 0; k < n; k++) {
    const Q = { ...L, ...(L.rows?.[k] || {}) }, a = g + k * fh, c = a + fh, per = plain ? 1 : Q.per || 1, m = plain ? bays : L.rows?.[k]?.b || bays;
    if (Q.log && !plain) loggia(F, D, s, f, u0 + edge, u1 - edge, a, c, Q, bays, id + k);
    else for (let i = 0; i < m * per; i++) { const cb = b * bays / m / per, x = u0 + edge + i * cb, ww = cb * (plain ? .4 : Q.w || .5), hh = fh * (plain ? .56 : Q.h || .62), y0 = a + (fh - hh) * (Q.arch || plain ? .42 : .52);
      if (Q.bow && !plain && (Q.bow.length ? Q.bow.includes(i) : Q.bow > 1 || i % 2 === (Q.bowAt || 0))) bow(F, D, f, x, a, x + cb, c, L, [id, k, i]); else win(F, D, f, x, a, x + cb, c, [x + cb / 2 - ww / 2, y0, x + cb / 2 + ww / 2, y0 + hh], plain ? behind(L) : Q.arcs?.includes(i) ? { ...Q, arch: 1, hood: 'arch' } : Q, [id, k, i, Math.round(u0 * 10)]); }
    if (!plain && k && Q.line) mould(F, f, u0, u1, [[0, a - .22], [.09, a - .16], [.14, a - .02], [0, a + .04]], trim, m0, m1);
  }
  F.rect(f, u0 + edge, g + n * fh, u1 - edge, roof, 0, wall); if (L.dia && !plain) diamonds(D, f, u0 + edge, b, bays, g, fh, L);
  if (pier) for (const [k0, k1, tone] of piersOf(L)) for (let i = 0; i <= bays; i++) { const c = u0 + edge / 2 + (w - edge) * i / bays, p = tone ? st(tone, { r: .9, finish: WALL[L.fin || 'brick'] }) : wall, z1 = k1 === n ? top - .1 : g + k1 * fh; F.block(f, c - pier / 2, g + k0 * fh, c + pier / 2, z1, 0, .13, p, { top: k1 < n, under: true }); D.block(f, c - pier / 2 - .06, z1 - .45, c + pier / 2 + .06, z1, .1, .22, trim); }
  if (plain) {                                                                    // a ledge above the ground floor, stepped bricks under the roof edge, drainpipes
    const pipe = st('#4a4d4c', { r: .6, m: .3 }); if (!above) F.block(f, u0, g - .1, u1, g + .08, 0, .08, wall);
    F.block(f, u0, roof - .75, u1, roof - .5, 0, .07, wall).block(f, u0, roof - .5, u1, roof - .1, 0, .14, wall).block(f, u0, roof - .1, u1, roof + .06, -.35, .2, trim);
    for (let u = u0 + .5; u < u1 - 1; u += .95) D.block(f, u, roof - .98, u + .36, roof - .75, 0, .07, wall); for (let k = 0, m = Math.max(1, Math.round(w / 17)); k < m; k++) { const u = u0 + .75 + k * w / m; D.block(f, u - .06, lo, u + .06, roof - .8, .08, .2, pipe, { back: true }).block(f, u - .16, roof - 1.1, u + .16, roof - .78, .06, .3, pipe, { ends: true }); }
  } else if (!cor) F.block(f, u0, roof - .1, u1, roof + .03, -.35, .05, trim);
  else {
    const y = L.corAt ? roof - .1 : top + .1, o = cor, trim = st(L.corc || L.t, { r: .8 }); mould(F, f, u0, u1, [[0, y - .75], [.06, y - .7], [.08, y - .34], [o * .45, y - .26], [o * .8, y - .12], [o, y + .02], [o, y + .16], [0, y + .24]], trim, m0, m1); F.block(f, u0, roof - .1, u1, roof + .03, -.35, .06, L.par > .3 ? wall : trim);
    if (L.br) brackets(D, f, u0, u1, y - .24, L.brh || .5, o * .75, L.br, trim); if (L.dent) brackets(D, f, u0, u1, y - .72, .2, .1, Math.max(L.dent, TEETH), L.dentc ? wall : trim);
  }
  if (!plain && L.eave) eaves(F, D, f, u0, u1, roof, L.eave);
  if (!plain && L.ped) gable(F, D, f, u0, u1, roof, L, wall, trim);
  if (!plain && L.balc) balconies(F, D, s, f, u0 + edge, b, bays, g, fh, L);
  if (!plain && L.can) canopy(F, s, f, u0, u1, g, L);
  if (!plain && L.rail) railing(D, s, f, u0, u1, roof, L);
  if (!plain && !above && L.tub) EXTRA.tub?.(F, D, f, u0, u1, z, g - (L.mez || 0), L, id);
  if (!plain && !above && (L.sign || L.shops) && !(L.kind === 'home' && !L.arcade && !L.sign)) signs(F, D, s, f, u0, u1, g - (L.mez || 0), z, L, id);
}

// A balcony set back into the building, as wide as the front, behind thin columns and an iron railing. Doors and glass at the back.
function loggia(F, D, s, f, x0, x1, a, c, L, bays, id) {
  const deep = 1.5, wall = wallOf(L), trim = st(L.t, { r: .8 }), S = st(L.k || '#23282a', { r: .55 }), bar = st(L.iron || '#1d2422', { r: .5, m: .4 }), floor = st('#8a8276', { r: .95 }), z = a + .15, hi = c - .5, b = (x1 - x0) / bays, n = bays * 2, p = (x1 - x0) / n;
  F.rect(f, x0, a, x1, z, 0, wall).rect(f, x0, hi, x1, c, 0, wall).quad(f(x0, z, 0), f(x1, z, 0), f(x1, z, -deep), f(x0, z, -deep), floor).quad(f(x0, hi, -deep), f(x1, hi, -deep), f(x1, hi, 0), f(x0, hi, 0), trim).quad(f(x0, z, 0), f(x0, z, -deep), f(x0, hi, -deep), f(x0, hi, 0), wall).quad(f(x1, z, -deep), f(x1, z, 0), f(x1, hi, 0), f(x1, hi, -deep), wall);
  for (let i = 0; i < n; i++) { const u = x0 + i * p, up = i % 4 === 1 ? z : z + .7; if (up > z) F.rect(f, u, z, u + p, up, -deep, S); F.rect(f, u, up, u + p, hi, -deep, pick(PANES, .5, id, i, 8)); F.rect(f, u - .04, z, u + .06, hi, -deep + .04, S).rect(f, u, hi - .75, u + p, hi - .67, -deep + .04, S); }
  D.block(f, x0, hi - .14, x1, hi, 0, .07, trim); for (let i = 1; i < bays; i++) { const u = x0 + i * b; F.block(f, u - .1, z, u + .1, hi, -.24, -.03, trim); F.rect(frame(f(u - .1, 0, -.03), f(u - .1, 0, -.24)), 0, z, 0, hi, 0, trim); D.block(f, u - .16, hi - .2, u + .16, hi, -.28, .02, trim); D.block(f, u - .15, z, u + .15, z + .22, -.28, 0, trim); }
  if (L.arch) for (let i = 0; i < bays; i++) {              // round tops between the columns
    const m = x0 + (i + .5) * b, r = b / 2 - .1, high = Math.min(r, (hi - z) * .5), P = Array.from({ length: 11 }, (_, k) => [m - r * Math.cos(Math.PI * k / 10), hi - .1 - high + high * Math.sin(Math.PI * k / 10)]);
    for (let k = 0; k < 10; k++) { const [p, q] = [P[k], P[k + 1]]; F.quad(f(p[0], p[1], -.03), f(q[0], q[1], -.03), f(q[0], hi, -.03), f(p[0], hi, -.03), trim).quad(f(p[0], p[1], -.24), f(q[0], q[1], -.24), f(q[0], q[1], -.03), f(p[0], p[1], -.03), trim); }
  }
  for (const h of [.14, .55, 1]) s.rod(f(x0, z + h, -.1), f(x1, z + h, -.1), h === 1 ? .028 : .016, bar, 4);
  for (let m = Math.round((x1 - x0) / .16), i = 1; i < m; i++) { const u = x0 + (x1 - x0) * i / m; D.rect(f, u - .011, z + .14, u + .011, z + 1, -.1, bar).rect((v, y, d) => f(-v, y, -d), -u - .011, z + .14, -u + .011, z + 1, .1, bar); }
  for (let i = 0; i < bays; i += 2) { const u = x0 + (i + .5) * b; s.rod(f(u, hi, -.75), f(u, hi - .4, -.75), .012, bar, 4); s.rod(f(u, hi - .62, -.75), f(u, hi - .39, -.75), .12, GLOBE, 9); }
}
const GLOBE = st('#fff1d6', { r: .4, glow: 1.1 });

// The low half floor between the shop and the first floor: one band of small windows.
function half(F, f, u0, u1, a, c, L, id) {
  const S = st(L.s || '#22282a', { r: .55 }), wall = L.pier || L.base ? wallOf(L) : S, x0 = u0 + .3, x1 = u1 - .3, y0 = a + .32, y1 = c - .3, n = Math.max(2, Math.round((x1 - x0) / 1.15)), p = (x1 - x0) / n; F.hole(f, u0, a, u1, c, [x0, y0, x1, y1], .14, { wall, side: S, pane: PANES[1] });
  for (let i = 0; i < n; i++) { if (rnd(id, i, 21) < .3) F.rect(f, x0 + i * p, y0, x0 + (i + 1) * p, y1, -.13, PANES[0]); if (i) F.rect(f, x0 + i * p - .05, y0, x0 + i * p + .05, y1, -.1, S); }
}

// A strip of glazed roof tiles with its corners turned up, hung on the wall above the cornice: L.eave = [colour, how far out, how high]
function eaves(F, D, f, u0, u1, roof, [c, o = 1, h = .9]) {
  const tile = st(c, { r: .4 }), wood = st('#7a2a20', { r: .7 }), n = 12, z = roof - h - .05, X = (i) => u0 + (u1 - u0) * i / n, lift = (i) => .38 * Math.abs(i / n * 2 - 1) ** 4, at = (i, t) => f(X(i), z + h * (.12 * t + .88 * t * t) + lift(i) * (1 - t), o * (1 - t) + .02);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) F.quad(at(i, k / 3), at(i + 1, k / 3), at(i + 1, (k + 1) / 3), at(i, (k + 1) / 3), tile); const [a, b] = [at(i, 0), at(i + 1, 0)], [p, q] = [i, i + 1].map((j) => f(X(j), z - .02, .02)), low = (v) => [v[0], v[1], v[2] - .1]; F.quad(low(a), low(b), b, a, tile).quad(p, q, low(b), low(a), wood); }
  for (const [i, e] of [[0, 0], [n, 1]]) { const w = [f(X(i), z - .02, .02), at(i, 0), at(i, 1 / 3), at(i, 2 / 3), at(i, 1)]; for (let k = 1; k < 4; k++) e ? F.tri(w[0], w[k], w[k + 1], tile) : F.tri(w[0], w[k + 1], w[k], tile); }
  for (let m = Math.round((u1 - u0) / .34), j = 0; j <= m; j++) { const i = j / m * n; for (let k = 0; k < 3; k++) { const a = at(i, k / 3), b = at(i, (k + 1) / 3), s = f(1, 0, 0), t = f(0, 0, 0), x = (s[0] - t[0]) * .05, y = (s[1] - t[1]) * .05; D.quad([a[0] - x, a[1] - y, a[2] + .05], [a[0] + x, a[1] + y, a[2] + .05], [b[0] + x, b[1] + y, b[2] + .05], [b[0] - x, b[1] - y, b[2] + .05], tile); } }
}

// The middle of the front rises above the roof: L.ped = [share of the width, height, 1 for a round top]
function gable(F, D, f, u0, u1, roof, L, wall, trim) {
  const [q, h, round] = L.ped, m = (u0 + u1) / 2, e = (u1 - u0) * q / 2, z = roof - .1, top = round ? Array.from({ length: 11 }, (_, i) => [m + Math.cos(i / 10 * Math.PI) * e, z + .3 + Math.sin(i / 10 * Math.PI) * (h - .3)]) : [[m + e, z + h * .45], [m, z + h], [m - e, z + h * .45]];
  F.shape(f, [[m - e, z], [m + e, z], ...top], -.34, .08, wall); for (let i = 0; i + 1 < top.length; i++) { const [a, b] = [top[i + 1], top[i]]; F.quad(f(a[0], a[1], .2), f(b[0], b[1], .2), f(b[0], b[1] + .12, .2), f(a[0], a[1] + .12, .2), trim).quad(f(a[0], a[1] + .12, .2), f(b[0], b[1] + .12, .2), f(b[0], b[1] + .12, -.4), f(a[0], a[1] + .12, -.4), trim).quad(f(b[0], b[1], .2), f(a[0], a[1], .2), f(a[0], a[1], .08), f(b[0], b[1], .08), trim); }
  if (L.pedt) { const H = .42, w = textWidth(L.pedt, H); letters(D, f, L.pedt, m - w / 2, z + h * .3, H, .11, trim); }
}

// Balconies: L.balc = [every how many bays, starting at, first floor]
function balconies(F, D, s, f, u, b, bays, g, fh, { n, balc: [every, from = 0, first = 1], s: c }) {
  const slab = st('#c9c4b8', { r: .8 }), bar = st(c || '#23282a', { r: .5, m: .4 }), o = 1.05;
  for (let k = first; k < n; k++) for (let i = from; i < bays; i += every) {
    const x0 = u + i * b + .12, x1 = u + (i + 1) * b - .12, z = g + k * fh + .1; F.block(f, x0, z - .16, x1, z, 0, o, slab, { ends: true, under: true });
    for (const h of [.12, 1]) s.rod(f(x0, z + h, o - .04), f(x1, z + h, o - .04), .022, bar, 4); for (const x of [x0, x1]) for (const h of [.12, 1]) s.rod(f(x, z + h, .02), f(x, z + h, o - .04), .022, bar, 4);
    for (let m = Math.round((x1 - x0) / .16), j = 0; j <= m; j++) { const x = x0 + (x1 - x0) * j / m; D.rect(f, x - .012, z + .12, x + .012, z + 1, o - .04, bar); }
  }
}

// a flat glass roof over the sidewalk, on thin steel arms: L.can = how far it reaches
function canopy(F, s, f, u0, u1, g, L) {
  const z = g - .62, o = L.can, steel = st('#24282a', { r: .5, m: .5 }), n = Math.max(1, Math.round((u1 - u0) / 3.2)); F.block(f, u0 + .1, z, u1 - .1, z + .05, .12, o, st('#a9bcbc', { thin: true }), { ends: true, under: true }); F.block(f, u0 + .1, z - .1, u1 - .1, z + .1, o, o + .06, steel, { ends: true, under: true });
  for (let i = 0; i <= n; i++) { const u = u0 + .25 + (u1 - u0 - .5) * i / n; s.rod(f(u, z - .08, .06), f(u, z - .02, o), .045, steel, 5).rod(f(u, z + 1.15, .06), f(u, z + .1, o - .15), .018, steel, 4); }
}

// Tables under umbrellas in front of the windows, behind a row of planters: b.patio = [wall, colours of the umbrellas, how far out]
function patio(D, s, f, u0, u1, z, [, colours, d = 3.7]) {
  const n = Math.floor((u1 - u0) / 2.9), wood = st('#6b5138', { r: .8 }), pot = st('#2b2c2d', { r: .7 }), leaf = [st('#4c6a38', { r: 1 }), st('#6d8344', { r: 1 })];
  for (let i = 0; i < n; i++) {
    const u = u0 + (u1 - u0) * (i + .5) / n, c = st(colours[i % colours.length], { r: .9 }), P = (k, r, h) => f(u + Math.cos(k * Math.PI / 4) * r, z + h, d + Math.sin(k * Math.PI / 4) * r); s.rod(f(u, z, d), f(u, z + 2.75, d), .025, pot, 5);
    for (let k = 0; k < 8; k++) D.tri(P(k, 1.35, 2.2), P(k + 1, 1.35, 2.2), f(u, z + 2.72, d), c).tri(P(k + 1, 1.35, 2.2), P(k, 1.35, 2.2), f(u, z + 2.68, d), c);
    D.block(f, u - .4, z + .7, u + .4, z + .75, d - .4, d + .4, wood); for (const e of [-1, 1]) { const x = u + e * .78; D.block(f, x - .2, z + .42, x + .2, z + .47, d - .2, d + .2, pot); D.block(f, x + e * .16 - .025, z + .47, x + e * .16 + .025, z + .88, d - .2, d + .2, pot); for (const a of [-.17, .17]) for (const b of [-.17, .17]) D.block(f, x + a - .015, z, x + a + .015, z + .42, d + b - .015, d + b + .015, pot); }
    if (i === Math.floor(n / 2)) continue; D.block(f, u - .8, z - .05, u + .8, z + .48, d + 1.5, d + 1.95, pot); for (let k = 0; k < 6; k++) { const h = .3 + .3 * rnd(i, k, 4), x = u - .66 + k * .26; D.block(f, x - .15, z + .48, x + .15, z + .48 + h, d + 1.55, d + 1.91, leaf[k % 2]); }
  }
}

// an iron railing with flower boxes along the edge of a low roof
function railing(D, s, f, u0, u1, z, L) {
  const n = Math.max(1, Math.round((u1 - u0) / 1.5)), green = [st('#4c6a38', { r: 1 }), st('#6d8344', { r: 1 }), st('#b4a24c', { r: 1 })]; for (const h of [.35, .95]) s.rod(f(u0, z + h, -.15), f(u1, z + h, -.15), .02, IRON, 4); for (let i = 0; i <= n; i++) s.rod(f(u0 + (u1 - u0) * i / n, z, -.15), f(u0 + (u1 - u0) * i / n, z + 1, -.15), .022, IRON, 4);
  for (let u = u0 + .3; u < u1 - .3; u += .42) { const h = .18 + .22 * rnd(Math.round(u * 10), Math.round(z)); D.block(f, u - .17, z + .3, u + .17, z + .3 + h, -.62, -.24, green[Math.floor(u * 7) % 3]); } D.block(f, u0 + .1, z + .04, u1 - .1, z + .3, -.66, -.2, IRON);
}

// a bay window that leans out over the street
function bow(F, D, f, x0, a, x1, c, L, id) {
  const wall = wallOf(L), S = st(L.bowc || L.s, { r: .6 }), o = .75, m = .5, q = L.bowg ?? .15, z0 = a + .35, z1 = c - .05, lo = z0 + .75, hi = z1 - .35; F.rect(f, x0, a, x1, c, 0, wall);
  const A = [x0 + q, 0], B = [x0 + q + m, o], C = [x1 - q - m, o], E = [x1 - q, 0], side = (p, q, k) => { const P = (t, z, d = 0) => f(p[0] + (q[0] - p[0]) * t, z, p[1] + (q[1] - p[1]) * t + d); F.quad(P(0, z0), P(1, z0), P(1, lo), P(0, lo), S).quad(P(0, hi), P(1, hi), P(1, z1), P(0, z1), S).quad(P(0, lo), P(1, lo), P(1, hi), P(0, hi), pick(PANES, .4, ...id, k)); const e = k ? .06 : .11; for (const t of k ? [0, .33, .66, 1] : [0, 1]) F.quad(P(Math.max(0, t - e), lo, .015), P(Math.min(1, t + e), lo, .015), P(Math.min(1, t + e), hi, .015), P(Math.max(0, t - e), hi, .015), S); };
  side(A, B, 0); side(B, C, 1); side(C, E, 0); for (const z of [z0, z1]) F.quad(f(...[A[0], z, A[1]]), f(B[0], z, B[1]), f(C[0], z, C[1]), f(E[0], z, E[1]), S);
}

// colours of the boards that carry the names, each with one for its letters
const BOARD = [['#1d2a33', '#efe6d2'], ['#5a1f22', '#f0dcb0'], ['#e8e0cc', '#2a2622'], ['#23392f', '#ecdfb8'], ['#17181a', '#f4f2ec'], ['#c9a24a', '#1f1a14'], ['#8c3a24', '#f6ead2'], ['#2f4f6b', '#f2efe6'], ['#d7d9d4', '#1d3a4a'], ['#3b2a20', '#e6c98a']];

// The names above the shops and a board that hangs over the sidewalk.
function signs(F, D, s, f, u0, u1, g, z, L, id) {
  const [name = '', ink = '#e9dfc4', hang] = L.sign || [], { n, pw, b } = shopBays(L, u0, u1, g), list = shopsOf(L, n, id);
  for (const q of list) {
    if (q.is === 'vacant' && L.shops && rnd(q.seed, 83) < .55 && !L.shut) { const x = u0 + q.i * b + pw + .35, y = (L.fall ? Math.min(z, L.fall(x)) : z) + 1.35; D.rect(f, x, y, x + 1.1, y + .62, -.06, st('#eceae2', { r: .7 })); write(D, onWall(f, x + .08, y + .2, x + 1.02, y + .5, -.05), 'FOR LEASE', '#a8231c', { font: 'heavy', type: 'vacant' }); }
    if (!q.t || L.tub) continue; let x0 = u0 + q.i * b + pw, x1 = u0 + (q.i + q.n) * b;
    if (L.grand) { const c = u0 + (u1 - u0) * L.grand.at, h = L.grand.w / 2 + .1; if (x0 < c + h && x1 > c - h) { if (c - h - x0 > x1 - c - h) x1 = c - h; else x0 = c + h; if (x1 - x0 < 1.2) continue; } }      // not across the big door
    const w = hand(q.t, q.is, L.font), r = rnd(q.seed, 71), [c, k] = BOARD[Math.floor(rnd(q.seed, 72) * BOARD.length)], bare = q.own || r < .3 && !L.arcade, m = (x0 + x1) / 2;
    if (!bare) D.block(f, x0 + .05, g - .72, x1 - .05, g - .14, .06, .11, st(c, { r: .6 })); write(D, onWall(f, Math.max(x0 + .15, m - 4), g - .7, Math.min(x1 - .15, m + 4), g - .16, bare ? .075 : .125), w.say, bare ? readable(ink, L.arcade ? L.c || '#8a4b3a' : L.s || '#22282a') : k, { ...w, lit: 1, type: q.is });
  }
  if (!hang || !list.some((q) => q.own)) return; const u = u0 + (u1 - u0) * (.2 + .6 * rnd(id, 77)), y = g + .15, q = hang[3] || 1, H = .2 * q, board = st(hang[0], { r: .6 }), tube = st(hang[1] || ink, { r: .4, glow: 2.2 }), t = hang[2] || name.split(' ')[0], W = [...t].length * .3 * q + .2;
  s.rod(f(u, y + W + .12, 0), f(u, y + W + .12, .45 + .7 * q), .03, IRON, 6); for (const d of [.45, .3 + .7 * q]) s.rod(f(u, y + W, d), f(u, y + W + .12, d), .012, IRON, 4);
  D.block(f, u - .06, y, u + .06, y + W, .38, .38 + .7 * q, board); for (const e of [-1, 1]) [...t].forEach((c, k) => neon(s, (x, zz) => f(u + e * .085, zz, .38 + .35 * q - e * (x - H * (HAN[c] ? .5 : .25))), c, 0, y + W - .1 - (k + 1) * .3 * q + .08 * q, H, tube));
}

// An iron fire escape: a landing at every upper floor, stairs between them.
export function escape(s, f, u, g, fh, n) { const L = 3.2, o = 1.05; for (let k = 1; k <= n; k++) { const z = g + (k - 1) * fh + .35; for (const d of [.05, .4, .75, o]) s.rod(f(u, z, d), f(u + L, z, d), .025, IRON, 4); for (let i = 0; i <= 8; i++) s.rod(f(u + L * i / 8, z, .05), f(u + L * i / 8, z, o), .014, IRON, 3); for (const h of [.5, 1]) { s.rod(f(u, z + h, o), f(u + L, z + h, o), .02, IRON, 4); for (const e of [0, L]) s.rod(f(u + e, z + h, 0), f(u + e, z + h, o), .02, IRON, 4); } for (const e of [0, L / 2, L]) s.rod(f(u + e, z, o), f(u + e, z + 1, o), .02, IRON, 4); if (k < n) { const a = k % 2 ? .5 : L - .5, b = L - a; for (const d of [.42, .9]) s.rod(f(u + a, z, d), f(u + b, z + fh, d), .03, IRON, 4); for (let i = 1; i < 10; i++) s.rod(f(u + a + (b - a) * i / 10, z + fh * i / 10, .42), f(u + a + (b - a) * i / 10, z + fh * i / 10, .9), .018, IRON, 3); } } }

// The old house behind a shop front, its gable to the street: b.gable = [wall, how far back, how deep, height of the ridge, wall colour, roof colour]
function house(F, f, z, [, d0, deep, h, c, r]) {
  const wall = st(c, { r: .9 }), roof = st(r, { r: .95 }), m = f.l / 2, a = -d0, b = -d0 - deep, z0 = z - .9;
  for (const [d, l, q] of [[a, .35, f.l - .35], [b, f.l - .35, .35]]) F.quad(f(l, z0, d), f(q, z0, d), f(q, z, d), f(l, z, d), wall).tri(f(l, z, d), f(q, z, d), f(m, z + h, d), wall);
  if (h > 2) { F.rect(f, m - .62, z + .2, m + .62, z + 1.72, a + .03, st('#e6e2d8', { r: .8 })); F.rect(f, m - .5, z + .32, m + .5, z + 1.6, a + .05, PANES[1]); }
  for (const [u, t] of [[f.l - .1, 1], [.1, -1]]) { const e = z - .3 * h / m, P = (k, d) => k ? f(m, z + h + .12, d) : f(u, e, d), [p, q] = t > 0 ? [a + .4, b - .3] : [b - .3, a + .4]; F.quad(P(0, p), P(0, q), P(1, q), P(1, p), roof); }      // once: it is seen from both sides
}

// One tall window with a round top that takes in several floors: b.big = [wall, where along it, width, foot, spring of the arch]
function bigWindow(F, D, f, [, m, w, y0, y1], L, id) {
  const trim = st(L.t, { r: .8 }), bar = st('#23282a', { r: .55 }), r = w / 2, N = 16, P = (k, R) => { const a = k / N * Math.PI; return [m - Math.cos(a) * R, y1 + Math.sin(a) * R]; }, d = .26;
  for (let j = 0, n = Math.round((y1 - y0) / 1.6), c = Math.round(w / 1.5); j < n; j++) for (let i = 0; i < c; i++) F.rect(f, m - r + w * i / c, y0 + (y1 - y0) * j / n, m - r + w * (i + 1) / c, y0 + (y1 - y0) * (j + 1) / n, d, pick(PANES, .2, id, i, j, 61));
  for (let k = 0; k < N; k++) { F.tri(f(m, y1, d), f(...P(k + 1, r), d), f(...P(k, r), d), pick(PANES, .2, id, k >> 2, 62)); F.quad(f(...P(k, r), d + .1), f(...P(k + 1, r), d + .1), f(...P(k + 1, r + .45), d + .1), f(...P(k, r + .45), d + .1), trim).quad(f(...P(k, r + .45), d + .1), f(...P(k + 1, r + .45), d + .1), f(...P(k + 1, r + .45), 0), f(...P(k, r + .45), 0), trim); }
  for (const e of [-1, 1]) F.block(f, m + e * (r + .225) - .225, y0, m + e * (r + .225) + .225, y1, 0, d + .1, trim, { ends: true }); F.block(f, m - r - .6, y0 - .3, m + r + .6, y0, 0, d + .25, trim, { ends: true });
  for (let i = 1, c = Math.round(w / 1.5); i < c; i++) { const u = m - r + w * i / c, h = Math.sqrt(Math.max(0, r * r - (u - m) ** 2)); D.block(f, u - .04, y0, u + .04, y1 + h, d, d + .07, bar); } for (let j = 1, n = Math.round((y1 - y0) / 1.6); j <= n; j++) D.block(f, m - r, y0 + (y1 - y0) * j / n - .04, m + r, y0 + (y1 - y0) * j / n + .04, d, d + .07, bar);
}

// The strips of a shared wall that the neighbour doesn't cover after all: [wall, from, to, foot, how far the neighbour reaches before it if that is less than REACH]. The neighbour stands up to 30 cm away, so a strip that ended
// level with its corner left a slit into the gap between the two. Each strip goes on behind that corner and turns out there, up to the neighbour's wall.
export const BEHIND = .35, REACH = .3;
function nooks(F, D, f, strips, lo, top, skin) {
  for (const [, u, v, foot_, gap = REACH] of strips) {
    const foot = foot_ ?? lo;
    const ends = [[u, -1], [v, 1]].map(([at, way]) => { const to = Math.min(f.l, Math.max(0, at + way * (gap ? BEHIND : 0))), next = strips.find((q) => Math.abs(q[way > 0 ? 1 : 2] - at) < .02); return { at, way, to, high: next ? next[3] ?? lo : top }; });      // beside another strip only as high as that one's foot
    const [a, c] = ends.map((e) => e.high === top ? e.to : e.at); F.rect(f, a, foot, c, top, 0, skin);
    for (const { at, way, to, high } of ends) { if (!gap || Math.abs(to - at) < .05 || high - foot < .05) continue; if (high !== top) F.rect(f, Math.min(at, to), foot, Math.max(at, to), high, 0, skin); const [d, g] = way > 0 ? [0, gap] : [gap, 0]; D.quad(f(to, foot, d), f(to, foot, g), f(to, high, g), f(to, high, d), skin); }
  }
}

// A whole building. b.o: outline, counter-clockwise. b.z: lowest ground, street level, roof. b.e: one entry per wall:
// 'f' front on a street, 'u' the same above a lower part, 'r' free wall with plain windows, 'q' free blank wall, or the height above which a shared wall shows.
// b.bare: [wall, from, to, foot, gap], the strips of a shared wall that show below that height too, from tools/side-walls.mjs
// b.l: the look, or a list of looks that share the main front, each with its part `p` of the width, from left to right.
export function building(F, D, d, b, id) {
  WAYS.length = 0; const [lo, z, top] = b.z, N = b.o.length, wall = (i) => frame(b.o[i], b.o[(i + 1) % N]), all = EXTRA.sprayed?.(b) ? [].concat(b.l).map((l) => ({ ...l, sprayed: true })) : [].concat(b.l), main = all.length > 1 ? b.main ?? b.e.reduce((m, e, i) => e === 'f' && (m < 0 || len(b.o[i], b.o[(i + 1) % N]) > len(b.o[m], b.o[(m + 1) % N])) ? i : m, -1) : -1, bend = (i, j) => { const p = b.o[i], q = b.o[j], r = b.o[(j + 1) % N], x = (q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]); return x / (len(p, q) * len(q, r)); };
  const joins = b.low && new Map();
  for (let i = 0; i < N; i++) {
    const f = wall(i), e = b.e[i], shops = b.shops?.[i], L = open_({ ...all[i === main ? 0 : b.end?.[i] ?? 0], ...b.own?.[i] }, shops), prev = (i + N - 1) % N, next = (i + 1) % N, turn = (a, c) => { const t = bend(a, c); return t > .05 ? t / (1 + Math.sqrt(Math.max(0, 1 - t * t))) : 0; };
    const open = (j) => b.e[j] === 'f' || b.e[j] === 'u';
    if (open(i) && f.l > .8) { const m0 = open(prev) ? turn(prev, i) : 0, m1 = open(next) ? turn(i, next) : 0; if (i === main && all.length > 1) { let u = 0; all.forEach((K, k) => { const v = k === all.length - 1 ? f.l : u + K.p * f.l; facade(F, D, d, f, u, v, { lo, z, top: top + (K.up || 0) }, open_(K, between(shops, u / f.l, v / f.l)), id * 10 + k, { m0: k ? 0 : m0, m1: k === all.length - 1 ? m1 : 0 }); if (K.up) F.rect(f, u, top, v, top + K.up, -6, wallOf(K)); u = v; }); } else { const y = b.s?.[i] ?? z; facade(F, D, d, f, 0, f.l, { lo, z: y, top }, y === z ? L : { ...L, fall: b.fall?.[i], n: Math.max(1, L.n + Math.round((z - y) / ((top - z - (L.g || 4.6)) / Math.max(1, L.n)))) }, id * 10 + 5 + i, { m0, m1, above: e === 'u' }); } }
    else if (e === 'r' && f.l > 3) {
      // A lower wing against the whole back wall replaces the yard below
      // the first row of windows. Draw that wall once, up to the same sill.
      const sill = z + (L.g || 4.6);
      const joined = b.low?.find(([o, h, free = []]) => h >= sill && h <= top && o.some((p, j) => {
        if (free.includes(j) || len(p, b.o[next]) || len(o[(j + 1) % o.length], b.o[i])) return false;
        joins.set(p, sill);
        return true;
      }));
      facade(F, D, d, f, 0, f.l, { lo: joined ? joined[1] : lo, z, top }, { ...L, c: L.back || L.c, fin: L.fin === 'stone' ? 'brick' : L.fin }, id * 10 + 5 + i, { plain: true, above: !!joined });
    }
    else {
      const from = typeof e === 'number' ? e : lo - .4, roof = top + (L.par ?? .9);
      if (roof > from) {
        const skin = st(L.back || L.c, { r: .9, finish: WALL[L.fin === 'stone' || !L.fin ? 'brick' : L.fin] });
        F.rect(f, 0, from, f.l, roof, 0, skin);
        // Close the parapet down to the roof on the inside. Without it the
        // back of this wall and the neighbour's paint both show from the roof.
        F.block(f, 0, roof - .1, f.l, roof + .03, -.35, .03, TAR);
        if (roof > top) {
          // At an acute corner the inside edge meets the next wall sooner.
          const trim = a => Math.sin(a) > 0 ? Math.max(0, -.35 / Math.tan(a)) : 0;
          const left = trim(f.a - wall(prev).a), right = f.l - trim(wall(next).a - f.a);
          if (right > left) F.quad(f(right, top, -.35), f(left, top, -.35), f(left, roof + .03, -.35), f(right, roof + .03, -.35), skin);
        }
      }
    }
    if (b.bare) nooks(F, D, f, b.bare.filter((q) => q[0] === i), lo - .4, Math.min(e, top), st(L.back || L.c, { r: .9, finish: WALL[L.fin === 'stone' || !L.fin ? 'brick' : L.fin] }));
    if (b.tags || b.walk) EXTRA.tags?.(F, D, f, i, b, id, L);
    if (d && b.patio?.[0] === i) patio(D, d, f, 0, f.l, z, b.patio);
    if (d && b.esc?.[0] === i) escape(d, f, b.esc[1], z + (L.g || 4.6), (top - .35 - z - (L.g || 4.6)) / L.n, L.n);
  }
  if (b.crown) crown(F, D, b, top + (all[0].par ?? .9), id); else F.flat(b.o.map(([x, y]) => [x, y, top]), ROOF);
  for (const [o, roof, free = []] of b.low || []) {
    const skin = st(all[0].back || all[0].c, { r: .9, finish: FINISH.brick }), K = { ...all[0], c: all[0].back || all[0].c, fin: all[0].fin === 'stone' ? 'brick' : all[0].fin, par: .3, g: 4.4, n: Math.max(0, Math.round((roof - z - 4.4) / 3.9)) };
    F.flat(o.map(([x, y]) => [x, y, roof]), ROOF); o.forEach((p, i) => { const f = frame(p, o[(i + 1) % o.length]); free.includes(i) && roof - z > 4 ? facade(F, D, d, f, 0, f.l, { lo, z, top: roof }, K, id * 10 + 40 + i, { plain: true }) : F.rect(f, 0, lo - .4, f.l, joins.get(p) ?? roof, 0, skin); });
  }
  if (b.giant) EXTRA.giant?.(F, D, wall, b);
  if (b.gable) house(F, wall(b.gable[0]), top + (all[0].par ?? .9), b.gable);
  if (b.big) bigWindow(F, D, wall(b.big[0]), b.big, all[0], id);
  for (const [o, z0, z1] of b.up || []) { const g = st('#8d9292', { r: .8 }), foot = Math.max(top, ...b.up.map((u) => u[2] < z0 + .3 ? u[2] : 0)); F.prism(o, Math.min(z0, foot) - .05, z1, g, ROOF); if (z1 - z0 > 2.4) for (let i = 0; i < o.length; i++) { const f = frame(o[i], o[(i + 1) % o.length]); if (f.l > 3) for (let k = 0, n = Math.round(f.l / 3.2); k < n; k++) F.rect(f, f.l * (k + .15) / n, z0 + .9, f.l * (k + .85) / n, z1 - .5, .03, pick(PANES, .3, id, i, k)); } }
}

// A roof that curves or leans inward, with rows of dormers: b.crown = { c: colour, p: [[how far in, how high], ...], dorm: [[height, width, height of the window, round top], ...],
// b: metres between them, rail: colour of an iron railing on top, glass: 1 for a glazed one }
function inset(o, d) { const n = o.length; return o.map((p, i) => { const a = o[(i + n - 1) % n], c = o[(i + 1) % n], u = [p[0] - a[0], p[1] - a[1]], v = [c[0] - p[0], c[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), m = [-u[1] / lu - v[1] / lv, u[0] / lu + v[0] / lv], q = 2 / Math.max(.35, m[0] * m[0] + m[1] * m[1]); return [p[0] + m[0] * q * d, p[1] + m[1] * q * d]; }); }
function crown(F, D, b, z, id) {
  const C = b.crown, N = b.o.length, skin = C.glass ? st(C.c, { r: .08, m: .5 }) : st(C.c, { r: .7 }), rib = st(C.t || C.c, { r: .6 }), rings = C.p.map(([d, h]) => inset(b.o, d).map(([x, y]) => [x, y, z + h])), at = (h) => { const k = Math.max(1, C.p.findIndex((q) => q[1] >= h)), [a, c] = [C.p[k - 1], C.p[k]]; return a[0] + (c[0] - a[0]) * (h - a[1]) / (c[1] - a[1] || 1); };
  for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < N; i++) { const j = (i + 1) % N; F.quad(rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i], skin); }
  F.flat(rings.at(-1), ROOF);
  for (let i = 0; i < N; i++) {
    const f = frame(b.o[i], b.o[(i + 1) % N]); if (f.l < 2) continue;
    if (C.glass) { const n = Math.max(1, Math.round(f.l / 1.6)), [p, q] = [rings[0], rings.at(-1)], L = (a, c, t) => a.map((v, k) => v + (c[k] - v) * t); for (let k = 0; k <= n; k++) { const j = (i + 1) % N, a = L(p[i], p[j], k / n), c = L(q[i], q[j], k / n); D.quad([a[0], a[1], a[2] + .03], [a[0] + (p[j][0] - p[i][0]) / f.l * .08, a[1] + (p[j][1] - p[i][1]) / f.l * .08, a[2] + .03], [c[0] + (p[j][0] - p[i][0]) / f.l * .08, c[1] + (p[j][1] - p[i][1]) / f.l * .08, c[2] + .03], [c[0], c[1], c[2] + .03], rib); } continue; }
    for (const [h, w, hh, round, bw = C.b] of C.dorm || []) { const n = Math.max(1, Math.round((f.l - 1) / bw)), out = -at(h) + .12; for (let k = 0; k < n; k++) {
      const u = .5 + (f.l - 1) * (k + .5) / n, z0 = z + h, z1 = z0 + hh, back = -at(Math.min(h + hh + (round ? w / 2 : 0) + .2, C.p.at(-1)[1])) - .1; if (n > 1 && (u - w / 2 < at(h) || u + w / 2 > f.l - at(h))) continue;
      F.block(f, u - w / 2 - .14, z0 - .1, u + w / 2 + .14, z1 + .12, back, out, rib, { ends: true }); F.rect(f, u - w / 2, z0, u + w / 2, z1, out + .02, pick(PANES, .3, id, i, k, Math.round(h * 10))); D.rect(f, u - w / 2, z0 + hh * .5 - .03, u + w / 2, z0 + hh * .5 + .03, out + .04, rib);
      if (round) { const S = (m, r, d) => f(u - Math.cos(m * Math.PI / 6) * r, z1 + Math.sin(m * Math.PI / 6) * r, d); for (let m = 0; m < 6; m++) { F.tri(f(u, z1, out + .14), S(m + 1, w / 2, out + .14), S(m, w / 2, out + .14), PANES[1]); F.quad(S(m, w / 2, out + .14), S(m + 1, w / 2, out + .14), S(m + 1, w / 2 + .16, out + .14), S(m, w / 2 + .16, out + .14), rib); F.quad(S(m, w / 2 + .16, out + .14), S(m + 1, w / 2 + .16, out + .14), S(m + 1, w / 2 + .16, back), S(m, w / 2 + .16, back), rib); } }
    } }
    if (C.rail) { const [a, c] = [rings.at(-1)[i], rings.at(-1)[(i + 1) % N]], l = Math.hypot(c[0] - a[0], c[1] - a[1]), g = frame(a, c), iron = st(C.rail, { r: .6 }); for (const h of [.1, 1.2]) D.rect(g, 0, a[2] + h, l, a[2] + h + .08, 0, iron).rect(g, 0, a[2] + h, l, a[2] + h + .08, -.05, iron); for (let u = 0; u < l; u += 1.4) { D.rect(g, u, a[2], u + .08, a[2] + 1.5, .01, iron); for (const [x0, x1] of [[u, u + 1.4], [u + 1.4, u]]) D.quad(g(x0, a[2] + .1, 0), g(x0 + .08, a[2] + .1, 0), g(x1 + .08, a[2] + 1.2, 0), g(x1, a[2] + 1.2, 0), iron); } }
  }
}

// What is there at any distance: walls and roofs to bump into, and the light from the shop windows on the sidewalk.
function footing(s, b) {
  const [lo, z, top] = b.z, L = [].concat(b.l)[0]; s.solid(b.o, top);
  // on a slope every street has its own ground floor
  if (b.slope) { b.s = {}; b.fall = {}; b.o.forEach((p, i) => { const f = frame(p, b.o[(i + 1) % b.o.length]), g = (u) => { const [x, y] = f(u, 0, 1.2); return s.terrain.ground(x, y) + .15; }; if (b.e[i] === 'f' && f.l > 5) { b.s[i] = Math.max(...[.05, .25, .5, .75, .95].map((t) => g(f.l * t))); b.fall[i] = (u) => Math.max(g(u - 1), g(u), g(u + 1)); } }); } for (const [o, roof] of b.low || []) s.solid(o, roof); for (const [o, , z1] of b.up || []) s.solid(o, z1);
  b.o.forEach((p, i) => { if (b.e[i] !== 'f' || (b.shops?.[i] ? b.shops[i].every((q) => q.is === 'vacant') : L.kind === 'empty')) return; const f = frame(p, b.o[(i + 1) % b.o.length]); for (let u = 3; u < f.l - 1; u += 6.5) { const [x, y] = f(u, z, 1.2); s.lamp(x, y, z + 2.6, 2.6, { reach: 5.5, power: .55, glow: false }); } });
}

// Whole streets. From far away a simple shape stands there, see later.js.
const NONE = new Proxy({}, { get: (_, k) => k === 'far' ? undefined : () => NONE });      // takes the fine parts and drops them
export function rows(s, list) {
  return later(s, list.map((b, i) => {
    const id = (b.id || 0) + i, at = [0, 1].map((k) => b.o.reduce((n, p) => n + p[k], 0) / b.o.length); footing(s, b);
    const draw = (site, fine) => { const F = fine ? NONE : new Front(site), D = fine ? new Front(site) : NONE; building(F, D, fine ? site : NONE, b, id); if (fine && b.walk) EXTRA.left?.(D, site, b, id); if (!fine) F.done(); else D.done(); };
    return { at: [...at, b.z[1] + 5], r: Math.max(...b.o.map((p) => len(p, at))), near: (site) => draw(site, false), fine: (site) => draw(site, true), far: (site) => { const F = new Front(site); F.far = true; building(F, NONE, null, b, id); F.done(); } };
  }));
}
