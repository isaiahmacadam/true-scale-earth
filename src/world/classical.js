// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Parts of classical buildings, drawn with a Front (see front.js): columns with fluted shafts and leafed capitals, flat pilasters,
// blocks under a cornice, balustrades, framed panels with garlands, carved shields, scroll brackets, walls of large blocks with deep joints or rough faces. Openings with round heads come from Front.arch and gothic.js.
// Like there, F.far = true draws the same building for a view from far away: what stands out stays, its small shapes go.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { ccw, rnd } from './front.js';

const mix = (a, b, t) => a + (b - a) * t;

// A round body on the point c = [x, y] from a profile [[radius, z], ...], bottom up. `flutes` cuts that many grooves into it, `deep` metres deep
export function lathe(F, c, profile, st, { sides = 16, flutes = 0, deep = 0, turn = 0 } = {}) {
  const n = F.far ? Math.min(8, sides) : flutes ? flutes * 2 : sides, at = ([r, z], i) => { const a = turn + i / n * Math.PI * 2, q = r - (flutes && !F.far && i % 2 ? deep : 0); return [c[0] + Math.cos(a) * q, c[1] + Math.sin(a) * q, z]; };
  for (let k = 0; k < profile.length - 1; k++) for (let i = 0; i < n; i++) F.quad(at(profile[k], i), at(profile[k], i + 1), at(profile[k + 1], i + 1), at(profile[k + 1], i), st); return F;
}
// a square block on c, `w` wide and turned like the wall f
const plate = (F, f, u, d, w, z0, z1, st) => F.block(f, u - w / 2, z0, u + w / 2, z1, d - w / 2, d + w / 2, st, { back: true });

