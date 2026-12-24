// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Parts of Gothic buildings, drawn with a Front (see front.js): walls with any number of pointed openings, mouldings that run round
// them, tracery, buttresses with weathered steps, copings and eight-sided spires with a gable on every side.
// An opening is made by ogive(). `t` is always how far something lies outside its clear width, so that a whole portal shares its two centres.
// F.far = true draws the same building for a view from far away: openings stay, everything that stands out or steps back goes.
import { frame } from './front.js';

const mix = (a, b, t) => a + (b - a) * t;
export const plan = (cx, cy, turn = Math.PI / 4) => {      // a plan of its own: u and v in metres from a middle, u turned by `turn` from east
  const c = Math.cos(turn), s = Math.sin(turn), pt = (u, v, z) => { const p = [cx + u * c - v * s, cy + u * s + v * c]; if (z !== undefined) p.push(z); return p; };
  return { pt, wall: (a, b) => frame(pt(...a), pt(...b)), rect: (u0, v0, u1, v1) => [pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1)] };
};

// m: middle, w: half its clear width, sill, spring: where the arch begins, h: how high the arch rises from there
export const ogive = (m, w, sill, spring, h, n = 6) => ({ m, w, sill, spring, h, n, R: (w * w + h * h) / (2 * w) });
export const flat = (m, w, sill, top) => ({ m, w, sill, spring: top, h: 0, n: 1, R: w, flat: true });      // the same with a level head
// the same with a low arch, a part of one circle that rises by `rise` over the springing: the usual head of windows in brick walls
export const segment = (m, w, sill, spring, rise, n = 6) => ({ m, w, sill, spring, h: rise, n, R: (w * w + rise * rise) / (2 * rise), low: true });
// the arch alone at `t` outside the clear width, from left over the point to the right
export function arc(o, t = 0, n = o.n) {
  if (o.flat) return [[o.m - o.w - t, o.spring + t], [o.m + o.w + t, o.spring + t]];
  if (o.low) { const r = o.R + t, e = Math.asin((o.w + t) / r); return Array.from({ length: 2 * n + 1 }, (_, i) => { const a = (i / n - 1) * e; return [o.m + r * Math.sin(a), o.spring + o.h - o.R + r * Math.cos(a)]; }); }
  const c = o.R - o.w, r = o.R + t, end = Math.acos(c / r), p = []; for (let i = 0; i <= n; i++) p.push([o.m + c - r * Math.cos(end * i / n), o.spring + r * Math.sin(end * i / n)]);
  return [...p, ...p.slice(0, -1).reverse().map(([x, y]) => [2 * o.m - x, y])];
}
const count = (F, o) => F.far ? 2 : o.n;
const holeOf = (F, o, t = 0) => o.round ? { lo: ring(o, -1), hi: ring(o, 1) } : { lo: [[o.m - o.w - t, o.sill], [o.m + o.w + t, o.sill]], hi: arc(o, t, count(F, o)) };
const ring = ({ m, z, r }, s, n = 12) => Array.from({ length: n + 1 }, (_, i) => [m - Math.cos(i / n * Math.PI) * r, z + s * Math.sin(i / n * Math.PI) * r]);
const at = (line, u) => { for (let i = 1; i < line.length; i++) if (u <= line[i][0] + 1e-6) { const [a, b] = [line[i - 1], line[i]]; return b[0] - a[0] < 1e-6 ? b[1] : mix(a[1], b[1], (u - a[0]) / (b[0] - a[0])); } return line.at(-1)[1]; };

