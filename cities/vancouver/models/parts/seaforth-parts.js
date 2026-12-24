// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Seaforth Armoury, 1650 Burrard Street: plan, surfaces, windows, stepped gables and ledges, shared by the other seaforth-*.js files.
// Source: two openly licensed photos of 2007 and 2012, both solved for their camera, and the laser scan of 2016, see docs/OLD-BUILDINGS.md.
// Estimated: the present shade of white, and which rooms are lit.
// 3D made with: Claude Opus 5.6
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { FINISH } from '../../../../src/world/site.js';
import { frame as between, rnd } from '../../../../src/world/front.js';
import { flat, mould, ogive, plan, rib, segment, wall } from '../../../../src/world/gothic.js';
import { cartouche, lathe, sheet } from '../../../../src/world/classical.js';
import { cap } from './georgia-parts.js';
import { NO, reveal } from './hotels-parts.js';
import { from, leaf, make } from './hall-parts.js';

// u to the east, v to the north along Burrard Street, both turned a little with the street; z metres above the sea
const TURN = -1.32 * Math.PI / 180, P = plan(-1734, -1494, TURN); export const pt = P.pt;
// walls: along the wall from left to right as one stands in front of it, height, metres out of it
export const north = (v) => Object.assign((x, z, d = 0) => pt(-x, v + d, z), { a: TURN + Math.PI }), west = (u) => Object.assign((x, z, d = 0) => pt(u - d, -x, z), { a: TURN - Math.PI / 2 }), east = (u) => Object.assign((x, z, d = 0) => pt(u + d, x, z), { a: TURN + Math.PI / 2 }), south = (v) => Object.assign((x, z, d = 0) => pt(x, v - d, z), { a: TURN });
export const R = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map((p) => pt(...p));

export const FOOT = 9.5, GROUND = 9.95;
export const white = { c: '#d3d1c9', r: .92 }, ledge = { c: '#b4b2ab', r: .9 }, worn = { c: '#7c7b76', r: .95 }, carved = { c: '#bdbbb4', r: .85 }, joint = { c: '#a8a498', r: .95 }, frame = { c: '#a5a7a4', r: .5 }, iron = { c: '#3b3f42', r: .5, m: .2 }, blue = { c: '#3b444f', r: .6 }, pipe = { c: '#b9b6ab', r: .6 };
export const slate = { c: '#3b3b3d', r: .85, finish: FINISH.shingles }, metal = { c: '#34383c', r: .78, finish: FINISH.ribs, run: Math.PI / 2 + TURN }, seam = { c: '#8f9596', r: .5 }, dark = { c: '#2e3235', r: .6 }, tar = { c: '#6f6e69', r: .97 }, silver = { c: '#8b9194', r: .42, m: .55 }, tin = { c: '#c4c6c4', r: .6 };
const PANES = ['#1c2124', '#23292c', '#1f2629', '#2b3236'].map((c) => ({ c, r: .19, m: .62 })), WARM = [{ c: '#6d5535', r: .1, glow: .42 }, { c: '#7c643f', r: .1, glow: .5 }], BLIND = { c: '#a19e92', r: .5 };
export const pane = (lit, ...k) => rnd(...k, 4) < lit ? WARM[rnd(...k, 6) < .5 ? 0 : 1] : PANES[Math.floor(rnd(...k, 7) * 3.999)];

