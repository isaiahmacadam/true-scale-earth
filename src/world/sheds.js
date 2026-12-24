// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Sheds, workshops and halls whose roofs were read from the laser scan by pipeline/roofs.py. A model file gives the shapes and a
// few words on how each one looks; this file puts walls, doors, shop windows, awnings and roof edges on them. Knows nothing about
// any one city. 3D made with: Claude Opus 5.6
import { Front, frame, inset, pick, rnd, len } from './front.js';
import { FINISH, Site } from './site.js';
import { later } from './later.js';
import { letters, textWidth } from './oldfront.js';

const styles = new Map(); export const st = (c, o = {}) => { const k = c + JSON.stringify(o); if (!styles.has(k)) styles.set(k, { c, r: .8, ...o }); return styles.get(k); };
const WALL = { rib: { finish: FINISH.ribs, r: .6, m: .15 }, slat: { finish: FINISH.boards, r: .85 }, panel: { finish: FINISH.panels, r: .7 }, plain: { finish: FINISH.concrete, r: .9 }, brick: { finish: FINISH.brick, r: .9 }, painted: { finish: FINISH.painted, r: .9 } };
// what can be seen through a pane: the first has the light on after dark
export const PANES = [st('#5a4630', { r: .1, m: .35, glow: 1 }), st('#26323a', { r: .06, m: .5 }), st('#334048', { r: .06, m: .5 }), st('#1e282d', { r: .07, m: .5 }), st('#3d4a50', { r: .08, m: .45 })];
export const STEEL = st('#7d8386', { r: .5, m: .5 }), DARK = st('#23272a', { r: .6, m: .3 }), TAR = st('#6a6964', { r: .97 }), WOOD = st('#6f5b45', { r: .9 });

// The same walls for a look from far away: a window is a dark patch on the wall instead of an opening, and there are no bars.
class Plain extends Front {
  constructor(site) { super(site); this.plain = true; }
  hole(f, u0, z0, u1, z1, [x0, y0, x1, y1], deep, { wall, pane, d = 0 }) { return this.rect(f, u0, z0, u1, z1, d, wall).rect(f, x0, y0, x1, y1, d + .06, pane || DARK); }
  bar() { return this; }
}

const wallOf = (L) => st(L.w, WALL[L.fin || 'rib']);
const slope = (f) => { let [x, y, z] = [0, 0, 0]; for (let i = 0; i < f.length; i++) { const a = f[i], b = f[(i + 1) % f.length]; x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); } return Math.hypot(x, y) / Math.abs(z || 1e-9); };

// A sloping awning in stripes along a wall, on a thin frame, with a loose edge in front.
export function awning(F, D, f, u0, u1, z, colours, { out = 1.9, drop = .75, stripe = .55 } = {}) {
  const n = Math.max(1, Math.round((u1 - u0) / stripe)), w = (u1 - u0) / n, one = colours.length < 2 || F.plain, S = colours.map((c) => st(c, { r: .92 }));
  for (let i = 0; i < (one ? 1 : n); i++) { const a = one ? u0 : u0 + i * w, b = one ? u1 : a + w, s = S[i % S.length]; F.quad(f(a, z - drop, out), f(b, z - drop, out), f(b, z, .07), f(a, z, .07), s).rect(f, a, z - drop - .26, b, z - drop, out, s); }
  for (const u of [u0, u1]) F.tri(f(u, z - drop, out), f(u, z, .07), f(u, z - drop, .07), S[0]);
  for (let u = u0 + .1; u < u1; u += 3.2) D.bar(f, u - .02, z - drop - .05, u + .02, z - drop, .07, out - .05, STEEL);
}