// A Corinthian column (or, with `order: scrolls`, an Ionic one) in front of the wall f, its middle at u and `d` out of the wall, from z0 to z1 with base and capital, r its radius at the foot.
// `lower`: another surface for the lowest part of the shaft, up to the share `band` of its height
export function column(F, f, u, d, z0, z1, r, st, { flutes = 20, capital = r * 2.1, lower = null, band = .3, foot = st, order = head } = {}) {
  const c = f(u, 0, d), a = Math.atan2(f(1, 0, 0)[1] - f(0, 0, 0)[1], f(1, 0, 0)[0] - f(0, 0, 0)[0]), s0 = z0 + r * .95, s1 = z1 - capital, thin = (t) => r * (1 - .15 * t * t), L = s1 - s0;
  if (F.far) { lathe(F, c, [[r * 1.1, z0], [r, s0], [r * .85, s1], [r * 1.2, z1]], st, { sides: 6, turn: a }); return F; }
  plate(F, f, u, d, r * 2.65, z0, z0 + r * .32, foot); lathe(F, c, [[r * 1.3, z0 + r * .32], [r * 1.34, z0 + r * .46], [r * 1.24, z0 + r * .6], [r * 1.1, z0 + r * .66], [r * 1.1, z0 + r * .74], [r * 1.18, z0 + r * .84], [r * 1.02, s0]], foot, { sides: 18 });
  const cut = lower ? band : 0; if (lower) { lathe(F, c, [[r * 1.02, s0], [thin(cut) * 1.02, s0 + L * cut]], lower, { sides: 20 }); lathe(F, c, [[thin(cut) * 1.02, s0 + L * cut], [thin(cut) * 1.07, s0 + L * cut + .05], [thin(cut), s0 + L * cut + .12]], st, { sides: 20 }); }
  lathe(F, c, [0, .5, 1].map((t) => { const k = mix(cut, 1, t); return [thin(k), s0 + L * k + (t || !lower ? 0 : .1)]; }), st, { flutes, deep: r * .085 });
  order(F, f, u, d, s1, z1, r * .85, st, a); return F;
}
// The capital alone: a bell with two rows of leaves, four corners that curl out and a thin plate on top
function head(F, f, u, d, z0, z1, r, st, a) {
  const c = f(u, 0, d), h = z1 - z0, top = z1 - h * .16; lathe(F, c, [[r * 1.02, z0], [r * 1.12, z0 + h * .05], [r * 1.0, z0 + h * .1], [r * 1.0, z0 + h * .5], [r * 1.32, top]], st, { sides: 14 }); plate(F, f, u, d, r * 2.75, top, z1, st);
  F.fine(() => {
    const p = (q, k, z) => [c[0] + Math.cos(q) * k * r, c[1] + Math.sin(q) * k * r, z0 + z * h];
    for (const [n, off, lo, hi, w] of [[8, 0, .08, .42, .34], [8, Math.PI / 8, .3, .68, .3]]) for (let i = 0; i < n; i++) { const q = a + off + i / n * Math.PI * 2; F.quad(p(q - w, 1.03, lo), p(q + w, 1.03, lo), p(q + w * .8, 1.16, hi - .08), p(q - w * .8, 1.16, hi - .08), st).quad(p(q - w * .8, 1.16, hi - .08), p(q + w * .8, 1.16, hi - .08), p(q + w * .45, 1.4, hi), p(q - w * .45, 1.4, hi), st).quad(p(q + w * .45, 1.4, hi), p(q - w * .45, 1.4, hi), p(q - w * .3, 1.36, hi - .08), p(q + w * .3, 1.36, hi - .08), st); }
    for (let i = 0; i < 4; i++) { const q = a + Math.PI / 4 + i * Math.PI / 2; for (const e of [-.16, .16]) F.quad(p(q + e - .1, 1.1, .6), p(q + e + .1, 1.1, .6), p(q + e * .6 + .07, 1.72, .84), p(q + e * .6 - .07, 1.72, .84), st); }
  });
}
// The Ionic capital: a round cushion, a thin plate on top, and on both sides a roll that runs from front to back and shows its spiral
export function scrolls(F, f, u, d, z0, z1, r, st) {
  const h = z1 - z0, top = z1 - h * .14, R = h * .4, far = r * 1.32, out = r * 1.28; lathe(F, f(u, 0, d), [[r, z0], [r * 1.05, z0 + h * .08], [r * 1.02, z0 + h * .2], [r * 1.25, z0 + h * .5]], st, { sides: 18 });
  plate(F, f, u, d, r * 2.75, top, z1, st); F.block(f, u - far, z0 + h * .5, u + far, top, d - out + .02, d + out - .04, st, { back: true, top: false });
  for (const e of [-1, 1]) roll(F, f, u + e * far, top - R, R, d - out, d + out, st, e);
}
// a roll across a wall between two depths, its middle at (u, z), with a raised spiral on both ends that starts at the top and turns outwards to the side `e`; `back` false: its far end lies in a wall
export function roll(F, f, u, z, R, d0, d1, st, e = 1, { waist = .8, turns = 2, n = 12, back = true } = {}) {
  const D = !back ? [[d0, 1], [d1, 1]] : [[d0, 1], [mix(d0, d1, .25), waist], [mix(d0, d1, .5), waist * .94], [mix(d0, d1, .75), waist], [d1, 1]], at = (i, [d, k]) => { const a = i / n * Math.PI * 2; return f(u + Math.cos(a) * R * k, z + Math.sin(a) * R * k, d); };
  for (let k = 0; k < D.length - 1; k++) for (let i = 0; i < n; i++) F.quad(at(i, D[k + 1]), at(i, D[k]), at(i + 1, D[k]), at(i + 1, D[k + 1]), st);
  for (let i = 0; i < n; i++) { F.tri(f(u, z, d1), at(i, D.at(-1)), at(i + 1, D.at(-1)), st); if (back) F.tri(f(u, z, d0), at(i + 1, D[0]), at(i, D[0]), st); }
  F.fine(() => { const m = turns * 10, p = (t, w) => { const a = Math.PI / 2 - e * t / 10 * Math.PI * 2, q = R * (.98 - .74 * t / m) + w; return [u + Math.cos(a) * q, z + Math.sin(a) * q]; }; for (const [d, s] of back ? [[d1, 1], [d0, -1]] : [[d1, 1]]) for (let i = 0; i < m; i++) { const w = R * .085, b = d + s * .05, [A, B, C, E] = [p(i, -w), p(i + 1, -w), p(i + 1, w), p(i, w)], q = [f(...A, b), f(...B, b), f(...C, b), f(...E, b)], g = (P, Q) => { const v = [f(...P, d), f(...Q, d), f(...Q, b), f(...P, b)]; F.quad(...(e * s > 0 ? v : v.reverse()), st); }; F.quad(...(e * s > 0 ? q.reverse() : q), st); if (R > .3) { g(E, C); g(B, A); } } }); return F;
}
// A scroll bracket that stands on a ledge in front of a pier: a block, a body that swings out at the top and in at the bottom, and a plate it carries.
// `w` wide round u, from z0 to z1, its back at d0 and its furthest point at d1
export function console(F, f, u, w, z0, z1, d0, d1, st) {
  const a = u - w / 2, b = u + w / 2, h = z1 - z0, t = d1 - d0; if (F.far) return F.block(f, a, z0, b, z1, d0, d1, st);
  F.block(f, a - .03, z0, b + .03, z0 + h * .16, d0, d0 + t * .8, st).block(f, a - .06, z1 - h * .09, b + .06, z1, d0, d1 + .04, st);
  const side = [[.62, .16], [.72, .22], [.66, .3], [.5, .36], [.5, .46], [.66, .58], [.9, .7], [1, .8], [.95, .88], [.8, .91]].map(([x, y]) => [d0 + x * t, z0 + y * h]);
  for (let i = 0; i < side.length - 1; i++) { const [p, q] = [side[i], side[i + 1]]; F.quad(f(a, p[1], p[0]), f(b, p[1], p[0]), f(b, q[1], q[0]), f(a, q[1], q[0]), st).quad(f(a, p[1], d0), f(a, p[1], p[0]), f(a, q[1], q[0]), f(a, q[1], d0), st).quad(f(b, p[1], p[0]), f(b, p[1], d0), f(b, q[1], d0), f(b, q[1], q[0]), st); }
  F.fine(() => { for (const x of [a + w * .12, u, b - w * .12]) for (let i = 2; i < side.length - 2; i++) { const [p, q] = [side[i], side[i + 1]], e = w * .07, o = .035; F.quad(f(x - e, p[1], p[0] + o), f(x + e, p[1], p[0] + o), f(x + e, q[1], q[0] + o), f(x - e, q[1], q[0] + o), st).quad(f(x - e, p[1], p[0]), f(x - e, p[1], p[0] + o), f(x - e, q[1], q[0] + o), f(x - e, q[1], q[0]), st).quad(f(x + e, p[1], p[0] + o), f(x + e, p[1], p[0]), f(x + e, q[1], q[0]), f(x + e, q[1], q[0] + o), st); } });      // three ribs down its front
  return F;
}
// A wall of large blocks with a deep level joint at every height in `joints`, and openings [x0, z0, x1, z1] left out of it
export function courses(F, f, u0, u1, z0, z1, d, joints, holes, st, { gap = .07, deep = .06, shade = st } = {}) {
  const J = F.far ? [] : joints.filter((z) => z > z0 && z < z1 - gap).map((z) => [z, z + gap]), cuts = [...new Set([z0, z1, ...J.flat(), ...holes.flatMap((h) => [h[1], h[3]])])].filter((z) => z >= z0 && z <= z1).sort((a, b) => a - b);
  for (let i = 0; i < cuts.length - 1; i++) {
    const [a, b] = [cuts[i], cuts[i + 1]], m = (a + b) / 2, j = J.some(([p, q]) => m > p && m < q); let u = u0;
    for (const [x0, , x1] of [...holes.filter((h) => m > h[1] && m < h[3]).sort((p, q) => p[0] - q[0]), [u1, 0, u1]]) { if (x0 > u + .005) { F.rect(f, u, a, x0, b, j ? d - deep : d, j ? shade : st); if (j) F.quad(f(u, a, d), f(x0, a, d), f(x0, a, d - deep), f(u, a, d - deep), st).quad(f(u, b, d - deep), f(x0, b, d - deep), f(x0, b, d), f(u, b, d), shade); } u = x1; }
  } return F;
}
// A square pier with the same capital drawn flat: from u0 to u1, its face `d` out of the wall and its back at d0.
// `sides`: true closes a side, 'corner' lets it run on into the pier round the corner, false ends it flush.
export function pilaster(F, f, u0, u1, d, d0, z0, z1, st, { capital = 1.2, base = .8, trim = st, sides = [true, true] } = {}) {
  const box = (e, a, b, t) => { F.rect(f, u0 - (sides[0] ? e : 0), a, u1 + (sides[1] ? e : 0), b, d + e, t); if (sides[0] === true) F.quad(f(u0 - e, a, d0), f(u0 - e, a, d + e), f(u0 - e, b, d + e), f(u0 - e, b, d0), t); if (sides[1] === true) F.quad(f(u1 + e, a, d + e), f(u1 + e, a, d0), f(u1 + e, b, d0), f(u1 + e, b, d + e), t); }, lid = (e, z, t, up) => { const p = [f(u0 - (sides[0] ? e : 0), z, d + e), f(u1 + (sides[1] ? e : 0), z, d + e), f(u1 + (sides[1] ? e : 0), z, d0), f(u0 - (sides[0] ? e : 0), z, d0)]; F.quad(...(up ? p : p.reverse()), t); };
  if (F.far) { box(0, z0, z1, st); return F; }
  box(.12, z0, z0 + base * .55, trim); lid(.12, z0 + base * .55, trim, true); box(.06, z0 + base * .55, z0 + base, trim); lid(.06, z0 + base, trim, true); box(0, z0 + base, z1 - capital, st);
  const c = z1 - capital; box(.05, c, c + .12, trim); lid(.05, c, trim, false); lid(.05, c + .12, trim, true); box(.01, c + .12, z1 - .34, trim); box(.12, z1 - .34, z1 - .17, trim); lid(.12, z1 - .34, trim, false); box(.2, z1 - .17, z1, trim); lid(.2, z1 - .17, trim, false);
  F.fine(() => { const n = Math.max(3, Math.round((u1 - u0) / .24)), w = (u1 - u0) / n; for (let i = 0; i < n; i++) F.block(f, u0 + (i + .18) * w, c + .2, u0 + (i + .82) * w, z1 - .42, d, d + .06, trim, { under: false }); }); return F;
}
// a row of blocks between two depths under an overhanging cornice
export function brackets(F, f, u0, u1, z0, z1, d0, d1, st, { every = .62, w = .26 } = {}) { if (F.far) return F; const n = Math.max(1, Math.round((u1 - u0) / every)); F.fine(() => { for (let i = 0; i < n; i++) { const u = mix(u0, u1, (i + .5) / n); F.block(f, u - w / 2, z0, u + w / 2, z1, d0, d1, st, { top: false, back: false }); } }); return F; }
// A balustrade between two posts: a foot, a rail and turned balusters, `d` is its middle and `t` how thick it is
export function balustrade(F, f, u0, u1, z0, z1, d, st, { t = .5, every = .36 } = {}) {
  if (F.far) return F.block(f, u0, z0, u1, z1, d - t / 2, d + t / 2, st, { back: true, ends: false, under: false });
  const a = z0 + .16, b = z1 - .2, h = b - a, r = Math.min(.12, every * .36), n = Math.max(1, Math.round((u1 - u0) / every)); F.block(f, u0, z0, u1, a, d - t / 2, d + t / 2, st, { back: true, ends: false, under: false }).block(f, u0, b, u1, z1, d - t / 2, d + t / 2, st, { back: true, ends: false });
  F.fine(() => { for (let i = 0; i < n; i++) lathe(F, f(mix(u0, u1, (i + .5) / n), 0, d), [[r * .75, a], [r, a + h * .3], [r * .45, a + h * .75], [r * .75, b]], st, { sides: 6 }); }); return F;
}
// a flat sheet on a wall from any outline [u, z]
export function sheet(F, f, poly, d, st) { const p = ccw(poly); for (const t of THREE.ShapeUtils.triangulateShape(p.map(([x, y]) => new THREE.Vector2(x, y)), [])) F.tri(...t.map((i) => f(...p[i], d)), st); return F; }
// A framed panel: a thin raised frame on the wall and, if asked for, a garland that hangs in it
export function panel(F, f, u0, z0, u1, z1, d, st, { w = .07, out = .05, garland = false } = {}) {
  if (F.far) return F; F.fine(() => {
    for (const [a, b, c, e] of [[u0, z0, u1, z0 + w], [u0, z1 - w, u1, z1], [u0, z0 + w, u0 + w, z1 - w], [u1 - w, z0 + w, u1, z1 - w]]) F.block(f, a, b, c, e, d, d + out, st, { back: false });
    if (garland) { const m = (u0 + u1) / 2, k = (u1 - u0) * .36, z = z0 + (z1 - z0) * .2; for (let i = -2; i <= 2; i++) { const u = m + i * k * .45, e = .07 + .035 * (2 - Math.abs(i)), y = z - .09 * (2 - Math.abs(i)); F.block(f, u - k * .21, y - e, u + k * .21, y + e, d, d + out * 1.6, st, { back: false }); } F.block(f, m - .045, z + .1, m + .045, z1 - .3, d, d + out * .8, st, { back: false }); }
  }); return F;
}
// Real rough-faced blocks on a wall, seen from close by: every one stands out a little differently. They lie on the rows of FINISH.rough.
// holes: [[middle, half its width, foot, spring, r], ...], openings with a round head of radius r, or a level one with r = 0
// st: one surface, or a function (metres along the wall, height, a chance from 0 to 1) that gives every block its own. bevel: how broad its slanting edges are
export function quarry(F, f, u0, u1, z0, z1, d, holes, st, { row = .36, long = .72, out = .1, seed = 0, bevel = 1 } = {}) {
  F.fine(() => { for (let k = Math.ceil(z0 / row - .02), a; (a = k * row) + row < z1 + .02; k++) {
    const b = a + row, wide = ([m, w, lo, hi, r]) => b <= lo || a >= hi + r ? null : a < hi ? [m - w - (r ? r - w : 0), m + w + (r ? r - w : 0)] : (() => { const e = Math.sqrt(Math.max(0, r * r - (a - hi) ** 2)); return [m - e, m + e]; })(), cuts = holes.map(wide).filter(Boolean).sort((p, q) => p[0] - q[0]); let u = u0 + (k % 2 ? 0 : .01);
    for (const [x0, x1] of [...cuts, [u1, 0]]) { const L = x0 - u, n = Math.round(L / long); if (L > .16) { let x = u; for (let i = 0; i < Math.max(1, n); i++) { const e = i >= n - 1 ? x0 : u + (i + 1 + (rnd(seed, k, i) - .5) * .5) * L / n, g = .014, t = d + out * (.35 + .65 * rnd(seed, k, i, 1)), p = (.05 + .05 * rnd(seed, k, i, 2)) * bevel, q = (.045 + .05 * rnd(seed, k, i, 3)) * bevel, own = typeof st === 'function' ? st((x + e) / 2, a, rnd(seed, k, i, 5)) : st, y = [f(x + g, a + g, d), f(e - g, a + g, d), f(e - g, b - g, d), f(x + g, b - g, d)], c = [f(x + g + p, a + g + q, t), f(e - g - q, a + g + p, t * .97 + d * .03), f(e - g - p, b - g - q, t), f(x + g + q, b - g - p * .8, t)]; F.quad(...c, own); for (let j = 0; j < 4; j++) F.quad(y[j], y[(j + 1) % 4], c[(j + 1) % 4], c[j], own); x = e; } } u = Math.max(u, x1); }
  } }); return F;
}
// Carving: an oval shield between scrolls and leaves, `w` wide and from z0 to z1 high, on a ground that lies in shadow
export function cartouche(F, f, m, z0, z1, w, d, { out = .12, trim, carved = trim, hollow }) {
  if (F.far) return F; F.rect(f, m - w / 2, z0, m + w / 2, z1, d + .012, hollow); return F.fine(() => {
    const h = z1 - z0, z = (z0 + z1) / 2, k = Math.min(w, h), r = k * .15, n = Math.max(1, Math.round((h - 4 * r) / (k * .26))), leaf = (x, y, a, l, b, e, st = carved) => { const c = Math.cos(a), t = Math.sin(a), q = (i, j) => [x + c * i - t * j, y + t * i + c * j]; F.shape(f, [q(0, -b * .5), q(l * .45, -b), q(l, 0), q(l * .45, b), q(0, b * .5)], d, d + e, st); };
    for (const x of [-1, 1]) { for (const y of [-1, 1]) { roll(F, f, m + x * (w / 2 - r), z + y * (h / 2 - r), r, d, d + out, trim, x * y, { turns: 1, n: 7, back: false }); leaf(m + x * w * .08, z + y * h * .36, x > 0 ? y * .5 : Math.PI - y * .5, w * .24, k * .07, out * .8); } for (let i = 0; i < n; i++) { const y = z - h / 2 + 2 * r + (h - 4 * r) * (i + .5) / n; leaf(m + x * k * .2, y, (x > 0 ? 0 : Math.PI) + x * .5, w / 2 - k * .22, k * .09, out * .75); } }
    F.shape(f, Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2; return [m + Math.cos(a) * k * .2, z + Math.sin(a) * Math.min(h * .3, k * .34)]; }), d, d + out * 1.35, trim); leaf(m, z + h * .3, Math.PI / 2, h * .2, k * .13, out * 1.1); leaf(m, z - h * .3, -Math.PI / 2, h * .2, k * .1, out);
  });
}
// the frame of a sash window in front of its pane: the rail in the middle, and the thin parts round both halves
export function sash(F, f, a, b, lo, hi, d, st, cols = 1) { if (F.far) return F; const m = (lo + hi) / 2; F.rect(f, a, m - .05, b, m + .05, d + .08, st); return F.fine(() => { for (const [x0, y0, x1, y1] of [[a, lo, a + .08, hi], [b - .08, lo, b, hi], [a, lo, b, lo + .09], [a, hi - .08, b, hi]]) F.rect(f, x0, y0, x1, y1, d + .06, st); for (let i = 1; i < cols; i++) { const x = a + (b - a) * i / cols; F.rect(f, x - .025, lo, x + .025, hi, d + .055, st); } }); }