// A steel window with small panes in a plain opening. [left, foot, right, head, { cols, rows, bars }]: how many panes; bars: iron bars in front of it
export function win(F, f, [a, z0, b, z1, { cols = 3, rows = 4, bars = false, deep = .24, lit = .2 } = {}], id) {
  const e = -deep, on = pane(lit, id, Math.round(a * 9), Math.round(z0 * 5)), y = z0 + (z1 - z0) * Math.ceil(rows / 2) / rows; F.rect(f, a, z0, b, z1, e, on); reveal(F, f, [a, z0, b, z1], e, white, worn);
  if (F.far) { F.rect(f, a, y - .03, b, y + .03, e + .04, frame); if (cols > 1) F.rect(f, (a + b) / 2 - .025, z0, (a + b) / 2 + .025, z1, e + .04, frame); return F; }
  if (!on.glow && rnd(id, Math.round(a * 7), 9) < .3) F.rect(f, a, z1 - (z1 - z0) * (.25 + .3 * rnd(id, 3, Math.round(a * 7))), b, z1, e + .004, BLIND);
  for (const q of [[a, z0, a + .045, z1], [b - .045, z0, b, z1], [a, z0, b, z0 + .05], [a, z1 - .045, b, z1], [a, y - .03, b, y + .03]]) F.bar(f, ...q, e, e + .06, frame);
  for (let i = 1; i < cols; i++) { const x = a + (b - a) * i / cols; F.rect(f, x - .013, z0, x + .013, z1, e + .035, frame); } for (let i = 1; i < rows; i++) { const z = z0 + (z1 - z0) * i / rows; if (Math.abs(z - y) > .05) F.rect(f, a, z - .013, b, z + .013, e + .035, frame); }
  return F.fine(() => {
    const t = .13; for (const q of [[a - t, z0 - t, a, z1 + t], [b, z0 - t, b + t, z1 + t], [a, z1, b, z1 + t], [a, z0 - t, b, z0]]) F.block(f, ...q, 0, .022, white, { back: false });
    if (bars) { const n = Math.max(3, Math.round((b - a) / .14)); for (let i = 0; i <= n; i++) { const x = a - .06 + (b - a + .12) * i / n; F.block(f, x - .007, z0 - .12, x + .007, z1 + .1, .11, .124, iron, { back: true }); } for (const z of [z0 + .08, (z0 + z1) / 2, z1 - .08]) { F.block(f, a - .16, z - .009, b + .16, z + .009, .095, .11, iron, { back: true }); for (const x of [a - .16, b + .13]) F.block(f, x, z - .014, x + .03, z + .014, .022, .09, iron, { back: false }); } }
  });
}
// A wall with its windows. foot and top: a height or a line [along, height]; more: openings that something else closes
export function face(F, f, u0, u1, foot, top, list = [], id = 0, more = []) {
  const holes = [...list.map(([a, z0, b, z1]) => [flat((a + b) / 2, (b - a) / 2, z0, z1), 0]), ...more], line = Array.isArray(top) ? top : [[u0, top], [u1, top]]; wall(F, f, u0, u1, foot, top, holes, white); lining(F, f, foot, line, holes);
  list.forEach((w, i) => win(F, f, w, id * 31 + i)); return F.far ? F : F.fine(() => rows(F, f, u0, u1, foot, line, holes));
}
// Narrow strips right behind the upright seams of a wall. Pieces of different height meet there, and without them single points of the dark inside would sparkle through
function lining(F, f, foot, top, holes) {
  const seams = new Set(holes.flatMap(([o]) => [o.m - o.w, o.m + o.w])); for (const u of seams) {
    let high = 99; for (let i = 1; i < top.length; i++) { const [a, p] = top[i - 1], [b, q] = top[i]; if (u > a - .02 && u < b + .02) high = Math.min(high, p, q); } let z = foot;
    for (const [lo, hi] of [...holes.map(([o]) => o).filter((o) => Math.abs(o.m - u) < o.w + .02).map((o) => [o.sill, o.spring + o.h]).sort((p, q) => p[0] - q[0]), [high - .02, high]]) { if (lo > z + .02) F.rect(f, u - .015, z, u + .015, lo, -.015, white); z = Math.max(z, hi); }
  }
}
// The concrete was cast between boards: faint level lines, 45 cm apart, that stop at every opening
function rows(F, f, u0, u1, foot, top, holes) {
  for (let z = Math.ceil(foot / .45) * .45; z < 29; z += .45) {
    const free = []; for (let i = 1; i < top.length; i++) { const [a, p] = top[i - 1], [b, q] = top[i]; if (b - a > .002 && Math.min(p, q) > z + .02) free.at(-1)?.[1] === a ? free.at(-1)[1] = b : free.push([a, b]); }
    const cut = holes.map(([o]) => o).filter((o) => z > o.sill - .14 && z < o.spring + o.h + .14).map((o) => [o.m - o.w - .14, o.m + o.w + .14]).sort((p, q) => p[0] - q[0]);
    for (const [a, b] of free) { let u = Math.max(a, u0); for (const [p, q] of [...cut, [b, b]]) { const e = Math.min(p, b, u1); if (e > u + .05) F.rect(f, u, z - .007, e, z + .007, .01, joint); u = Math.max(u, q); } }
  }
}
// windows on a wall that runs along Burrard Street, given from south to north
export const facing = (v0, z0, v1, z1, o) => [-v1, z0, -v0, z1, o];