// the bars of a window or door in front of its pane
const bars = (D, f, [x0, y0, x1, y1], cols, rows, d, s, w = .07) => { D.rect(f, x0, y0, x0 + w, y1, d, s).rect(f, x1 - w, y0, x1, y1, d, s).rect(f, x0, y0, x1, y0 + w, d, s).rect(f, x0, y1 - w, x1, y1, d, s); for (let i = 1; i < cols; i++) { const u = x0 + (x1 - x0) * i / cols; D.rect(f, u - w / 3, y0, u + w / 3, y1, d, s); } for (let i = 1; i < rows; i++) { const z = y0 + (y1 - y0) * i / rows; D.rect(f, x0, z - w / 3, x1, z + w / 3, d, s); } };

// One bay of a ground floor between u0 and u1, from the street up to `top`.
function bay(F, D, f, u0, u1, z, top, kind, L, wall, id) {
  const trim = st(L.t || '#d9d6cb', { r: .6 }), m = (u0 + u1) / 2, w = u1 - u0, foot = z - .6, deep = .16, pane = pick(PANES, .45, ...id);
  if (kind === 'wall') return F.rect(f, u0, foot, u1, top, 0, wall);
  if (kind === 'open') { const o = doorway(u0, u1, z, top); F.hole(f, u0, foot, u1, top, o, WALLS, { wall, side: trim, pane: null }); D.block(f, o[0] - .14, z, o[0], o[3] + .14, 0, .06, trim).block(f, o[2], z, o[2] + .14, o[3] + .14, 0, .06, trim).block(f, o[0], o[3], o[2], o[3] + .14, 0, .06, trim); return; }
  if (kind === 'load') { const h = Math.min(w * .42, 1.7), y = Math.min(top - .35, z + 3), c = st(pick(L.doors || ['#b9402e', '#d9a62e', '#2f5d86', '#53684a'], .25, ...id, 4), { r: .7, finish: FINISH.slats }); F.hole(f, u0, foot, u1, top, [m - h, z, m + h, y], .22, { wall, pane: c }); D.block(f, m - h - .2, y + .05, m + h + .9, y + .15, 0, .1, DARK); return; }
  const door = kind === 'door', h = door ? Math.min(.95, w * .4) : w / 2 - .22, y0 = door ? z : z + .55, y1 = Math.min(top - (L.raft ? .1 : .3), z + (door ? 2.5 : 2.95)), o = [m - h, y0, m + h, y1]; F.hole(f, u0, foot, u1, top, o, deep, { wall, side: trim, pane });
  bars(D, f, o, door ? 2 : Math.max(2, Math.round(h * 2 / .8)), door ? 1 : 3, -deep + .05, door ? st((L.doors || ['#b9402e'])[0], { r: .6 }) : trim, door ? .13 : .08);
  if (door) D.block(f, m + .08, z + .95, m + .12, z + 1.3, -deep + .05, -deep + .1, STEEL); else D.block(f, m - h - .06, y0 - .1, m + h + .06, y0, 0, .1, trim);
}

// A doorway that stands open, for halls that can be walked into (`open` in the model file, see hall.js): its opening, and how thick the wall is there.
export const WALLS = .3, doorway = (u0, u1, z, top) => { const m = (u0 + u1) / 2, h = Math.min(1.35, (u1 - u0) / 2 - .3); return [m - h, z - .6, m + h, Math.min(top - .3, z + 2.75)]; };
// What stands along the ground floor of an outer wall w: { n bays, c wide each, kinds, z, top }. id: [building, wall]
export function ground(w, L, g, id) {
  const l = len([w[0], w[1]], [w[2], w[3]]), low = Math.min(w[6], w[7]), z = Math.max(g, w[4]), n = Math.max(1, Math.round(l / (L.bay || 3.6))), set = MIX[(L.sides || {})[id[1]] || L.g || 'back'], open = (L.open || {})[id[1]] || [];
  return { n, c: l / n, z, top: Math.min(z + (L.floors ? (low - z) / L.floors : 3.7), low - .05), low, l, set, kinds: Array.from({ length: n }, (_, i) => open.includes(i) ? 'open' : set[Math.floor(rnd(...id, i, 1) * set.length)]) };
}
// the pieces of that wall that stop you: all of it but the open doorways
function stops(w, L, g, id) {
  const { kinds, c, z, top, l } = ground(w, L, g, id), at = (u) => [w[0] + (w[2] - w[0]) * u / l, w[1] + (w[3] - w[1]) * u / l], out = []; let from = 0;
  kinds.forEach((k, i) => { if (k !== 'open') return; const [a, , b] = doorway(i * c, i * c + c, z, top); out.push([from, a]); from = b; }); return [...out, [from, l]].map(([a, b]) => [...at(a), ...at(b), Math.max(w[6], w[7])]);
}