// A wall from u0 to u1 and from `foot` up to `top` (a height, or a line [u, z] for a gable) with the openings left out: [[ogive, t], ...]
export function wall(F, f, u0, u1, foot, top, holes, st, d = 0) {
  const T = Array.isArray(top) ? top : [[u0, top], [u1, top]], B = Array.isArray(foot) ? foot : [[u0, foot], [u1, foot]], H = holes.map(([o, t]) => holeOf(F, o, t)), cuts = [u0, u1, ...T.map((p) => p[0]), ...B.map((p) => p[0]), ...H.flatMap((h) => [...h.lo, ...h.hi].map((p) => p[0]))].filter((u) => u >= u0 && u <= u1).sort((a, b) => a - b).filter((u, i, l) => !i || u - l[i - 1] > 1e-4);
  for (let i = 0; i < cuts.length - 1; i++) {
    const [a, b] = [cuts[i], cuts[i + 1]], m = (a + b) / 2, on = H.filter((h) => h.lo[0][0] < m && h.lo.at(-1)[0] > m).sort((p, q) => at(p.lo, m) - at(q.lo, m)); let za = at(B, a), zb = at(B, b);
    for (const h of [...on, null]) { const [ya, yb] = h ? [at(h.lo, a + 1e-5), at(h.lo, b - 1e-5)] : [at(T, a + 1e-5), at(T, b - 1e-5)]; if (ya - za > .004 || yb - zb > .004) F.quad(f(a, za, d), f(b, zb, d), f(b, yb, d), f(a, ya, d), st); if (h) { za = at(h.hi, a + 1e-5); zb = at(h.hi, b - 1e-5); } }
  }
  return F;
}
// a moulding round an opening: profile points [t, d] from the outside in. It runs down to `foot`
export function mould(F, f, o, profile, st, { foot = o.sill, n = count(F, o) } = {}) {
  const line = ([t, d]) => { const p = arc(o, t, n); if (foot !== null) { p.unshift([o.m - o.w - t, foot]); p.push([o.m + o.w + t, foot]); } return p.map((q) => f(...q, d)); };
  for (let k = 0; k < profile.length - 1; k++) { const p = line(profile[k]), q = line(profile[k + 1]); for (let i = 0; i < p.length - 1; i++) F.quad(p[i], q[i], q[i + 1], p[i + 1], st); } return F;
}
// steps back from the wall into an opening, each with a round shaft at its edge: `n` steps from `t` at the wall to the clear width
export function orders(t, deep, n, d = 0) { const p = [], w = t / (n + .4), e = deep / n; let x = t; for (let i = 0; i < n; i++) { const y = d - i * e, k = Math.min(w, e) * .3; p.push([x, y], [x - k * .3, y - e + k], [x - k, y - e + k * 1.5], [x - k * 1.7, y - e + k], [x - k * 2, y - e]); x -= w; } p.push([0, d - deep]); return p; }
export const HOOD = (t, w = .2, out = .17, d = 0) => [[t + w, d], [t + w, d + out * .5], [t + w * .7, d + out], [t + w * .1, d + out], [t, d + out * .3], [t, d]];
// what closes an opening: glass or a door, flat, `t` inside the clear width
export function fill(F, f, o, d, st, { t = 0, from = o.sill, to = 1e9 } = {}) {
  const p = arc(o, t, count(F, o)), a = o.m - o.w - t, b = o.m + o.w + t; if (from < o.spring) F.rect(f, a, from, b, Math.min(o.spring, to), d, st); if (to < o.spring || o.flat) return F;
  for (let i = 0; i < p.length - 1; i++) F.tri(f(o.m, o.spring, d), f(...p[i + 1], d), f(...p[i], d), st); return F;
}
// a stone bar along a line of points [u, z]: its front and both sides
export function rib(F, f, line, w, d0, d1, st, { closed = false, chamfer = 0 } = {}) {
  const n = line.length, dir = (i) => { const [a, b] = [line[(i + n) % n], line[(i + 1) % n]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const side = line.map((p, i) => { const a = closed || i ? dir(i - 1) : dir(0), b = closed || i < n - 1 ? dir(i) : a, k = 1 / Math.max(.35, 1 + a[0] * b[0] + a[1] * b[1]), x = -(a[1] + b[1]) * k, y = (a[0] + b[0]) * k; return (s, d) => f(p[0] + x * s, p[1] + y * s, d); }), h = w / 2, c = chamfer;
  for (let i = 0; i < n - (closed ? 0 : 1); i++) { const p = side[i], q = side[(i + 1) % n], e = d1 - c, k = h - c; F.quad(p(-k, d1), q(-k, d1), q(k, d1), p(k, d1), st).quad(p(-h, d0), q(-h, d0), q(-k, d1), p(-k, d1), st).quad(p(k, d1), q(k, d1), q(h, d0), p(h, d0), st); } return F;
}
// Mullions that cross each other in the head of a window: every one goes on as two arcs with the curve of the window itself
export function tracery(F, f, o, lights, w, d0, d1, st, { cusps = true, low = o.spring } = {}) {
  const { m, R, spring } = o, a = m - o.w, b = m + o.w, step = 2 * o.w / lights, drop = spring - low, inside = (x, z) => z <= spring || (Math.hypot(x - (a + R), z - spring) <= R + .01 && Math.hypot(x - (b - R), z - spring) <= R + .01), arcs = [];
  for (let i = 0; i <= lights; i++) { const x = a + i * step; if (i && i < lights) F.bar(f, x - w / 2, o.sill, x + w / 2, low, d0, d1, st);
    for (const s of [1, -1]) { if ((!i && s > 0 && !drop) || (i === lights && s < 0 && !drop)) continue; const p = []; for (let k = 0; k <= 12; k++) { const q = k / 12 * 1.45, u = x + s * R * (1 - Math.cos(q)), z = low + R * Math.sin(q); if (u < a - .01 || u > b + .01 || !inside(u, z)) break; p.push([u, z]); } if (p.length > 1) arcs.push(p); } }
  for (const p of arcs) rib(F, f, p, w * .85, d0, d1 - .01, st);
  if (cusps) F.fine(() => { for (let i = 0; i < lights; i++) { const l = a + i * step, h = step / 2, q = Math.acos((R - h * .42) / R), z = low + R * Math.sin(q); for (const s of [1, -1]) { const x = s > 0 ? l : l + step; F.tri(f(x + s * h * .2, z - h * .62, d1 - .02), f(x + s * h * .78, z + h * .08, d1 - .02), f(x + s * h * .55, z + h * .75, d1 - .02), st); } } });
  return F;
}
// A whole window: the splay of its stone, a pane, stone mullions, a hood over it and a sill below. Gives back what wall() has to leave open.
// styles: { splay, pane, bars, hood, sill, lead }, the ones left out are not drawn
export function light(F, f, o, st, { t = .32, deep = .5, lights = 1, bar = .11, low = o.spring, rows = 0 } = {}) {
  const d = -deep; mould(F, f, o, F.far ? [[t, 0], [0, d]] : [[t, 0], [t * .75, d * .15], [t * .45, d * .5], [t * .3, d * .5], [0, d]], st.splay); F.quad(f(o.m - o.w - t, o.sill, 0), f(o.m + o.w + t, o.sill, 0), f(o.m + o.w, o.sill, d), f(o.m - o.w, o.sill, d), st.splay); fill(F, f, o, d, st.pane); if (F.far) return [o, t];
  if (st.bars) { if (o.flat) F.bars(f, [o.m - o.w, o.sill, o.m + o.w, o.spring], lights, rows || 1, d, bar, st.bars, .12); else if (lights > 1) tracery(F, f, o, lights, bar, d, d + .13, st.bars, { low }); mould(F, f, o, [[0, d + .12], [-bar * .8, d + .12], [-bar * .8, d]], st.bars); }
  if (st.hood) mould(F, f, o, HOOD(t, .16, .15), st.hood, { foot: o.spring - .1 }); if (st.sill) F.block(f, o.m - o.w - t - .1, o.sill - .18, o.m + o.w + t + .1, o.sill, 0, .13, st.sill);
  if (st.lead) F.fine(() => { for (let z = o.sill + .75; z < low; z += .75) F.rect(f, o.m - o.w, z - .015, o.m + o.w, z + .015, d + .03, st.lead); }); return [o, t];
}
// round openings with 3, 4 or 6 leaves in a ring, as in the head of a window
export function foil(F, f, [m, z], r, leaves, w, d0, d1, st, turn = Math.PI / 2) {
  const circle = Array.from({ length: 16 }, (_, i) => [m + Math.cos(i * Math.PI / 8) * r, z + Math.sin(i * Math.PI / 8) * r]); rib(F, f, circle, w, d0, d1, st, { closed: true }); if (leaves < 2) return F;
  const many = leaves > 4, tip = many ? .52 : .40, half = many ? .20 : .42; F.fine(() => { for (let i = 0; i < leaves; i++) { const a = turn + (i + .5) * 2 * Math.PI / leaves, p = (k, q) => f(m + Math.cos(a + q) * k * r, z + Math.sin(a + q) * k * r, d1 - .015); F.quad(p(1, -half), p(1, half), p(tip, .1), p(tip, -.1), st); if (many) rib(F, f, [[m, z], [m + Math.cos(a) * r * .6, z + Math.sin(a) * r * .6]], w * .5, d0, d1 - .03, st); } }); return F;
}

// A buttress at u: stages from the ground up, [height where it steps back, width, depth], the last one ends in a slope against the wall
// or, with `gable`, under a little roof of its own. caps: the smooth stone of the slopes
export function buttress(F, f, u, foot, stages, st, caps, { gable = 0, fall = 1.35 } = {}) {
  let z = foot; stages.forEach(([top, w, d], i) => {
    const [, w1, d1] = stages[i + 1] || [0, w, 0], a = u - w / 2, b = u + w / 2, last = i === stages.length - 1; F.rect(f, a, z, b, top, d, st); F.quad(f(a, z, 0), f(a, z, d), f(a, top, d), f(a, top, 0), st).quad(f(b, z, d), f(b, z, 0), f(b, top, 0), f(b, top, d), st);
    if (last && gable) { const p = top + gable; F.tri(f(a, top, d), f(b, top, d), f(u, p, d), st).quad(f(a - .08, top - .1, d + .08), f(u, p + .06, d + .08), f(u, p + .06, 0), f(a - .08, top - .1, 0), caps).quad(f(u, p + .06, d + .08), f(b + .08, top - .1, d + .08), f(b + .08, top - .1, 0), f(u, p + .06, 0), caps); if (!F.far) rib(F, f, [[a - .04, top - .06], [u, p], [b + .04, top - .06]], .16, d, d + .08, caps); return; }
    const h = (d - d1) * fall, e = d + (F.far ? 0 : .06), a1 = u - w1 / 2, b1 = u + w1 / 2; F.quad(f(a, top, e), f(b, top, e), f(b1, top + h, d1), f(a1, top + h, d1), caps).tri(f(a, top, 0), f(a, top, d), f(a1, top + h, d1), st).tri(f(b, top, d), f(b, top, 0), f(b1, top + h, d1), st); if (d1) F.tri(f(a, top, 0), f(a1, top + h, d1), f(a1, top + h, 0), st).tri(f(b, top, 0), f(b1, top + h, 0), f(b1, top + h, d1), st); if (!F.far) F.rect(f, a, top - .1, b, top, e, caps); z = top + h * (d1 ? 1 : 0);
  }); return F;
}
// a row of small stone blocks under the eaves
export function corbels(F, f, u0, u1, z, st, { every = .62, w = .24, h = .3, d = .22 } = {}) { if (F.far) return F; const n = Math.max(1, Math.round((u1 - u0) / every)); F.fine(() => { for (let i = 0; i < n; i++) { const u = mix(u0, u1, (i + .5) / n); F.block(f, u - w / 2, z - h, u + w / 2, z, 0, d, st, { top: false }); } }); return F; }

export const octagon = ([x, y], half) => Array.from({ length: 8 }, (_, i) => { const a = (i + .5) * Math.PI / 4, r = half / Math.cos(Math.PI / 8); return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
// The eight sides of a spire between two heights
export function taper(F, c, [[z0, h0], [z1, h1]], st) { const p = octagon(c, h0), q = octagon(c, h1); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; F.quad([...p[i], z0], [...p[j], z0], [...q[j], z1], [...q[i], z1], st); } return F; }
// Eight small roofs that run from gables on every side of a lantern (half as wide as `half`) back into the spire, `inner` wide at the height of their ridge
export function gablets(F, c, half, eave, tip, inner, st, over = .12) {
  const p = octagon(c, half + over), q = octagon(c, inner), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, k = (i + 7) % 8, T = [...mid(p[i], p[j]), tip], R = [...mid(q[i], q[j]), tip], S = [...mid(q[k], q[i]), tip]; F.tri([...p[i], eave], T, R, st).tri([...p[j], eave], R, T, st).tri([...p[i], eave], R, S, st); } return F;
}
export function cross(F, f, u, z, h, st, { arm = h * .3, t = .06, at = .68 } = {}) { F.block(f, u - t, z, u + t, z + h, -t, t, st, { back: true }).block(f, u - arm, z + h * at - t, u + arm, z + h * at + t, -t, t, st, { back: true }); return F; }
// a thin round bar between two points, for seams, ridges and flagpoles
export function rod(F, a, b, r, st, sides = 5) { if (!F.mute && !F.far) F.s.rod(a, b, r, st, sides, true); return F; }