// The stepped top of a gable round the middle m. z: height of the first step beside the round top; a, b: how many steps go down on the left and on the right
const WIDE = .358, HIGH = .497, HALF = .54;
export function stair(m, z, a, b, n = 5) {
  const l = []; for (let i = a - 1; i >= 0; i--) l.push([m - HALF - (i + 1) * WIDE, z - i * HIGH], [m - HALF - i * WIDE, z - i * HIGH]);
  for (let i = 0; i <= 2 * n; i++) { const t = Math.PI * (1 - i / 2 / n); l.push([m + Math.cos(t) * HALF, z + .98 + Math.sin(t) * .5]); }
  for (let i = 0; i < b; i++) l.push([m + HALF + i * WIDE, z - i * HIGH], [m + HALF + (i + 1) * WIDE, z - i * HIGH]); return l;
}
export const reach = (n) => HALF + n * WIDE, drop = (n) => (n - 1) * HIGH;
// the top, the upright sides and the back of a wall that stands `t` thick over a roof, along the line of its top
export function thick(F, f, line, t, st = worn, { side = white, low = 1.3, back = true } = {}) {
  for (let i = 1; i < line.length; i++) { const [a, p] = line[i - 1], [b, q] = line[i]; if (b - a > .002) { F.quad(f(a, p, 0), f(b, q, 0), f(b, q, -t), f(a, p, -t), st); if (back) F.quad(f(b, q - low, -t), f(a, p - low, -t), f(a, p, -t), f(b, q, -t), side); } else if (q > p) F.quad(f(a, p, -t), f(a, p, 0), f(a, q, 0), f(a, q, -t), side); else F.quad(f(a, q, 0), f(a, q, -t), f(a, p, -t), f(a, p, 0), side); } return F;
}
// the stone with a rolled underside on which the lowest step rests; e: to the left or to the right
export function knee(F, f, x, z, e, t) {
  const p = [[0, z], [.39, z], [.39, z - .36], [.3, z - .5], [.13, z - .56], [.1, z - .8], [0, z - .92]].map(([o, y]) => [x + e * o, y]); F.shape(f, p, -t, 0, white); const q = p.map(([o, y]) => f(o, y, -t)); F.quad(q[0], q[1], q[2], q[4], white).quad(q[4], q[2], q[1], q[0], white);
}
// The ledge on top of a level parapet, with the small loops that hang from it, and the parapet's inner side down to the roof
export function parapet(F, f, a, b, z, roof, loops = [], { deep = .8, ends = true } = {}) {
  F.block(f, a, z - .15, b, z, -.32, .06, ledge, { back: true, ends, top: false }).quad(f(a, z, .06), f(b, z, .06), f(b, z, -.32), f(a, z, -.32), worn); F.quad(f(b, roof - .05, -.3), f(a, roof - .05, -.3), f(a, z - .15, -.3), f(b, z - .15, -.3), white);
  if (!F.far) for (const x of loops) rib(F, f, [[x - .13, z - .15], [x - .13, z - deep], [x + .13, z - deep], [x + .13, z - .15]], .07, 0, .055, ledge); return F;
}
// a downpipe along points [along, height]
export function down(F, f, line, w = .11) { if (F.far) return F; rib(F, f, line, w, .05, .16, pipe, { chamfer: .03 }); return F.fine(() => { const [x, z] = line.at(-1), y = line.at(-2)[1]; for (let k = z + 1; k < y; k += 2.4) F.block(f, x - .09, k, x + .09, k + .05, 0, .17, pipe, NO); }); }
// A round wall or ring that is shaded smoothly, from a profile [[radius, height], ...], bottom up. holes: [from, to, foot, head], both angles counted from the east.
// Over and under an opening the wall runs straight, so that a flat window closes it
export function turned(F, c, profile, st, { sides = 40, holes = [] } = {}) {
  if (F.mute) return F; const n = F.far ? 12 : sides, [x, y] = pt(...c), full = Math.PI * 2, pos = [], nor = [], idx = [], turn = (a) => ((a % full) + full) % full;
  let cuts = holes.flatMap(([a, b]) => [turn(a), turn(b)]); for (let i = 0; i < n; i++) { const a = i / n * full; if (!holes.some(([p, q]) => { const d = turn(a - p); return d < turn(q - p) + .06 || d > full - .06; })) cuts.push(a); } cuts.sort((a, b) => a - b);
  for (let k = 0; k < profile.length - 1; k++) {
    const [r0, z0] = profile[k], [r1, z1] = profile[k + 1], l = Math.hypot(r1 - r0, z1 - z0) || 1, u = (z1 - z0) / l, w = (r0 - r1) / l;
    cuts.forEach((a, i) => {
      const b = i + 1 < cuts.length ? cuts[i + 1] : cuts[0] + full, m = turn((a + b) / 2), open = holes.filter(([p, q]) => turn(m - p) < turn(q - p)).sort((p, q) => p[2] - q[2]), bits = []; let z = z0; for (const [, , lo, hi] of r0 === r1 ? open : []) if (hi > z0 && lo < z1) { if (lo > z) bits.push([z, lo]); z = Math.max(z, hi); } if (z < z1 || r0 !== r1) bits.push([z, z1]);
      for (const [za, zb] of bits) { const j = pos.length / 3; for (const [t, r, h] of [[a, r0, za], [b, r0, za], [b, r1, zb], [a, r1, zb]]) { const e = Math.cos(t + TURN), g = Math.sin(t + TURN); pos.push(x + e * r, h, -y - g * r); nor.push(e * u, w, -g * u); } idx.push(j, j + 1, j + 2, j, j + 2, j + 3); }
    });
  }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new Float32BufferAttribute(nor, 3)); g.setIndex(idx); g.userData.panel = true; F.s.kit.add(g, st); return F;
}
// A shape that is seen from both sides, such as a bird on a roof
export function both(F, f, poly, d0, d1, st) { F.shape(f, poly, d0, d1, st); const g = (x, z, d = 0) => f(-x, z, d0 + d1 - d); return F.shape(g, poly.map(([x, z]) => [-x, z]), d1, d0, st); }
export { NO, between, cap, cartouche, flat, from, lathe, leaf, make, mould, ogive, reveal, rib, rnd, segment, sheet, wall };