const MIX = { shop: ['pane', 'pane', 'door', 'pane', 'load'], work: ['load', 'wall', 'pane', 'wall', 'door'], back: ['wall', 'pane', 'wall', 'wall', 'door'], blank: ['wall'], glass: ['pane', 'pane', 'pane', 'door'] };

// One outer wall: [ax, ay, bx, by, foot a, foot b, top a, top b]. The top may slope.
function outer(F, D, s, w, L, g, id) {
  const f = frame([w[0], w[1]], [w[2], w[3]]), l = f.l, [a, b] = [w[6], w[7]], low = Math.min(a, b), wall = wallOf(L), z = Math.max(g, w[4]), hang = w[4] > g + 2;
  const cap = (y0, u0, u1) => { const t = (u) => a + (b - a) * u / l; if (Math.max(t(u0), t(u1)) - y0 > .02) F.quad(f(u0, y0), f(u1, y0), f(u1, Math.max(y0, t(u1))), f(u0, Math.max(y0, t(u0))), wall); };
  if (hang || l < 2.6 || low - z < (L.raft ? 1.9 : 2.6)) { F.quad(f(0, hang ? w[4] : z - .6), f(l, hang ? w[5] : z - .6), f(l, b), f(0, a), wall); return edge(F, f, a, b, L); }
  const { n, c, top, set, kinds } = ground(w, L, g, id), shopping = set === MIX.shop || set === MIX.glass;
  kinds.forEach((k, i) => bay(F, D, f, i * c, (i + 1) * c, z, top, k, L, wall, [...id, i]));
  if (L.base) for (let i = 0; i < n; i++) if (kinds[i] === 'wall') F.rect(f, i * c, z - .6, (i + 1) * c, z + 1, .055, st(L.base, { r: .8 }));
  // above the ground floor: rows of windows where there is room
  let y = top; const floors = L.up === 0 ? 0 : L.floors ? L.floors - 1 : Math.max(0, Math.floor((low - top - .5) / 2.9)), fh = floors ? (low - top - .2) / floors : 0;
  for (let k = 0; k < floors; k++, y += fh) for (let i = 0; i < n; i++) { const u = i * c, on = rnd(...id, i, k, 7) < (L.up ?? .7), e = Math.min(1.15, c * .34), m = u + c / 2, o = [m - e, y + fh * .28, m + e, y + fh * .28 + Math.min(1.7, fh * .6)]; if (!on) { F.rect(f, u, y, u + c, y + fh, 0, wall); continue; } const trim = st(L.t || '#d9d6cb', { r: .6 }); F.hole(f, u, y, u + c, y + fh, o, .12, { wall, side: trim, pane: pick(PANES, .3, ...id, i, k) }); bars(D, f, o, 3, 2, -.07, trim, .07); }
  cap(y, 0, l);
  if (L.gable && Math.abs(a - b) > 1.5) { const t = st(L.gable, { r: .5 }), hi = a > b ? 0 : l, sl = (b - a) / l, m = Math.min(l - .5, (Math.max(a, b) - y - 1) / Math.abs(sl)); if (m > 1.2) { const u = (q) => hi ? hi - q : q, h = (q) => a + sl * u(q) - .55, P = [f(u(.25), y + .25, .06), f(u(m), y + .25, .06), f(u(m), Math.max(y + .3, h(m)), .06), f(u(.25), h(.25), .06)]; hi ? F.quad(P[1], P[0], P[3], P[2], PANES[2]) : F.quad(P[0], P[1], P[2], P[3], PANES[2]); for (let q = .25; q <= m; q += Math.max(.8, (m - .25) / Math.max(1, Math.round((m - .25) / 1.3)))) D.bar(f, u(q) - .05, y + .25, u(q) + .05, Math.max(y + .3, h(q)), .06, .13, t); D.bar(f, Math.min(u(.25), u(m)), y + .2, Math.max(u(.25), u(m)), y + .3, .06, .13, t); } }
  // awnings run over neighbouring shop windows; each stretch has its own colours
  if (L.aw && shopping && !(L.bare || []).includes(id[1])) for (let i = 0; i < n;) { if (kinds[i] === 'wall' || kinds[i] === 'load') { i++; continue; } let j = i; while (j < n && j - i < 5 && kinds[j] !== 'wall' && kinds[j] !== 'load') j++; const q = L.aw[Math.floor(rnd(...id, i, 5) * L.aw.length)]; if (q) awning(F, D, f, i * c + .1, j * c - .1, Math.min(z + 3.55, low - .1), q); i = j; }
  if (shopping || set === MIX.work) for (let u = Math.min(l / 2, 4); u < l - 1; u += 10) { const [x, y0] = f(u, z, 1.1); s.lamp(x, y0, z + 2.8, 2.8, { reach: 7, power: .6, glow: false }); D.rod?.(f(u, z + 3.1, 0), f(u, z + 3.1, .7)); }
  edge(F, f, a, b, L);
}
// the edge of a roof seen from below: a narrow board that stands out from the wall
function edge(F, f, a, b, L) { const s = st(L.e || L.r, { r: .7 }), o = .22, h = .24; F.quad(f(0, a - h, o), f(f.l, b - h, o), f(f.l, b + .06, o), f(0, a + .06, o), s); if (!F.plain) F.quad(f(0, a + .06, o), f(f.l, b + .06, o), f(f.l, b + .06, -.05), f(0, a + .06, -.05), s).quad(f(0, a - h, -.01), f(f.l, b - h, -.01), f(f.l, b - h, o), f(0, a - h, o), s); }

// Boards with the names of the shops, above the awnings of the longest walls that have room for one.
function boards(D, L, list, g) {
  const room = list.filter((w) => w[8] && Math.min(w[6], w[7]) - Math.max(g, w[4]) > 4.55 && w[4] < g + 1).map((w) => [w, len([w[0], w[1]], [w[2], w[3]])]).sort((a, b) => b[1] - a[1]);
  [L.name].flat().forEach((t, i) => { const [w, l] = room[i] || []; if (!w) return; const h = Math.min(.4, (l - 1.4) / textWidth(t, 1)), wide = textWidth(t, h), u = (l - wide) / 2, f = frame([w[0], w[1]], [w[2], w[3]]), z = Math.max(g, w[4]) + 3.8, dark = i % 2 === 0; D.block(f, u - .35, z, u + wide + .35, z + .68, .02, .12, st(dark ? '#2b2f31' : '#efe9da', { r: .7 })); letters(D, f, t, u, z + (.68 - h) / 2, h, .15, st(dark ? '#f1e9d2' : '#7a2f28', { r: .6, glow: dark ? .35 : 0 }), 1.7); });
}

// What a floating building stands on: a deck that reaches a little further than each of its roofs, `out` metres, on black floats.
function raft(F, f, g, out) { const p = inset(f, -out); F.prism(p.map(([x, y]) => [x, y]), g - 1, g - .06, st('#2b2d2d', { r: .8 }), st('#857a69', { r: .92, finish: FINISH.boards })); }

// A list of buildings. `body` holds what is always drawn, `fine` what is drawn from close by; both are Fronts.
function sheds(s, F, D, list, from = 0) {
  list.forEach((b, i) => {
    const k = from + i;
    const L = b.l, run = b.t || 0, flat = st(L.tar || '#83817a', { r: .96 }), sheet = st(L.r, { ...(L.rf === 'shingle' ? { finish: FINISH.shingles, r: .95 } : { finish: FINISH.ribs, r: .55, m: .2 }), run }), g = b.g !== undefined ? b.g + (b.lift || 0) : s.terrain.level(b.f[0][0][0], b.f[0][0][1]) + .12;
    for (const f of b.f) { const q = slope(f); q > 1.1 && L.steep ? F.flat(f, pick(PANES, .4, k, f.length)) : F.flat(f, q > .06 || L.metal ? sheet : flat); s.roofs.push(f.reduce((n, p) => n + p[2], 0) / f.length, 1, f.length, ...f.flatMap(([x, y]) => [x, y]), 0); }
    if (L.name) boards(D, L, b.w || [], g);
    if (L.raft) for (const f of b.f) raft(F, f, g, L.raft);
    (b.w || []).forEach((w, i) => {
      if (w[0] === w[2] && w[1] === w[3]) return;
      const f = frame([w[0], w[1]], [w[2], w[3]]); if (w[8]) { for (const p of stops(w, L, g, [k, i])) s.walls.push(...p); return outer(F, D, s, w, L, g, [k, i]); }
      F.quad(f(0, w[4]), f(f.l, w[5]), f(f.l, w[7]), f(0, w[6]), wallOf(L)); const h = Math.min(w[6] - w[4], w[7] - w[5]); if (h > 1 && f.l > 5 && L.clere !== 0) { const y = Math.max(w[4], w[5]) + .3; for (let u = .5, n = Math.round((f.l - 1) / 2.4), c = (f.l - 1) / n; u < f.l - 1; u += c) F.rect(f, u + .15, y, u + c - .15, y + Math.min(1.1, h - .45), .06, pick(PANES, .3, k, i, u)); }
    });
    for (const [x, y, l, w, lo, hi] of b.u || []) { const c = Math.cos(run), n = Math.sin(run), q = (i, j) => [x + i * l / 2 * c - j * w / 2 * n, y + i * l / 2 * n + j * w / 2 * c]; if (l * w < 6 && hi - lo > .5) { s.kit.cyl(.35, .35, hi - lo + .2, 10, STEEL, x, (hi + lo) / 2, -y).cyl(.6, .3, .35, 10, STEEL, x, hi + .2, -y); } else F.prism([q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)], lo - .4, hi, st(['#b9bcb8', '#9da19f', '#c9c7be'][k % 3], { finish: FINISH.ribs, r: .6 }), STEEL); }
  });
}

// A group of buildings in two versions, see later.js. What stops you and what gives light is there from the start.
export function group(s, list) {
  const one = (n, F, D, b, i) => { sheds(n, F, D, [b], i); F.done(); D.done(); }, empty = () => new Site(s.terrain), all = empty(); sheds(all, new Front(empty()), new Front(empty()), list); for (const k of ['walls', 'roofs', 'lamps']) s[k].push(...all[k]);
  later(s, list.map((b, i) => {
    const p = b.f.flat(), mid = [0, 1, 2].map((k) => (Math.min(...p.map((q) => q[k])) + Math.max(...p.map((q) => q[k]))) / 2);
    return { at: mid, r: Math.max(...p.map((q) => Math.hypot(q[0] - mid[0], q[1] - mid[1]))), far: (n) => one(n, new Plain(n), new Front(empty()), b, i), near: (n) => one(n, new Front(n), new Front(empty()), b, i), fine: (n) => { const D = new Front(n); sheds(empty(), new Front(empty()), D, [b], i); D.done(); } };
  }), { size: list.length, spread: 1e3 });
}
