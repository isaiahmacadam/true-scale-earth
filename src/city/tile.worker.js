// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Turns one tile file into ready-to-draw buffers, off the main thread.
import earcut from './earcut.js';
import { EXT, load, marked, news } from './format.js';
import { Land, inside } from './land.js';
import { Crags } from './profile.js';
import { turned } from '../core/corner.js';
import { BAY, BELOW, STYLE, paintOf } from './styles.js';
import { shine } from './shine.js';
import { blockOf, tipsOf } from './box.js';
import { EAVES, pitched, shingles } from './pitched.js';
import { BOX, backed, canopies, homesOf, porches, rail, runs, unblocked, wholeWall } from './homes.js';
import { trimmed } from './ledges.js';
import * as COLUMNS from './columns.js';

const fetchParts = async () => { [FRONT, LESS, SEAMS] = await Promise.all([FRONT || import('./shopfronts.js'), LESS || import('./coarse.js'), SEAMS || import('./seams.js')]); }; let FRONT = null, LESS = null, SEAMS = null;      // the shop fronts, what makes the ground simpler and all shapes small, and the edges of lawns and docks with what lies underfoot, curb ramps and the tops of terrace walls: parts of the program of their own

let T = null, SEA = .35, OWN = [], SHOPS = null, ROOMS = [], TUCK = false, TURN = false, AFAR = ''; const FRONTS = new Map();      // SHOPS: which tiles have shops. FRONTS: shop fronts by tile, for their fine parts. TUCK: shapes for the graphics card, see tuck.js. AFAR: which tiles for afar belong to this page, see distant.js
const handmade = (x, y) => OWN.some((p) => inside(p, x, y));       // on a bridge whose edges and supports a landmark model draws
const beside = (x, y) => [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]].some(([a, b]) => handmade(x + a, y + b));      // on it or right at its edge, where a pier would stand free in the air
const M = Object.fromEntries('road sidewalk grass path sand alley bike plaza gravel forest turf paved kerb granite concrete planks metal deck seawalk band brickwalk pebble brick fan slab boards setts blockroad brickroad stripe crossbrick shorerock shoresand'.split(' ').map((name, i) => [name, i]));      // materials by number, as in pipeline/09_pack.py and paving.py: new ones go at the end
const SOFT = new Map([[M.grass, .05], [M.forest, .06], [M.gravel, .05], [M.paved, .03]]), PITS = new Set([M.sidewalk, M.paved, M.brickwalk, M.pebble, M.seawalk]), ROAD = new Set([M.road, M.setts, M.blockroad, M.brickroad, M.stripe, M.crossbrick]), GIVES = new Set([M.grass, M.sand, M.gravel, M.forest, M.turf]), HEMMED = new Set([...GIVES, M.slab]), ROUGH = new Set([M.setts, M.stripe, M.blockroad, M.brickroad, M.brick, M.fan, M.boards]);
const RAILING = 1.1;       // m above the walk, as the city's laser scan shows it on its bridges
const STONE = new Set([34, 35, 36, 37]), KERB = .15, TRIM = [206, 203, 194];
const hash = (a, b = 0) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35); h ^= h >>> 13; h = Math.imul(h, 0x27d4eb2f); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };

class Grow {                                          // growable typed array
  constructor(T, n = 4096) { this.a = new T(n); this.n = 0; }
  push(...v) { this.need(v.length); for (const x of v) this.a[this.n++] = x; }
  three(a, b, c) { if (this.n + 3 > this.a.length) this.need(3); const o = this.a, n = this.n; o[n] = a; o[n + 1] = b; o[n + 2] = c; this.n = n + 3; }      // the same without a list in between: a tile has a hundred thousand corners
  four(a, b, c, d) { if (this.n + 4 > this.a.length) this.need(4); const o = this.a, n = this.n; o[n] = a; o[n + 1] = b; o[n + 2] = c; o[n + 3] = d; this.n = n + 4; }
  need(k) { if (this.n + k > this.a.length) { const b = new this.a.constructor(Math.max(this.a.length * 2, this.n + k)); b.set(this.a); this.a = b; } }
  done() { return this.a.slice(0, this.n); }
}

function buildGround(d, ox, oy, exact) {
  const P = new Grow(Float32Array, 65536), N = new Grow(Int8Array, 65536), A = new Grow(Uint8Array, 65536), I = new Grow(Uint32Array, 65536);
  const nv = () => P.n / 3;
  const gz = (x, y) => T.level(ox + x, oy + y), bed = (x, y) => T.ground(ox + x, oy + y);      // the land, and what lies below a bridge: land or seabed
  // a brick fan carries its centre, in steps of 10 cm that start again every 25.6 m
  const hub = (x, y) => { let b = [0, 0], n = 1e9; for (const [fx, fy] of d.meta.fans || []) { const q = (fx - x) ** 2 + (fy - y) ** 2; if (q < n) { n = q; b = [Math.round((fx + ox) * 10) & 255, Math.round((fy + oy) * 10) & 255]; } } return b; };
  const vert = (x, y, z, nx, ny, nz, mat, ang) => { P.three(x, z, -y); N.four(nx * 127, nz * 127, -ny * 127, 0); if (mat === M.fan) A.push(mat, ang, ...hub(x, y)); else A.four(mat, ang & 255, ang >> 8 & 255, ang >> 16); };
  const turn = (v) => A.a[v * 4 + 1] | A.a[v * 4 + 2] << 8 | A.a[v * 4 + 3] << 16;      // the same bytes back
  const own = (x, y) => T.crags.at(ox + x, oy + y) !== null || T.path?.near(ox + x, oy + y), slope = LESS.bankOf(T, ox, oy);
  const lift = (m) => ROAD.has(m) ? 0 : KERB, spot = (x, y) => Math.min(49, Math.max(0, y / 8 | 0)) * 50 + Math.min(49, Math.max(0, x / 8 | 0));
  const way = (m, x, y) => (m === M.sidewalk ? d.slab : m === M.paved && d.slabp)?.[spot(x, y)] || d.cang[spot(x, y)];      // which way the slabs lie: a direction, or the centre of a bend, see pipeline/21_slabs.py

  // Split triangles until their edges stay within 2 cm of the height that the wheels use, so that nobody rides
  // above or below the road they see. The choice depends on the edge alone, so neighbours always agree.
  // On the way there, the state within 10 cm is kept in `mid`, for looking at from further off. It uses the same corners.
  const mid = new Grow(Uint32Array, 65536), FINE = .02, FAR = .1; let kept = 0;
  const add = (g, a) => { g.need(a.length); g.a.set(a, g.n); g.n += a.length; }, same = (to) => { add(mid, I.a.subarray(kept, to)); kept = to; };
  // Inside grass, woods and gravel a bit more is allowed (SOFT), but not at their borders (`hard`), where other surfaces join.
  // An edge of 3 m or more that runs too low through a lawn is a dark, dead straight trench: the longer it is the sooner it is cut, close by.
  // What that costs is saved where an edge runs a little too high, which nobody sees.
  const key = (a, b) => (a < b ? a * 4194304 + b : b * 4194304 + a), hard = new Set();
  // Under the paved ways from the doors neither: they are painted 2 cm above the ground, and the lawn would stand through them.
  const ways = []; if (exact && d.path) for (let i = 0; i < d.path.length; i += 5) { const [ax, ay, bx, by, w] = d.path.subarray(i, i + 5), r = w / 2; ways.push([Math.min(ax, bx) - r, Math.min(ay, by) - r, Math.max(ax, bx) + r, Math.max(ay, by) + r].map((v) => v / 50)); }
  const laid = (ax, ay, bx, by) => ways.some(([u0, v0, u1, v1]) => Math.max(ax, bx) > u0 && Math.min(ax, bx) < u1 && Math.max(ay, by) > v0 && Math.min(ay, by) < v1);
  const refine = (from, z, lift, normal = slope) => {
    for (let q = from; q < I.n; q += 3) if (SOFT.has(A.a[I.a[q] * 4])) for (let e = 0; e < 3; e++) { const k = key(I.a[q + e], I.a[q + (e + 1) % 3]); if (!hard.delete(k)) hard.add(k); }
    same(from); const flat = [], loose = [], fine = []; cut(I.a.slice(from, I.n), FAR, flat, loose, z, lift, normal); add(mid, flat); add(mid, loose);
    if (exact) cut(loose, FINE, fine, fine, z, lift, normal); I.n = from; add(I, flat); add(I, fine); kept = I.n;
  };
  // Where the tile ends the next one draws the same edge, and neither knows how the other is cut. So the line there comes from the land alone, whatever surfaces end at it
  // and however exact the ground is wanted: it bends every 8 m, and in between until it lies within 2 cm of the land, every few centimetres at a low wall. Both sides are cut at its bends, and every corner lies on it. Bridges and terraces have the same corners on both sides already: there an edge is only cut as finely from the start.
  const rims = [], bends = (s, c) => rims[s * 50 + c] ||= (() => {
    const h = (t) => s < 2 ? gz(s * 400, t) : gz(t, s * 400 - 800), o = [[c * 8, h(c * 8)]], go = (a, p, b, q) => { const m = (a + b) / 2, n = Math.max(4, 2 * (b - a)); let off = 0; for (let i = 1; i < n; i++) off = Math.max(off, Math.abs(h(a + (b - a) * i / n) - p - (q - p) * i / n)); if (off > FINE && b - a > .04) { const z = h(m); go(a, p, m, z); go(m, z, b, q); } else o.push([b, q]); };
    go(...o[0], c * 8 + 8, h(c * 8 + 8)); return o;
  })();
  // which side of the tile an edge lies on, west, east, south or north, or -1. One corner alone can be asked for too
  const sideOf = (ax, ay, bx = ax, by = ay) => ax === bx && (ax === 0 || ax === 400) ? ax / 400 : ay === by && (ay === 0 || ay === 400) ? 2 + ay / 400 : -1;
  const top = (x, y) => { const s = sideOf(x, y); if (s < 0) return gz(x, y); const t = s < 2 ? y : x, o = bends(s, Math.min(49, t / 8 | 0)), k = Math.max(1, o.findIndex((e) => e[0] >= t)), [a, p] = o[k - 1], [b, q] = o[k]; return p + (q - p) * (t - a) / (b - a); };
  // the bend nearest to the middle of such an edge, as a place, or null where it has none
  const bend = (s, ax, ay, bx, by) => {
    const [a, b] = (s < 2 ? [ay, by] : [ax, bx]).sort((p, q) => p - q), far = (t) => Math.abs(t - (a + b) / 2); let best = null;
    for (let c = a / 8 | 0; c * 8 < b; c++) for (const [t] of bends(s, c)) if (t > a + .001 && t < b - .001 && (best === null || far(t) < far(best))) best = t; return best === null ? null : s < 2 ? [ax, best] : [best, ay];
  };
  // splits triangles with an edge that is further off than `most`; what is left goes to `flat` (within 2 cm) or to `loose`
  const cut = (todo, most, flat, loose, z, lift, normal) => {
    for (let level = 0; todo.length; level++) {
      const half = new Map(), next = [], m = (a, b) => {       // the new corner halfway, or -1 when the edge is within 2 cm, or -2
        const k = key(a, b); let r = half.get(k); if (r !== undefined) return r; r = -1; const ax = P.a[a * 3], ay = -P.a[a * 3 + 2], bx = P.a[b * 3], by = -P.a[b * 3 + 2], side = sideOf(ax, ay, bx, by);
        if (side >= 0 && z === gz) { const at = bend(side, ax, ay, bx, by); if (at) { r = nv(); vert(...at, top(...at) + lift(A.a[a * 4]), ...normal(...at), A.a[a * 4], turn(a)); } half.set(k, r); return r; }
        if ((ax - bx) ** 2 + (ay - by) ** 2 > 1) { const x = (ax + bx) / 2, y = (ay + by) / 2, l = lift(A.a[a * 4]), h = z(x, y) + l, za = P.a[a * 3 + 1], zb = P.a[b * 3 + 1], at = (t) => z(ax + (bx - ax) * t, ay + (by - ay) * t) + l - za - (zb - za) * t;
          const sag = h - (za + zb) / 2, long = (ax - bx) ** 2 + (ay - by) ** 2; let off = Math.abs(sag), low = 0; if (long > 4) { const q = at(.25), w = at(.75); off = Math.max(off, .4 * Math.abs(q), .4 * Math.abs(w)); if (long >= 9) low = Math.max(sag, q, w); }      // a cliff can cross the middle of an edge at just the right height, so its quarters are looked at too
          const edge = hard.has(k), soft = edge || off > FINE && laid(ax, ay, bx, by) ? 0 : SOFT.get(A.a[a * 4]) || 0, fine = !soft ? FINE : sag < 0 && soft >= .05 ? soft * 1.3 : soft, groove = soft && low > Math.max(FINE, .25 / Math.sqrt(long)); if ((off > Math.max(side < 0 ? most : FINE, fine) || groove && most <= FINE) && level < (groove && most <= FINE ? 7 : 4)) { r = nv(); vert(x, y, h, ...normal(x, y), A.a[a * 4], turn(a)); if (edge) { hard.add(key(a, r)); hard.add(key(b, r)); } } else if (off > fine || groove) r = -2; } half.set(k, r); return r;
      };
      for (let q = 0; q < todo.length; q += 3) {
        const a = todo[q], b = todo[q + 1], c = todo[q + 2], ab = m(a, b), bc = m(b, c), ca = m(c, a), n = (ab >= 0) + (bc >= 0) + (ca >= 0);
        if (!n) (ab + bc + ca < -3 ? loose : flat).push(a, b, c); else if (n === 3) next.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
        else if (n === 1) { if (ab >= 0) next.push(a, ab, c, ab, b, c); else if (bc >= 0) next.push(b, bc, a, bc, c, a); else next.push(c, ca, b, ca, a, b); }
        else if (ab < 0) next.push(c, ca, bc, ca, a, b, ca, b, bc); else if (bc < 0) next.push(a, ab, ca, ab, b, c, ab, c, ca); else next.push(b, bc, ab, bc, c, a, bc, a, ab);
      }
      todo = next;
    }
  };

  // cells made of a single surface
  for (let j = 0; j < 50; j++) for (let i = 0; i < 50; i++) {
    const m = d.cells[j * 50 + i]; if (m === 255) continue;
    const b = nv(), a = way(m, i * 8 + 4, j * 8 + 4), l = lift(m);
    for (const [x, y] of [[i * 8, j * 8], [i * 8 + 8, j * 8], [i * 8 + 8, j * 8 + 8], [i * 8, j * 8 + 8]]) vert(x, y, top(x, y) + l, ...slope(x, y), m, a);
    I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  // cells cut by an edge
  let v0 = 0, i0 = 0;
  for (let k = 0; k < d.gmat.length; k++) {
    const m = d.gmat[k], b = nv(), l = lift(m), n = d.gnv[k];
    const cx = new Int32Array(n).fill(-1);
    for (let q = 0; q < d.gni[k]; q += 3) {           // paving angle comes from the triangle's cell
      const e = d.gi[i0 + q], f = d.gi[i0 + q + 1], g = d.gi[i0 + q + 2], V = d.gv, mx = (V[v0 + e * 2] + V[v0 + f * 2] + V[v0 + g * 2]) / 300, my = (V[v0 + e * 2 + 1] + V[v0 + f * 2 + 1] + V[v0 + g * 2 + 1]) / 300;
      const a = way(m, mx, my); if (cx[e] < 0) cx[e] = a; if (cx[f] < 0) cx[f] = a; if (cx[g] < 0) cx[g] = a;
    }
    for (let q = 0; q < n; q++) { const x = d.gv[v0 + q * 2] / 100, y = d.gv[v0 + q * 2 + 1] / 100; vert(x, y, top(x, y) + l, ...slope(x, y), m, Math.max(0, cx[q])); }
    I.need(d.gni[k]); for (let q = 0; q < d.gni[k]; q++) I.a[I.n++] = b + d.gi[i0 + q];
    v0 += n * 2; i0 += d.gni[k];
  }
  refine(0, gz, lift);
  // curb ramps: close by, the sidewalk is cut along their folds and goes down there. New corners lie on the triangle that is cut, so no crack opens beside it
  const low = exact ? SEAMS.ramps(d.ramp) : [], down = (x, y) => KERB * SEAMS.dip(low, x, y);
  if (low.length) {
    const old = I.done(), met = new Map(); I.n = 0;
    for (let q = 0; q < old.length; q += 3) {
      const t = [old[q], old[q + 1], old[q + 2]], m = A.a[t[0] * 4], [[ax, ay, az], [bx, by, bz], [cx, cy, cz]] = t.map((v) => [P.a[v * 3], -P.a[v * 3 + 2], P.a[v * 3 + 1]]), w = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      const z = (x, y) => az + (((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) * (bz - az) + ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) * (cz - az)) / w;
      if (ROAD.has(m) || Math.abs(w) < 1e-4 || !SEAMS.fold(low, [[ax, ay], [bx, by], [cx, cy]], (p, flat) => {
        const n = flat && m !== M.bike ? M.kerb : m, a = turn(t[0]), c = p.map(([x, y]) => { const k = `${Math.round(x * 500)},${Math.round(y * 500)},${n},${a}`; let v = met.get(k); if (v === undefined) { met.set(k, v = nv()); vert(x, y, z(x, y) - down(x, y), ...slope(x, y), n, a); } return v; });
        for (let i = 2; i < c.length; i++) if (c[i] !== c[i - 1] && c[i] !== c[0] && c[i - 1] !== c[0]) I.push(c[0], c[i - 1], c[i]);
      })) I.push(...t);
    }
    kept = I.n;
  }

  // where the ground is roadway, half a metre to a bit: everything else stands a kerb higher
  const road = new Uint8Array(80000), rough = new Uint8Array(80000), soft = new Uint8Array(80000), paved = new Uint8Array(80000), alley = new Uint8Array(80000), pier = d.pieri.length ? new Uint8Array(80000) : null; let wood = null;       // rough: brick, stone and boards, which you feel through the wheels; wood: the floor of a forest
  for (let q = 0; q < I.n; q += 3) {
    const a = I.a[q], m = A.a[a * 4], to = []; if (ROAD.has(m)) to.push(road); if (ROUGH.has(m)) to.push(rough); if (GIVES.has(m)) to.push(soft); if (m === M.forest) to.push(wood ||= new Uint8Array(80000)); if (PITS.has(m)) to.push(paved); if (m === M.alley) to.push(alley);
    if (to.length) LESS.fill(to, P.a, a * 3, I.a[q + 1] * 3, I.a[q + 2] * 3);
  }

  const walks = (x, y) => { const i = Math.floor(x * 2), j = Math.floor(y * 2), k = j * 800 + i; return i >= 0 && j >= 0 && i < 800 && j < 800 && paved[k >> 3] >> (k & 7) & 1; };
  const lines = (name, fn) => {
    const c = d[name], n = d[name + 'n'], kind = d[name + 'k'];
    for (let k = 0, o = 0; k < n.length; o += n[k] * 2, k++) { const p = []; for (let q = 0; q < n[k]; q++) p.push([c[o + q * 2] / 50, c[o + q * 2 + 1] / 50]); fn(p, kind[k]); }
  };
  const split = (p, step, gap = 0) => {                        // add points so long lines follow the ground, and leave out those that lie closer together than `gap`
    const o = [p[0]];
    for (let i = 1; i < p.length; i++) { const [ax, ay] = o[o.length - 1], [bx, by] = p[i], l = Math.hypot(bx - ax, by - ay), n = l > gap ? Math.ceil(l / step) : 0; for (let k = 1; k <= n; k++) o.push([ax + (bx - ax) * k / n, ay + (by - ay) * k / n]); }
    return o;
  };
  const wall = (p, lo, hi, mat, both) => {            // vertical strip; faces the left of the line
    let far = 0; const W = mat === M.granite ? 2.4 : 4;      // metres until the stones repeat, as in materials.js
    for (let i = 1; i < p.length; i++) {
      const [ax, ay] = p[i - 1], [bx, by] = p[i], L = Math.hypot(bx - ax, by - ay); if (L < .01) continue;
      const nx = -(by - ay) / L, ny = (bx - ax) / L, u = (far - (ax + ox) * ny + (ay + oy) * nx) / W; far += L;
      for (const s of both ? [1, -1] : [1]) {
        const b = nv(), a = (u * s - Math.floor(u * s)) * 255;      // where the courses of this piece begin, so that they run on round every bend
        vert(ax, ay, lo(ax, ay), nx * s, ny * s, 0, mat, a); vert(bx, by, lo(bx, by), nx * s, ny * s, 0, mat, a); vert(bx, by, hi(bx, by), nx * s, ny * s, 0, mat, a); vert(ax, ay, hi(ax, ay), nx * s, ny * s, 0, mat, a);
        if (s > 0) I.push(b, b + 2, b + 1, b, b + 3, b + 2); else I.push(b, b + 1, b + 2, b, b + 2, b + 3);
      }
    }
  };
  // offset copy of a polyline, d metres to its right
  const right = (p, r) => p.map(([x, y], i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x + (b[1] - a[1]) / L * r, y - (b[0] - a[0]) / L * r]; });
  const strip = (a, c, z, mat, an) => {
    const b = nv();
    for (let i = 0; i < a.length; i++) { vert(a[i][0], a[i][1], z(...a[i]), 0, 0, 1, mat, an); vert(c[i][0], c[i][1], z(...c[i]), 0, 0, 1, mat, an); }
    for (let i = 0; i < a.length - 1; i++) I.push(b + i * 2, b + i * 2 + 1, b + i * 2 + 2, b + i * 2 + 2, b + i * 2 + 1, b + i * 2 + 3);
  };

  const bands = [];                                   // four corners and a kind: 2 washed gravel, 3 the curb of a tree pit, 4 the earth in it
  lines('kerb', (p) => {
    p = split(p, 6); const top = (x, y) => gz(x, y) + KERB + .012 - down(x, y);
    if (low.length) p = p.flatMap((q, i) => i ? [...SEAMS.bends(low, p[i - 1], q).map((m) => [p[i - 1][0] + (q[0] - p[i - 1][0]) * m, p[i - 1][1] + (q[1] - p[i - 1][1]) * m]), q] : [q]);
    wall(p, (x, y) => gz(x, y) - .03, top, M.kerb);
    strip(p, right(p, .16), top, M.kerb, 0); if (!exact) return;
    strip(right(p, -.26), p, (x, y) => gz(x, y) + .018, M.kerb, 0);                                       // the gutter
    // a band of washed gravel concrete behind the curb of wide sidewalks, where the posts and trees stand. A guess: usual downtown.
    // It is painted on like the marks of the road, so that it never flickers with the sidewalk below it
    const a = right(p, .16), b = right(p, .72), wide = (i) => [1, 2.4, 3.6].every((r) => { const [x, y] = right(p, r)[i]; return walks(x, y) && !down(x, y); }), ok = p.map((_, i) => wide(i)); for (let i = 1; i < p.length; i++) if (ok[i] && ok[i - 1]) bands.push([a[i - 1], b[i - 1], b[i], a[i], 2]);
  });
  // paved ways over the lawn from the doors, poured in panels, see pipeline/22_paths.py
  if (exact && d.path) for (let i = 0; i < d.path.length; i += 5) {
    const [ax, ay, bx, by, w] = d.path.subarray(i, i + 5), L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / 50)), nx = (by - ay) / L * w / 2, ny = -(bx - ax) / L * w / 2, at = (t, e) => [(ax + (bx - ax) * t + nx * e) / 50, (ay + (by - ay) * t + ny * e) / 50];
    const m = Math.max(1, Math.round(w / 50)); for (let k = 0; k < n; k++) for (let j = 0; j < m; j++) { const e = 1 - 2 * j / m, g = e - 2 / m; bands.push([at(k / n, e), at((k + 1) / n, e), at((k + 1) / n, g), at(k / n, g), 3, 1]); }      // on a slope a wide one would cut through the lawn
    for (let t = 0; t <= 1; t += 20 / L) for (let e = -1; e <= 1; e += 20 / w) { const [x, y] = at(t, e), k = Math.floor(y * 2) * 800 + Math.floor(x * 2); if (x > 0 && y > 0 && x < 400 && y < 400) soft[k >> 3] &= ~(1 << (k & 7)); }
  }
  // street trees in the sidewalk stand in a pit of bark and earth with a curb of concrete round it
  if (exact) for (let i = 0; i < d.th.length; i++) {
    const x = d.txy[i * 2] / 50, y = d.txy[i * 2 + 1] / 50; if (![[0, 0], [.9, 0], [-.9, 0], [0, .9], [0, -.9]].every(([a, b]) => walks(x + a, y + b))) continue;
    const v = way(M.sidewalk, x, y), from = (p, low, high) => { const e = p - (low & 255 | (high & 15) << 8) / 2; return e - Math.round(e / 2048) * 2048; }, t = v < 256 ? v / 255 * Math.PI : Math.atan2(from(y + oy, v >> 16, v >> 4), from(x + ox, v >> 8, v)), c = Math.cos(t), s = Math.sin(t), at = (a, e) => [x + c * a - s * e, y + s * a + c * e], R = .78, r = .68;
    for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) bands.push([at(a[0] * R, a[1] * R), at(b[0] * R, b[1] * R), at(b[0] * r, b[1] * r), at(a[0] * r, a[1] * r), 3]); bands.push([at(-r, -r), at(r, -r), at(r, r), at(-r, r), 4]);
  }
  const boulders = []; if (exact) for (let i = 0; i < d.ok.length; i++) if (STONE.has(d.ok[i] & 63)) boulders.push([d.oxy[i * 2] / 50, d.oxy[i * 2 + 1] / 50]);
  lines('shore', (p, kind) => {
    p = split(p, 6); if (kind === 1) { wall(p, () => -4, (x, y) => gz(x, y) + KERB, M.forest, true); return; }      // a lake between trees: its bank is earth, see 23_trails.py
    wall(p, () => -4, (x, y) => gz(x, y) + KERB, M.granite, true);
    // stones cap the wall, but not where a lawn runs out to the boulders of a natural shore: there the turf ends by itself
    const a = p, b = right(p, .3), inland = right(p, 1), grown = (i) => { const [x, y] = inland[i], k = Math.floor(y * 2) * 800 + Math.floor(x * 2); return x > 0 && y > 0 && x < 400 && y < 400 && soft[k >> 3] >> (k & 7) & 1 && boulders.some(([u, v]) => Math.hypot(u - p[i][0], v - p[i][1]) < 7); };
    for (let i = 1; i < p.length; i++) if (!(exact && grown(i - 1) && grown(i))) strip([a[i - 1], a[i]], [b[i - 1], b[i]], (x, y) => gz(x, y) + KERB + .01, M.granite, 0);
  });

  // bridge decks
  const dz = (x, y) => T.deck(ox + x, oy + y) ?? gz(x, y);
  // Two decks at different heights can touch, a stair beside a viaduct for example. Between them the height jumps: how far along from a to b, or 0
  const jump = (ax, ay, bx, by) => { if (Math.abs(dz(ax, ay) - dz(bx, by)) < .8) return 0; let z = dz(ax, ay); for (let k = 1; k <= 8; k++) { const h = dz(ax + (bx - ax) * k / 8, ay + (by - ay) * k / 8); if (Math.abs(h - z) > .8) return (k - .5) / 8; z = h; } return 0; };
  const torn = (g, q) => [0, 1, 2].some((e) => { const a = g.a[q + e] * 3, b = g.a[q + (e + 1) % 3] * 3; return jump(P.a[a], -P.a[a + 2], P.a[b], -P.a[b + 2]); });
  const lean = (x, y) => { const a = jump(x - 3, y, x + 3, y) ? 0 : (dz(x - 3, y) - dz(x + 3, y)) / 6, c = jump(x, y - 3, x, y + 3) ? 0 : (dz(x, y - 3) - dz(x, y + 3)) / 6, l = 1 / Math.hypot(a, c, 1); return [a * l, c * l, l]; };
  const smooth = (from, lift, normal) => { same(from); const far = mid.n; refine(from, dz, () => lift, normal); mend(mid, far, lift); mend(I, from, lift); };
  // each triangle there belongs to one of the two, or the higher deck would hang down to the lower one like a curtain
  const mend = (g, from, lift) => {
    for (let q = from; q < g.n; q += 3) {
      if (!torn(g, q)) continue; const c = [0, 1, 2].map((e) => g.a[q + e]), x = c.reduce((s, k) => s + P.a[k * 3], 0) / 3, y = -c.reduce((s, k) => s + P.a[k * 3 + 2], 0) / 3, z = dz(x, y) + lift;
      c.forEach((k, e) => { if (Math.abs(P.a[k * 3 + 1] - z) < .8) return; g.a[q + e] = nv(); vert(P.a[k * 3], -P.a[k * 3 + 2], z, 0, 0, Math.sign(N.a[k * 4 + 1]), A.a[k * 4], turn(k)); });
    }
  };
  // A bridge is drawn 1.5 m thick. Where people pass below, it leaves them their height, as real ones do: HEAD over the floor there, as far as SLIM allows. A low one is as thin as THIN, so that there is ROOM for a person
  const HEAD = 2.95, SLIM = .65, THIN = .45, ROOM = 2.3, under = d.meta.below || [], girder = (x, y, thick) => {
    let m = 196, floor = 0; for (const [u, v, z] of under) { const e = (u - x) ** 2 + (v - y) ** 2; if (e < m) { m = e; floor = z; } } if (m === 196) return thick;
    const high = dz(x, y) - floor, thin = Math.min(thick, Math.max(Math.min(SLIM, Math.max(THIN, high - ROOM)), high - HEAD)), t = Math.min(1, Math.max(0, (Math.sqrt(m) - 9) / 5)); return thin + (thick - thin) * t * t * (3 - 2 * t);
  };
  const railSeg = [], up = new Grow(Float32Array), ui = new Grow(Uint32Array);      // the underside once more, as what casts the bridge's shadow: the ground casts none
  const decks = [[d.deckv, d.decki, M.deck, 1.5], [d.rdeckv, d.rdecki, M.gravel, 1.8]];
  for (let k = 0, v0 = 0, i0 = 0; k < (d.tmat?.length || 0); v0 += d.tnv[k] * 2, i0 += d.tni[k], k++) if (d.tmat[k] & 128) decks.push([d.tv.subarray(v0, v0 + d.tnv[k] * 2), d.ti.subarray(i0, i0 + d.tni[k]), d.tmat[k] & 127, 1.5]);      // a track or a sidewalk on a bridge
  for (const [v, t, top, thick] of decks) {
    if (!t.length) continue;
    for (const s of [1, -1]) {
      const b = nv(), top0 = I.n;
      for (let q = 0; q < v.length; q += 2) { const x = v[q] / 100, y = v[q + 1] / 100; vert(x, y, dz(x, y) + (s > 0 ? .02 : -girder(x, y, thick)), ...lean(x, y).map((k) => k * s), s > 0 ? top : M.concrete, way(top, x, y)); }
      for (let q = 0; q < t.length; q += 3) if (s > 0) I.push(b + t[q], b + t[q + 1], b + t[q + 2]); else I.push(b + t[q], b + t[q + 2], b + t[q + 1]);
      if (s < 0) { const n = up.n / 3; for (let q = 0; q < v.length; q += 2) up.push(v[q] / 100, dz(v[q] / 100, v[q + 1] / 100) - girder(v[q] / 100, v[q + 1] / 100, thick), -v[q + 1] / 100); for (let q = 0; q < t.length; q += 3) { const c = [0, 1, 2].map((e) => [v[t[q + e] * 2] / 100, v[t[q + e] * 2 + 1] / 100]); if (!c.some((a, e) => jump(...a, ...c[(e + 1) % 3]))) ui.push(n + t[q], n + t[q + 2], n + t[q + 1]); } }
      if (s > 0) smooth(top0, .02, lean); else {      // the underside stays coarse, except where it is torn
        const whole = [], low = [], bad = [], lies = (c) => { const X = c.map((k) => P.a[k * 3]), Y = c.map((k) => -P.a[k * 3 + 2]), x0 = Math.min(...X) - 14, x1 = Math.max(...X) + 14, y0 = Math.min(...Y) - 14, y1 = Math.max(...Y) + 14; return under.some(([u, v]) => u > x0 && u < x1 && v > y0 && v < y1); };
        for (let q = top0; q < I.n; q += 3) { const c = I.a.subarray(q, q + 3); (torn(I, q) ? bad : under.length && lies([...c]) ? low : whole).push(...c); } const back = (x, y) => lean(x, y).map((k) => -k);
        if (bad.length || low.length) { I.n = top0; add(I, whole); if (low.length) { const from = I.n; add(I, low); same(from); refine(from, (x, y) => dz(x, y) - girder(x, y, thick), () => 0, back); } if (bad.length) { const from = I.n; add(I, bad); smooth(from, -thick, back); } }
      }
    }
  }
  // the strip behind a wall between two street levels: the same surfaces as on the ground beside it, without an underside
  for (let k = 0, v0 = 0, i0 = 0; k < (d.tmat?.length || 0); v0 += d.tnv[k] * 2, i0 += d.tni[k], k++) {
    if (d.tmat[k] & 128) continue; const b = nv(), top0 = I.n;
    for (let q = v0; q < v0 + d.tnv[k] * 2; q += 2) { const x = d.tv[q] / 100, y = d.tv[q + 1] / 100; vert(x, y, dz(x, y) + .02, ...lean(x, y), d.tmat[k], way(d.tmat[k], x, y)); }
    for (let q = i0; q < i0 + d.tni[k]; q++) I.push(b + d.ti[q]);
    refine(top0, dz, () => .02, lean);
  }
  // An open railing on a bridge: a round rail for the hand, and one thin sheet below it, on which the shader draws posts and upright bars
  const bp = new Grow(Float32Array, 256), bn = new Grow(Int8Array, 256), bs = new Grow(Float32Array, 256), bi = new Grow(Uint32Array, 256);
  const bars = (p, foot) => {
    const top = (x, y) => foot(x, y) + RAILING - .16, low = (x, y) => top(x, y) - .06, l = right(p, -.035), r = right(p, .035); for (const q of [l, r.toReversed()]) wall(q, low, top, M.metal); strip(l, r, top, M.metal, 0);
    let s = 0; for (let i = 1; i < p.length; i++) {
      const [ax, ay] = p[i - 1], [bx, by] = p[i], L = Math.hypot(bx - ax, by - ay); if (L < .01) continue; const b = bp.n / 3, a0 = foot(ax, ay), b0 = foot(bx, by), h = RAILING - .2, nx = -(by - ay) / L * 127, nz = -(bx - ax) / L * 127;
      bp.push(ax, a0, -ay, bx, b0, -by, bx, b0 + h, -by, ax, a0 + h, -ay); for (let k = 0; k < 4; k++) bn.push(nx, 0, nz, 0); bs.push(s, 0, s + L, 0, s + L, h, s, h); bi.push(b, b + 1, b + 2, b, b + 2, b + 3); s += L;
    }
  };
  lines('dedge', (p, kind) => {
    const across = kind & 64; kind &= 63;      // 64: a way comes on to the deck here
    if (kind === 3) {      // the abutment: below the end of a bridge the room gets too low for a rider
      p = split(p, 3).filter(([x, y]) => !handmade(x + ox, y + oy)); if (p.length < 2) return; wall(p, (x, y) => bed(x, y) - .3, (x, y) => dz(x, y) - .3, M.concrete, true);
      for (let i = 1; i < p.length; i++) railSeg.push(p[i - 1][0] + ox, p[i - 1][1] + oy, p[i][0] + ox, p[i][1] + oy, dz(...p[i]) - .3, bed(...p[i]) - .3); return;
    }
    if (kind === 5) {       // a low wall that holds the ground behind a quay, a seat for whoever comes by. The land is on its left
      p = split(p, 2); const l = right(p, -.23), r = right(p, .23), foot = right(p, .7).map((q) => gz(...q)), up = right(p, -1.1).map((q, i) => Math.min(foot[i] + 1.3, Math.max(foot[i] + .42, gz(...q) + .05))), tops = up.map((_, i) => { const w = up.slice(Math.max(0, i - 2), i + 3); return w.reduce((a, b) => a + b) / w.length; });
      const near = (x, y) => { let n = 0, m = 9e9; for (let i = 0; i < p.length; i++) { const e = Math.hypot(p[i][0] - x, p[i][1] - y); if (e < m) { m = e; n = i; } } return n; }, top = (x, y) => tops[near(x, y)], low = (x, y) => foot[near(x, y)] - .5;
      for (const q of [l, r.toReversed(), [r[0], l[0]], [l.at(-1), r.at(-1)]]) wall(q, low, top, M.concrete); strip(l, r, top, M.concrete, 0);
      for (let i = 1; i < p.length; i++) railSeg.push(p[i - 1][0] + ox, p[i - 1][1] + oy, p[i][0] + ox, p[i][1] + oy, tops[i], foot[i] - .5); return;
    }
    if (kind === 10) {      // two decks at different heights that touch share one wall: it holds the upper one and stands as a parapet above both
      p = split(p, 4); const sides = [right(p, -.9), right(p, .9)], at = p.map((_, i) => sides.map((q) => dz(...q[i]))), low = p.map((_, i) => Math.min(...at[i])), high = p.map((_, i) => Math.max(...at[i]) + .95), l = right(p, -.18), r = right(p, .18), end = p.length - 1;
      const near = (x, y) => { let n = 0, m = 9e9; for (let i = 0; i <= end; i++) { const e = Math.hypot(p[i][0] - x, p[i][1] - y); if (e < m) { m = e; n = i; } } return n; }, base = (x, y) => low[near(x, y)] - 1.5, top = (x, y) => high[near(x, y)];
      for (const q of [l, r.toReversed(), [r[0], l[0]], [l[end], r[end]]]) wall(q, base, top, M.concrete); strip(l, r, top, M.concrete, 0);
      for (let i = 1; i <= end; i++) railSeg.push(p[i - 1][0] + ox, p[i - 1][1] + oy, p[i][0] + ox, p[i][1] + oy, high[i], low[i] - 1.5); return;
    }
    const open = kind === 11; if (open) kind = 0;
    if (kind > 7) {         // on a bridge: 8 a concrete barrier beside a track for bikes, 9 a low curb
      p = split(p, 4); const w = kind === 8 ? .2 : .08, h = kind === 8 ? .8 : .12, l = right(p, -w), r = right(p, w), low = (x, y) => dz(x, y) - .05, top = (x, y) => dz(x, y) + h;
      for (const q of [l, r.toReversed(), [r[0], l[0]], [l.at(-1), r.at(-1)]]) wall(q, low, top, M.concrete); strip(l, r, top, M.concrete, 0);
      if (kind === 8) for (let i = 1; i < p.length; i++) railSeg.push(p[i - 1][0] + ox, p[i - 1][1] + oy, p[i][0] + ox, p[i][1] + oy, dz(...p[i]) + h, dz(...p[i]) - .3); return;
    }
    p = split(p, 6, .06); const stone = kind > 5 ? M.granite : M.concrete, up = open ? .16 : kind === 4 || kind === 7 ? .1 : kind ? .95 : .82; if (kind > 5) kind = 2; const rail = kind === 1, th = [1.5, 1.8, 90, 0, 1.5][kind], own = (x, y) => handmade(x + ox, y + oy);
    // kind 0: a bridge, 1: a railway bridge, 2: a terrace on its wall, 3: the abutment below the end of a bridge, 4: a footbridge, which only gets a kerb, for an open railing stands on it, 6: a terrace in a park, of rough stone, 7: the same where only lawn lies on top, without a parapet, 8 and 9: above
    // a railing stands where the ground, right there or a step outside, lies too low to step down to
    const low = (x, y, ux, uy) => Math.min(bed(x, y), ...[1, -1].map((k) => [x - uy * k, y + ux * k]).filter((q) => !T.rideable(q[0] + ox, q[1] + oy)).map((q) => bed(...q)));
    let run = [];
    const flush = () => { if (run.length > 1) {
      const want = run.map(([x, y]) => dz(x, y) + up), top = kind === 2 ? SEAMS.tops(run, want, up > .9 ? .6 : .25) : want, rim = (x, y) => { let n = 0, m = 9e9; for (let i = 0; i < run.length; i++) { const e = Math.hypot(run[i][0] - x, run[i][1] - y); if (e < m) { m = e; n = i; } } return top[n]; };      // a terrace has a straight top
      wall(run, (x, y) => Math.max(dz(x, y) - (kind === 2 ? th : girder(x, y, th)), bed(x, y) - .2), rim, stone, true); strip(right(run, -.12), right(run, .12), rim, stone, 0); if (open) bars(run, (x, y) => dz(x, y) + up); if (!rail) for (let i = 1; i < run.length; i++) railSeg.push(run[i - 1][0] + ox, run[i - 1][1] + oy, run[i][0] + ox, run[i][1] + oy, open ? dz(...run[i]) + RAILING : top[i] + .05, kind === 2 ? bed(...run[i]) - .3 : dz(...run[i]) - Math.min(.8, girder(...run[i], th))); } run = []; };      // a terrace is solid down to the ground below
    // too low for a railing: a plain side closes the slit between the deck and the ground
    // and along the way, not across it, a curb goes on from where the railing ends
    let side = [], from = null, to = null; const way = (r, i) => { const a = r[i], b = r[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, curb = (q, u) => {
      let n = 1; while (n < q.length && Math.abs((q[n][0] - q[n - 1][0]) * u[0] + (q[n][1] - q[n - 1][1]) * u[1]) > .8 * Math.hypot(q[n][0] - q[n - 1][0], q[n][1] - q[n - 1][1])) n++;
      const c = q.slice(0, n), t = (x, y) => dz(x, y) + KERB; if (n < 2) return; for (const k of [right(c, -.12), right(c, .12)]) wall(k, (x, y) => dz(x, y) - .05, t, stone, true); strip(right(c, -.12), right(c, .12), t, stone, 0);
    };
    const face = () => {
      if (side.length > 1) {
        const most = Math.max(...side.map((q) => dz(...q) - bed(...q))); if (most > .03) wall(side, (x, y) => Math.min(bed(x, y), dz(x, y)) - .3, dz, most < .2 ? M.deck : M.concrete, true);      // a joint in the asphalt, no pale line across the road
        if (kind === 0 && from && !across) curb(side, from); if (kind === 0 && to && !across) curb(side.toReversed(), to);
      }
      side = []; from = to = null;
    };
    let last = null; for (const [i, q] of p.entries()) {
      if (kind !== 2 && i && jump(...p[i - 1], ...q)) { flush(); face(); last = null; }      // from one deck to another at a different height there is no railing
      const [ax, ay] = p[Math.max(0, i - 1)], [bx, by] = p[i ? i : 1] || q, l = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / l, uy = (by - ay) / l, high = (x, y) => dz(x, y) - low(x, y, ux, uy) > [.7, .9, .2, 0, .7][kind] && !own(x, y), now = high(...q);
      if (last !== null && now !== last) { let u = 0, v = 1; for (let k = 0; k < 4; k++) { const m = (u + v) / 2; if (high(ax + (bx - ax) * m, ay + (by - ay) * m) === last) u = m; else v = m; } const m = last ? u : v; if (m > 0 && m < 1) run.push([ax + (bx - ax) * m, ay + (by - ay) * m]); }      // to the very end of the drop
      if (now) run.push(q); else { if (run.length > 1) from = way(run, run.length - 2), side.push(run.at(-1)); flush(); } last = now;
      if (now || own(...q)) { if (side.length && now) { side.push(run[0]); if (run.length > 1) to = way(run, 0); else to = [ux, uy]; } face(); } else side.push(q);
    }
    flush(); face();
  });
  // Columns below high decks: in rows across the deck, each with a beam on top that carries it. pipeline/posts.py says where. A map from before that has none, and gets one every 33 m
  const column = (x, y, top, r = 1.1) => { const ring = []; for (let k = 0; k <= 10; k++) ring.push([x + Math.cos(k * Math.PI / 5) * r, y - Math.sin(k * Math.PI / 5) * r]); wall(ring, () => Math.min(bed(x, y), 0) - 4, () => top, M.concrete); };
  for (const [x, y, ux, uy, from, to, ...at] of d.meta.posts || []) {
    const mid = T.deck(ox + x, oy + y), room = mid === null ? 0 : mid - bed(x, y); if (room < COLUMNS.HIGH) continue;
    const spot = (o) => [x + ux * o, y + uy * o], high = (o) => T.deck(...spot(o).map((v, i) => v + (i ? oy : ox))), ends = [from, Math.max(from, at[0] - 1.4), Math.min(to, at.at(-1) + 1.4), to], z = ends.map(high);
    const deep = z.some((v, i) => v === null || i && Math.abs(v - z[i - 1]) > .1 * (ends[i] - ends[i - 1]) + .3) || under.some(([u, v]) => (u - x) ** 2 + (v - y) ** 2 < 400) ? 0 : Math.min(1.1, room - 5), beam = deep > .4;      // none where people pass below or two decks meet
    if (beam) {
      const low = [.45, 1, 1, .45].map((k, i) => z[i] - 1.4 - deep * k), side = (o, e) => { const [a, b] = spot(o); return [a - uy * e * .8, b + ux * e * .8]; }, face = (q, ...n) => { const v = nv(); for (const [a, b, c] of q) vert(a, b, c, ...n, M.concrete, 0); I.push(v, v + 1, v + 2, v, v + 2, v + 3); };
      for (let i = 0; i < 3; i++) if (ends[i + 1] - ends[i] > .05) {
        for (const e of [1, -1]) { const p = side(ends[i], e), q = side(ends[i + 1], e), A = [...p, low[i]], B = [...q, low[i + 1]], C = [...q, z[i + 1] - 1.4], D = [...p, z[i] - 1.4]; face(e > 0 ? [B, A, D, C] : [A, B, C, D], -uy * e, ux * e, 0); }
        const t = (low[i + 1] - low[i]) / (ends[i + 1] - ends[i]), l = Math.hypot(t, 1); face([[...side(ends[i], 1), low[i]], [...side(ends[i + 1], 1), low[i + 1]], [...side(ends[i + 1], -1), low[i + 1]], [...side(ends[i], -1), low[i]]], ux * t / l, uy * t / l, -1 / l);
      }
      for (const [i, e] of [[0, -1], [3, 1]]) { const p = side(ends[i], -e), q = side(ends[i], e); face([[...p, low[i]], [...q, low[i]], [...q, z[i] - 1.4], [...p, z[i] - 1.4]], ux * e, uy * e, 0); }
    }
    for (const o of at) { const h = high(o); if (h !== null && h - bed(...spot(o)) > 3) column(...spot(o), h - 1.4 - (beam ? deep - .05 : 0), COLUMNS.thick(from, to)); }
  }
  if (!d.meta.posts) for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) {
    const x = i * 33 + 16, y = j * 33 + 16, X = ox + x, Y = oy + y, z = T.deck(X, Y); if (z === null || beside(X, Y) || z - bed(x, y) < COLUMNS.HIGH || d.meta.held?.some(([a, b, r]) => Math.hypot(X - a, Y - b) < r)) continue;      // held: a model brings its own piers here
    column(x, y, z - 1.4);
  }
  // docks
  if (d.pieri.length) {
    const b = nv(); for (let q = 0; q < d.pierv.length; q += 2) vert(d.pierv[q] / 100, d.pierv[q + 1] / 100, SEA + .6, 0, 0, 1, M.planks, 0);
    for (const q of d.pieri) I.push(b + q);
    for (let q = 0; q < d.pieri.length; q += 3) {       // half-metre squares with planks, so that every dock carries whoever steps on it
      const [ax, ay, bx, by, cx, cy] = [0, 1, 2].flatMap((k) => [d.pierv[d.pieri[q + k] * 2] / 50, d.pierv[d.pieri[q + k] * 2 + 1] / 50]), w = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(w) < 1e-6) continue;
      for (let j = Math.max(0, Math.floor(Math.min(ay, by, cy))); j <= Math.min(799, Math.max(ay, by, cy)); j++) for (let i = Math.max(0, Math.floor(Math.min(ax, bx, cx))); i <= Math.min(799, Math.max(ax, bx, cx)); i++) { const x = i + .5 - ax, y = j + .5 - ay, u = (x * (cy - ay) - (cx - ax) * y) / w, v = ((bx - ax) * y - x * (by - ay)) / w; if (u >= 0 && v >= 0 && u + v <= 1) { const k = j * 800 + i; pier[k >> 3] |= 1 << (k & 7); } }
    }
    lines('pedge', (p) => wall(p, () => SEA - .5, () => SEA + .6, M.planks, true));
  }
  lines('rail', (p) => { p = split(p, 8); for (const o of [-.72, .72]) { const a = right(p, o - .035), c = right(p, o + .035); strip(a, c, (x, y) => gz(x, y) + KERB + .1, M.metal, 0); } });

  // low curbs with gaps between bikes and cars on the road, and a post on every other one. Without gaps and posts between a bike path and the walk beside it
  if (exact) lines('mark', (p, kind) => {
    const k = kind & 47, on = k === 40, w = on ? .08 : .13; if (k !== 39 && !on) return; const z = kind & 16 ? dz : on ? (x, y) => gz(x, y) + KERB - down(x, y) : gz, q = split(p, 1.5); for (let i = on ? q.length - 1 : 2; i < q.length; i += 2) {
      const a = q.slice(on ? 0 : i - 1, i + 1), l = right(a, -w), r = right(a, w), top = (x, y) => z(x, y) + .13; wall(l, z, top, M.kerb); wall(r.toReversed(), z, top, M.kerb); wall([r[0], l[0]], z, top, M.kerb); wall([l.at(-1), r.at(-1)], z, top, M.kerb); strip(l, r, top, M.kerb, 0);
      if (!on && i % 4 === 2) { const [x, y] = [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2], e = .04; wall([[x - e, y - e], [x + e, y - e], [x + e, y + e], [x - e, y + e], [x - e, y - e]].reverse(), top, (x, y) => z(x, y) + .85, M.kerb); }
    }
  });

  // rock and sand between the seawall and the water: one height per metre, see pipeline/shore.py
  let fore = null;
  if (d.fore?.length) {
    const n = 401, h = fore = LESS.foreOf(d.fore);
    const at = new Int32Array(n * n).fill(-1), z = (k) => (h[k] & 1023) / 100 - 1;
    const point = (i, j) => { const k = j * n + i; if (at[k] >= 0) return at[k]; const s = (a, b) => (h[b] && h[a] ? z(a) - z(b) : 0), dx = s(i ? k - 1 : k, i < n - 1 ? k + 1 : k) / 2, dy = s(j ? k - n : k, j < n - 1 ? k + n : k) / 2, l = 1 / Math.hypot(dx, dy, 1), rock = !(h[k] & 1024), e = rock ? .34 * Math.min(1, .03 + Math.abs(z(k) - SEA) * 1.8) : z(k) < 1.1 ? .008 : .06; at[k] = nv(); vert(i + (hash(i + ox, j + oy) - .5) * .7 * rock, j + (hash(j + oy, i + ox) - .5) * .7 * rock, z(k) + (hash(i * 7 + ox, j * 3 + oy) - .4) * e, dx * l, dy * l, l, rock ? M.shorerock : M.shoresand, way(0, i, j)); return at[k]; };
    // squares of 2 m are enough from further off, `mid` gets those, and where everything lies under water
    const drowned = (k) => { for (let q = 0; q < 9; q++) { const c = k + q % 3 + (q / 3 | 0) * n; if (z(c) > SEA - (h[c] & 1024 ? .12 : .5)) return false; } return true; };
    const has = (i, j, s) => { const k = j * n + i; return h[k] && h[k + s] && h[k + n * s] && h[k + (n + 1) * s]; }, face = (to, i, j, s) => { const a = point(i, j), b = point(i + s, j), c = point(i + s, j + s), e = point(i, j + s); if (hash(j * n + i, ox) < .5) to.push(a, b, c, a, c, e); else to.push(a, b, e, b, c, e); };
    same(I.n);
    for (let j = 0; j < n - 1; j += 2) for (let i = 0; i < n - 1; i += 2) {
      const all = [0, 1, 2, 3].filter((q) => has(i + (q & 1), j + (q >> 1), 1)); if (all.length === 4 && drowned(j * n + i)) face(I, i, j, 2); else for (const q of all) face(I, i + (q & 1), j + (q >> 1), 1);
      if (all.length === 4) face(mid, i, j, 2); else for (const q of all) face(mid, i + (q & 1), j + (q >> 1), 1);
    }
    kept = I.n;
  }

  // painted lines are a separate mesh so they can sit just above the road
  const pp = new Grow(Float32Array), pc = new Grow(Uint8Array), pi = new Grow(Uint32Array);
  const quad = (a, b, w, z, col, wear) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .02) return;
    const nx = -(b[1] - a[1]) / L * w / 2, ny = (b[0] - a[0]) / L * w / 2, k = pp.n / 3;
    for (const [x, y] of [[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]]) { pp.push(x, z(x, y), -y); pc.push(col, wear, 0, 0); }
    pi.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  for (const o of bands) {      // a panel of a way over the lawn is laid in quarters where the lawn bends, or it would stand through
    const [A, B, C, D, kind, way = 0] = o, at = (u, v) => [0, 1].map((e) => (A[e] * (1 - u) + B[e] * u) * (1 - v) + (D[e] * (1 - u) + C[e] * u) * v), h = (u, v) => gz(...at(u, v)), n = way && Math.max(Math.abs(2 * h(.5, .5) - h(0, 0) - h(1, 1)), Math.abs(2 * h(.5, .5) - h(0, 1) - h(1, 0))) > .02 ? 2 : 1, k = pp.n / 3;
    for (let v = 0; v <= n; v++) for (let u = 0; u <= n; u++) { const [x, y] = at(u / n, v / n); pp.push(x, gz(x, y) + KERB + (way ? .022 : kind > 2 ? .016 : .008), -y); pc.push(kind, way, u / n * 255, v / n * 255); if (u < n && v < n) { const a = k + v * (n + 1) + u, c = a + n + 2; pi.push(a, a + 1, c, a, c, c - 1); } }
  }
  // a turn arrow from its foot to its tip; bits: 1 straight on, 2 left, 4 right
  const arrow = (a, b, bits, z) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) return; const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, at = (s, l) => [a[0] + ux * s - uy * l, a[1] + uy * s + ux * l];
    const tip = (p, q, r) => { const k = pp.n / 3; for (const [x, y] of [p, q, r]) { pp.push(x, z(x, y), -y); pc.push(0, 60, 0, 0); } pi.push(k, k + 1, k + 2); };
    quad(at(0, 0), at(bits & 1 ? L - .9 : L * .5, 0), .18, z, 0, 60); if (bits & 1) tip(at(L - .95, -.32), at(L, 0), at(L - .95, .32));
    for (const e of [bits & 2 ? 1 : 0, bits & 4 ? -1 : 0]) if (e) { const m = L * .5, c = at(m + .28, e * .22), d = at(m + .36, e * .55); quad(at(m - .04, 0), c, .18, z, 0, 60); quad(c, d, .18, z, 0, 60); const p = at(m - .02, e * .5), q = at(m + .5, e * 1.2), r = at(m + .72, e * .48); e > 0 ? tip(p, r, q) : tip(p, q, r); }
  };
  // what is painted for bikes, see pipeline/20_bikeways.py: on the road, on a bridge, or on a track that lies a kerb higher
  const lies = (x, y) => { const k = Math.floor(y * 2) * 800 + Math.floor(x * 2); return gz(x, y) + (road[k >> 3] >> (k & 7) & 1 ? .014 : KERB + .012 - down(x, y)); };
  const bikes = (p, k, z) => {
    if (k === 2 || k === 5) {                         // a bike with a diamond, or with two chevrons where cars share the lane
      const [[ax, ay], [bx, by]] = p, L = Math.hypot(bx - ax, by - ay) || 1, rx = (by - ay) / L * .6, ry = -(bx - ax) / L * .6, q = pp.n / 3; for (const [x, y, u, v] of [[ax - rx, ay - ry, 0, 0], [ax + rx, ay + ry, 255, 0], [bx + rx, by + ry, 255, 255], [bx - rx, by - ry, 0, 255]]) { pp.push(x, z(x, y), -y); pc.push(k === 2 ? 5 : 6, 60, u, v); }
      return pi.push(q, q + 1, q + 2, q, q + 2, q + 3);
    }
    if (k === 3) {                                    // green where cars cross: one ribbon, so that a bend has no gaps
      const q = split(p, 2), l = right(q, -1.35), n = pp.n / 3; right(q, 1.35).forEach((r, i) => { for (const [x, y] of [r, l[i]]) { pp.push(x, z(x, y), -y); pc.push(7, 0, 0, 0); } if (i) { const c = n + i * 2; pi.push(c - 2, c, c + 1, c - 2, c + 1, c - 1); } }); return;
    }
    if (k === 4) {                                    // white squares on both sides of it, evenly spaced also round a bend
      for (const e of [1.55, -1.55]) right(p, e).reduce((t, [x, y], i, s) => { if (!i) return .2; const [ax, ay] = s[i - 1], L = Math.hypot(x - ax, y - ay), at = (d) => [ax + (x - ax) * d / L, ay + (y - ay) * d / L]; for (; t < L; t += .8) quad(at(t - .2), at(t + .2), .4, z, 0, 60); return t - L; }, .2);
      return;
    }
    if (k > 6) return; const s = split(p, k === 0 ? 4 : 1);      // 0 edge of a lane, 1 middle of a track, 6 green in blocks
    for (let i = 1; i < s.length; i++) { const a = s[i - 1], b = s[i]; if (k === 0) quad(a, b, .1, z, 0, 90); else if (k === 1 ? i % 3 === 0 : i % 2) quad(a, b, k === 1 ? .1 : 1.5, z, k === 1 ? 1 : 7, 60); }
  };
  lines('mark', (p, kind) => {
    if (kind & 32) return bikes(p, kind & 15, kind & 16 ? (x, y) => dz(x, y) + .035 : lies);
    const onDeck = kind & 16, k = kind & 15, z = onDeck ? (x, y) => dz(x, y) + .035 : (x, y) => gz(x, y) + .014;
    if (k === 3) return quad(p[0], p[1], .6, z, 0, 60);
    if (k === 6) { const q = split(p, 2); for (let i = 1; i < q.length; i++) quad(q[i - 1], q[i], .45, z, 0, 60); return; }
    if (k > 7) return arrow(p[0], p[1], k & 7, z);
    if (k === 4) { const q = split(p, 4); for (let i = 1; i < q.length; i++) quad(q[i - 1], q[i], .2, z, 0, 60); return; }
    const w = .11, col = k === 2 || k === 5 ? 1 : 0;
    if (k === 1 || k === 5) {                         // dashes: 3 m on, 6 m off
      let s = 0; const q = split(p, 1.5);
      for (let i = 1; i < q.length; i++) { const L = Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); if (s % 9 < 3) quad(q[i - 1], q[i], w, z, col, 90); s += L; }
    } else { const q = split(p, 4); for (let i = 1; i < q.length; i++) quad(q[i - 1], q[i], w, z, col, 90); }
  });
  same(I.n);
  const [foot, rise] = exact ? SEAMS.underfoot(P, A, I, (x, y) => gz(x, y) + KERB) : [null, null]; if (exact) SEAMS.seams(P, N, A, I, HEMMED); return { foot, rise, rim: foot && SEAMS.rims(foot, P, A, I), under: { pos: up.done(), idx: ui.done() }, ground: { pos: P.done(), nor: N.done(), mat: A.done(), ...LESS.squares(P.a, exact ? I.done() : new Uint32Array(0), mid.done()) }, paint: { pos: pp.done(), mat: pc.done(), idx: pi.done() }, bars: { pos: bp.done(), nor: bn.done(), at: bs.done(), idx: bi.done() }, railSeg, road, alley, rough, soft, wood, pier, fore };
}

// Some buildings are mapped twice, or share a wall or a roof with their neighbour. Two surfaces in the same place flicker, so the
// smaller building steps back by the width of a hand, or two: its walls inwards, its flat roofs down.
const TOUCH = .02, STEP = .08, MOST = 7;
function apart(faces, pos) {
  const size = new Map(), own = new Map(), foes = new Map(), cells = new Map(), foe = (a, b, g, h) => { const l = foes.get(a); l ? l.push([b, g, h]) : foes.set(a, [[b, g, h]]); }, reach = MOST * STEP;
  const inside = (rings, x, y) => { let o = false; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) o = !o; return o; };
  const over = (a, b) => { for (let i = 0; i < a.tri.length; i += 3) { const [p, q, r] = [a.flat[a.tri[i]], a.flat[a.tri[i + 1]], a.flat[a.tri[i + 2]]]; if (inside(b.rings, (p[0] + q[0] + r[0]) / 3, (p[1] + q[1] + r[1]) / 3)) return true; } return false; };
  // how far a stands in front of b at both ends of what they share, or nothing when they are well apart
  const gaps = (a, b) => {
    if (a.rings) { const g = a.z - b.z; return Math.abs(g) < reach && (over(a, b) || over(b, a)) ? [g, g] : null; }
    const c = a.nx * b.nx + a.ny * b.ny, lo = Math.max(a.u0, b.u0), hi = Math.min(a.u1, b.u1); if (c < .999 || hi - lo < .1 || Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) < .1) return null;
    const s = b.ny * a.nx - b.nx * a.ny, g = a.at * c + lo * s - b.at, h = a.at * c + hi * s - b.at; return Math.min(Math.abs(g), Math.abs(h)) < reach || g * h < 0 ? [Math.min(g, h), Math.max(g, h)] : null;
  };
  for (const f of faces) {
    own.set(f.unit, f.own); if (!f.rings) size.set(f.own, (size.get(f.own) || 0) + (f.u1 - f.u0) * (f.z1 - f.z0));
    const line = f.rings ? Math.round(f.z) + 1000 : Math.round(Math.atan2(f.ny, f.nx) * 20) + 63, xs = f.flat.map((v) => v[0]), ys = f.flat.map((v) => v[1]); f.box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    for (let i = -1; i <= 1; i++) for (const g of cells.get(f.rings ? line + i : (line + i + 126) % 126) || []) { const q = g.unit !== f.unit && f.box[0] < g.box[2] + reach && g.box[0] < f.box[2] + reach && f.box[1] < g.box[3] + reach && g.box[1] < f.box[3] + reach && gaps(f, g); if (q) { foe(f.unit, g.unit, q[0], q[1]); foe(g.unit, f.unit, -q[1], -q[0]); } }
    const at = f.rings ? line : line % 126, l = cells.get(at); l ? l.push(f) : cells.set(at, [f]);
  }
  const back = new Map(); for (const u of [...foes.keys()].sort((a, b) => (size.get(own.get(b)) || 0) - (size.get(own.get(a)) || 0) || a - b)) {
    let k = 0; while (k < MOST && foes.get(u).some(([v, g, h]) => { const m = back.has(v) ? (k - back.get(v)) * STEP : 1e9; return g - m < TOUCH && h - m > -TOUCH; })) k++; back.set(u, k);
  }
  const moved = (u) => (back.get(u) || 0) * STEP; for (const f of faces) { const m = moved(f.unit); if (m) for (let i = f.k * 3; i < (f.k + f.n) * 3; i += 3) if (f.rings) pos[i + 1] -= m; else { pos[i] -= f.nx * m; pos[i + 2] += f.ny * m; } } return moved;
}

// The shops of a tile, in its own metres, from the file that comes with it. wallRun() finds the wall that each one stands in and leaves an opening for it.
function shopsOf(file, ox, oy) {
  const out = []; if (!file) return out; const { wall, rec, meta } = file;
  for (let k = 0, o = 0; k < rec.length; k += FRONT.FIELDS, o += 4) { const [ax, ay, bx, by] = [0, 1, 2, 3].map((i) => wall[o + i] * meta.step - (i & 1 ? oy : ox)), W = Math.hypot(bx - ax, by - ay), t = [(bx - ax) / W, (by - ay) / W]; out.push({ a: [ax, ay], t, o: [t[1], -t[0]], W, type: rec[k], name: meta.names[rec[k + 1]], line: meta.names[rec[k + 2]], walk: rec[k + 3] / 10, no: Math.abs(rec[k + 4]), side: rec[k + 4] < 0, b: rec[k + 7], own: meta.fronts?.[meta.names[rec[k + 1]]], floor: meta.floors?.[o / 4] }); }
  return out;
}
const REAL = 32, LANE = 16;                                        // in the flags of a wall: no plain shop windows here, see facade() in materials.js
const SCREEN = 5.5;                                     // m, the wall round the machines on a roof is thinner than this all in all, thick corners and rooms in it included
const areaOf = (ring) => Math.abs(ring.reduce((n, v, i) => { const w = ring[(i + 1) % ring.length]; return n + v[0] * w[1] - w[0] * v[1]; }, 0)) / 2;
const LOW = 2.75;                                       // m, a ground floor lower than this has no room for a shop front
const TALL = 90;                                        // m, from here on a roof carries red lamps for aircraft
const FLOOR = 3.4;                                      // m, the wall of a building with a shop in it is at least this high over the sidewalk. The laser scan measures some roofs lower, where a street climbs or the edge of the roof stands above it

function buildBuildings(d, ox, oy, segs, raised, roofs, homes, shops, inRoad, inLane) {
  const P = new Grow(Float32Array, 65536), N = new Grow(Int8Array, 65536), F = new Grow(Uint16Array, 65536), S = new Grow(Uint8Array, 65536), C = new Grow(Uint8Array, 65536), I = new Grow(Uint32Array, 65536);
  const balc = [], flats = [], tops = [], topOf = LESS.topOf;      // flat roofs that may carry machines, and all building parts by height
  // The place on a wall in whole centimetres, in half the room: from its corner, up from the street (or down to BELOW metres under it), and how long and high the wall is. Roofs need none.
  const cm = (m) => Math.max(0, Math.min(65535, Math.round(m * 100))), boxes = { at: [], dim: [], sty: [], tint: [], lid: [], tips: [] }, far = (st, ring, z0, z1) => { const b = blockOf(ring, z0, z1, st.front); if (z1 - st.front > TALL) boxes.tips.push(tipsOf(ring), z1); boxes.at.push(...b.at); boxes.dim.push(...b.dim); boxes.sty.push(st.style, st.flags, st.seed, st.fh); boxes.tint.push(...st.rgb, 0); boxes.lid.push(...st.roof, 255); };
  const V = (x, y, z, nx, ny, nz, u, v, len, top, st, col, a) => { P.three(x, z, -y); N.four(nx * 127, nz * 127, -ny * 127, 0); if (a === 255) F.four(0, 0, 0, 0); else F.four(cm(u), cm(v + BELOW), cm(len), cm(top)); S.four(st.style, st.flags, st.seed, st.fh); C.four(col[0], col[1], col[2], a); return P.n / 3 - 1; };
  const zz = (v) => v / 100 - 20;
  const B = [];                                        // bits 3 to 5 of the flags in the file say where a colour comes from, for the pipeline only
  for (let b = 0; b < d.bstyle.length; b++) {
    const shed = d.bstyle[b], bare = shed === STYLE.shed && !!(d.bflag[b] & 64), s = bare ? STYLE.house : shed, seed = d.bz[b * 4 + 3],      // bare: a roof on posts, pipeline/canopies.py. It is painted plainly, without windows or machines
      g = seed % 5 * 6 + 118, own = d.brgb[b * 6 + 3] + d.brgb[b * 6 + 4] + d.brgb[b * 6 + 5];
    B.push({ style: s, plain: s === STYLE.slab && !!(d.bflag[b] & 64), lit: bare && d.bflag[b] > 127, flags: bare ? 8 : d.bflag[b] & (s === STYLE.house ? 199 : 7), seed: seed & 255, id: seed + b * 7919, fh: Math.round(d.bz[b * 4 + 2] / 100 * 25), front: zz(d.bz[b * 4]), base: zz(d.bz[b * 4 + 1]), rgb: [...d.brgb.subarray(b * 6, b * 6 + 3)], paint: d.btrim?.[b] || 0, age: s === STYLE.house ? d.bflag[b] >> 6 : 0, roof: own ? [...d.brgb.subarray(b * 6 + 3, b * 6 + 6)] : s === STYLE.house ? shingles(seed) : [g, g - 2, g - 6] });
  }
  homes?.dress(B, d); for (const f of shops) if (B[f.b]) { B[f.b].doors = true; if (FRONT.isShop(f.type)) B[f.b].real = true; }       // it has real shop fronts, see wallRun()
  // made-up goods in the windows only in low buildings: at the foot of a tower that lists no shop there one sees a hall or a room
  d.pb.forEach((b, p) => { const st = B[b]; if ((st.style === STYLE.condo || st.style === STYLE.glassoffice || st.style === STYLE.ribbon) && zz(d.pz[p * 2 + 1]) - st.front > 22) st.flags &= ~2; });
  const faces = []; let unit = 0;                      // walls and flat roofs by building part, see apart()
  // a street on a terrace (pipeline/terraces.py) lies up to 3.6 m above the ground beside it, and whoever comes along it finds the doors there. A bridge is higher.
  // Where a terrace ends before a door, the middle of the door says which of the two levels it opens on to
  const walk = (x, y) => { const z = T.level(x, y), deck = T.rideable(x, y) ? T.deck(x, y) : 0; return deck > z && deck < z + 3.6 ? deck : z + KERB; };
  // the sidewalk before each shop, at its lowest and highest
  for (const f of shops) { const G = [.02, .25, .5, .75, .98].map((k) => walk(ox + f.a[0] + f.t[0] * f.W * k + f.o[0] * .6, oy + f.a[1] + f.t[1] * f.W * k + f.o[1] * .6)); const g = G.map((z) => Math.abs(z - G[2]) < .8 ? z : G[2]); f.low = Math.min(...g); f.high = f.floor ?? (FRONT.isShop(f.type) ? Math.max(...g) : Math.max(g[2] + (FRONT.TYPES[f.type] === 'garage' ? 0 : Math.abs(g[3] - g[1]) * .2), Math.max(...g) - .35)); f.tilt = f.floor === undefined && !ROOMS.some((r) => Math.hypot(r.at[0] - ox - f.a[0] - f.t[0] * f.W / 2, r.at[1] - oy - f.a[1] - f.t[1] * f.W / 2) < 1) ? g[4] - g[0] : 0; f.back = f.floor === undefined && Math.max(...[.02, .25, .5, .75, .98].flatMap((k) => [.3, .9].map((d) => T.level(ox + f.a[0] + f.t[0] * f.W * k - f.o[0] * d, oy + f.a[1] + f.t[1] * f.W * k - f.o[1] * d)))) + KERB > f.high - .02; }      // on a loading dock its floor is that high above the sea, see step 19
  // how far along the wall that starts at ax, ay a shop begins, or NaN if it is in another wall
  const along = (f, st, ax, ay, nx, ny, L) => { const x = f.a[0] - ax, y = f.a[1] - ay, u = x * -ny + y * nx; return f.done || B[f.b] !== st || Math.abs(x * nx + y * ny) > .08 || f.t[0] * -ny + f.t[1] * nx < .999 || u < -.08 || u + f.W > L + .08 ? NaN : u; };
  // the height that a part of a building needs for the shops in its walls
  const roomy = (st, r, z1) => { for (const f of shops) for (let i = 0; i < r.length; i++) { const [ax, ay] = r[i], [bx, by] = r[(i + 1) % r.length], L = Math.hypot(bx - ax, by - ay); if (L > .05 && along(f, st, ax, ay, (by - ay) / L, (ax - bx) / L, L) > -1) z1 = Math.max(z1, f.high + FLOOR); } return z1; };
  // shop fronts in the wall that starts at ax, ay: from the lowest sidewalk before them up to the first floor
  // where the street climbs, the fronts of one building climb with it, shop by shop. roof(u): how high the wall is there
  const openings = (st, ax, ay, nx, ny, L, z0, roof) => {
    const out = [];
    for (const f of shops) {
      const u = along(f, st, ax, ay, nx, ny, L); if (Number.isNaN(u)) continue;
      f.z = f.high + .02; f.top = Math.min(Math.max(f.floor ? 0 : st.front + Math.max(4.2, st.fh / 25), f.z + 3.5), f.z + 5.6, Math.min(roof(u), roof(u + f.W)) - .35); f.H = f.top - f.z; if (f.H < LOW || f.top <= z0) continue;
      f.done = true; f.unit = unit; f.rgb = st.rgb; f.u = Math.max(0, u); f.W = Math.min(f.W, L - f.u); f.a = [ax - ny * f.u, ay + nx * f.u]; out.push(f);
    }
    return out.sort((a, b) => a.u - b.u);
  };
  const street = (x, y, nx, ny) => { for (let r = 1; r < 17; r++) if (inRoad(x + ox + nx * r, y + oy + ny * r)) return true; return false; };       // a road within 16 m of the wall
  const backs = (x, y, nx, ny) => { const u = x + nx * 16, v = y + ny * 16; if (u < 0 || v < 0 || u > 400 || v > 400 || street(x, y, nx, ny)) return 0; for (let r = 1; r < 9; r++) if (inLane(x + ox + nx * r, y + oy + ny * r)) return 2; return 1; };      // no street before the wall: 1, a lane: 2. Beyond the edge of the tile nobody knows
  // the wall of a garage that its door is in: the outermost one that looks the way that pipeline/houses.py found, -> how far out it lies
  const gate = (r, k) => { const a = (k - 97) * Math.PI / 15, c = Math.cos(a), s = Math.sin(a); let out = null; r.forEach((p, i) => { const q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / L, ny = (p[0] - q[0]) / L, at = nx * p[0] + ny * p[1]; if (L > 1.1 && nx * c + ny * s > .97 && !(out?.at > at - .1)) out = { nx, ny, at }; }); return out; };
  const wallRun = (r, z0, z1, own, solid) => {        // r: ring, counter-clockwise outside. A corner: x, y, height of the wall there and, under a pitched roof, how far along its wall it lies, how long that is and the bends in its edge
    const door = own.paint > 96 && own.style === STYLE.house ? gate(r, own.paint) : null;
    for (let i = 0; i < r.length; i++) {
      const [ax, ay, at = z1, along = 0, whole = 0, bends = []] = r[i], [bx, by, bt = z1] = r[(i + 1) % r.length], L = Math.hypot(bx - ax, by - ay); if (L < .05) continue;
      const nx = (by - ay) / L, ny = -(bx - ax) / L, s0 = nx * ay - ny * ax, line = [[0, at], ...bends, [L, bt]];
      const h = (u) => { let j = 1; while (j < line.length - 1 && u > line[j][0]) j++; const [a, za] = line[j - 1], [b, zb] = line[j]; return za + (zb - za) * (u - a) / (b - a || 1); };
      // plain shop windows: not between real fronts and not on a side that looks at no street, such as a lane or a yard. The other sides of the building keep them
      const cut = solid ? openings(own, ax, ay, nx, ny, L, z0, h) : null, back = solid && backs((ax + bx) / 2, (ay + by) / 2, nx, ny), st = back || own.real && cut && (cut.length || L < 3) ? { ...own, flags: own.flags | REAL | (back > 1 ? LANE : 0) } : own, wall = wholeWall(r, i, z1), por = st.box ? BOX : porches(st, wall.ring, wall.i, wall.L, z1 - Math.max(z0, st.front)), dye = st.style !== STYLE.house ? por : st.paint < 96 ? st.paint : door && nx * door.nx + ny * door.ny > .999 && Math.abs(nx * ax + ny * ay - door.at) < .1 ? 97 : 96;
      const high = st.style === STYLE.house && (at !== bt || bends.length) ? Math.min(at, bt) + .35 : z1, piece = (u, w, lo) => { // the wall from u to w along it, from lo up to its edge
        const bend = bends.find((q) => u < q[0] - .01 && w > q[0] + .01); if (bend) { piece(u, bend[0], lo); piece(bend[0], w, lo); return; }
        const hu = h(u), hw = h(w), p = [[u, lo], [w, lo], [w, hw], [u, hu]].map(([s, z]) => [ax + (bx - ax) * s / L, ay + (by - ay) * s / L, z, s]), k = P.n / 3; for (const [x, y, z, s] of p) V(x, y, z, nx, ny, 0, along + s, z - st.front, st.blind ? 1.5 : whole || L, high - st.front, st, st.rgb, dye);
        I.push(k, k + 1, k + 2, k, k + 2, k + 3); faces.push({ unit, own: st.id, k, n: 4, flat: [p[0], p[1]], nx, ny, at: nx * ax + ny * ay, u0: s0 + u, u1: s0 + w, z0: lo, z1: Math.max(hu, hw) });
      };
      // A flat front closes the opening until the shop takes its place. The spare fourth
      // byte of the normal marks the corners that move to the end of the draw range in tuck().
      const behind = (f) => {
        const a = f.u, b = a + f.W, like = { ...st, flags: own.flags | 1 }, foot = Math.max(z0, f.low - .5);
        // Keep the wall below the lowest edge of the front. The ground can fall away at a corner.
        f.start = P.n / 3;
        if (foot > z0) {
          const k = P.n / 3;
          for (const [s, z] of [[a, z0], [b, z0], [b, foot], [a, foot]]) V(ax + (bx - ax) * s / L, ay + (by - ay) * s / L, z, nx, ny, 0, s, z - st.front, L, z1 - st.front, like, st.rgb, dye);
          I.push(k, k + 1, k + 2, k, k + 2, k + 3);
        }
        const k = P.n / 3; f.stop = k + 4;
        for (const [s, z] of [[a, foot], [b, foot], [b, f.top], [a, f.top]]) {
          V(ax + (bx - ax) * s / L, ay + (by - ay) * s / L, z, nx, ny, 0, s, z - st.front, L, z1 - st.front, like, st.rgb, dye);
          N.a[N.n - 1] = 1;
        }
        I.push(k, k + 1, k + 2, k, k + 2, k + 3);
        // The wall and the shop round corners on different grids. Keep the original wall
        // behind the real front to close their joins, clear of its doors and walkable room.
        const hall = ROOMS.find(({ at }) => Math.hypot(at[0] - ox - f.a[0] - f.t[0] * f.W / 2, at[1] - oy - f.a[1] - f.t[1] * f.W / 2) < 1), q = hall ? hall.deep + .3 : 1, e = f.u + f.W, line = [[f.u, q], [e, q]];
        if (!hall && f.W > 2.5) { if (f.u < .1) line.splice(0, 1, [f.u, 0], [f.u + 1, q]); if (e > L - .1) line.splice(-1, 1, [e - 1, q], [e, 0]); }
        for (let j = 0; j + 1 < line.length; j++) { const k = P.n / 3; for (const [[s, d], z] of [[line[j], z0], [line[j + 1], z0], [line[j + 1], f.top], [line[j], f.top]]) V(ax - ny * s - nx * d, ay + nx * s - ny * d, z, nx, ny, 0, s, z - st.front, L, z1 - st.front, like, st.rgb, dye); for (let i = k; i < k + 4; i++) N.a[i * 4 + 3] = 2; I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
      };
      if (!cut?.length) piece(0, L, z0); else { let u = 0; for (const f of cut) { if (f.u - u > .01) piece(u, f.u, z0); u = f.u + f.W; piece(f.u, u, f.top); behind(f); } if (L - u > .01) piece(u, L, z0); }
      // what stands on something else is solid too, from its foot up: nobody on the street gets there, but whoever flies does
      const top = Math.max(at, bt, ...bends.map((q) => q[1])); if (solid) segs.push(ax + ox, ay + oy, bx + ox, by + oy, top); else if (raised && top - z0 > .5) raised.push(ax + ox, ay + oy, bx + ox, by + oy, top, z0);
      if (solid) canopies(st, r[i], [bx, by], L, z0, (t, z, w) => balc.push(ax + (bx - ax) / L * t + ox, ay + (by - ay) / L * t + oy, z, Math.atan2(ny, nx), w, 2, 78, 80, 80));
      if (por) runs(por, st, wall.L, z0, z1, (m, z, w) => { const t = m - wall.from; if (t < 0 || t >= L || !backed(wall, m, z, w) || cut?.some((f) => z < f.top + .1 && t + w / 2 > f.u && t - w / 2 < f.u + f.W)) return; balc.push(ax + (bx - ax) / L * t + ox, ay + (by - ay) / L * t + oy, z, Math.atan2(ny, nx), w, ...rail(st)); });
    }
  };
  // The edge of a flat roof on a house or a garage: a board that stands out over the walls, or since the nineties a thin dark cap
  const brim = (st, ring, z, rgb) => {
    const cap = st.age === 3 && st.paint < 96, out = (cap ? .07 : st.paint > 95 ? .17 : st.age === 2 ? .38 : .24) + st.seed % 5 * .007, up = .03 + st.seed % 7 * .009, lo = z - (cap ? .1 : .19), hi = z + up, n = ring.length, dye = cap ? [70, 71, 72] : rgb;
    const side = ring.map((a, i) => { const b = ring[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / L, (a[0] - b[0]) / L]; });
    const far_ = ring.map((a, i) => { const p = side[(i + n - 1) % n], q = side[i], k = out / Math.max(.35, 1 + p[0] * q[0] + p[1] * q[1]); return [a[0] + (p[0] + q[0]) * k, a[1] + (p[1] + q[1]) * k]; });
    ring.forEach((a, i) => { const j = (i + 1) % n, b = ring[j], A = far_[i], B_ = far_[j], quad = (c, m) => { const k = P.n / 3; for (const v of c) V(...v, ...m, 0, 0, 0, 0, st, dye, 0); I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
      quad([[...A, lo], [...B_, lo], [...B_, hi], [...A, hi]], [...side[i], 0]); quad([[...b, lo], [...B_, lo], [...A, lo], [...a, lo]], [0, 0, -1]); quad([[...A, hi], [...B_, hi], [...b, hi], [...a, hi]], [0, 0, 1]); });
  };
  const roof = (top, rings, tri = []) => { roofs.push(top, rings.length); for (const r of rings) { roofs.push(r.length); for (const v of r) roofs.push(v[0] + ox, v[1] + oy); } roofs.push(tri.length / 9); for (const v of tri) roofs.push(v); };
  const under = (st, rings, z0) => {                  // of a skywalk, an overhang or a roof on posts
    if (z0 <= st.front + 2) return; const flat = rings.flat(), holes = [], u = P.n / 3; for (let r = 1, n = rings[0].length; r < rings.length; n += rings[r].length, r++) holes.push(n); const tri = earcut(flat.flat(), holes);
    for (const v of flat) V(v[0], v[1], z0, 0, 0, -1, v[0], v[1], 0, 0, st, st.rgb, 255); for (let i = 0; i < tri.length; i += 3) { const A_ = flat[tri[i]], B_ = flat[tri[i + 1]], C_ = flat[tri[i + 2]], cr = (B_[0] - A_[0]) * (C_[1] - A_[1]) - (B_[1] - A_[1]) * (C_[0] - A_[0]); I.push(u + tri[i], u + tri[cr > 0 ? i + 2 : i + 1], u + tri[cr > 0 ? i + 1 : i + 2]); }
    if (st.lit) { const r = rings[0], i = r.reduce((b, p, k) => { const l = (q) => Math.hypot(r[q][0] - r[(q + 1) % r.length][0], r[q][1] - r[(q + 1) % r.length][1]); return l(k) > l(b) ? k : b; }, 0), [ax, ay] = r[i], [bx, by] = r[(i + 1) % r.length], L = Math.hypot(bx - ax, by - ay), t = [(bx - ax) / L, (by - ay) / L], lamp = { ...st, flags: 24, seed: 7 };      // rows of lamps below the roof of a gas station
      for (let u = 2; u < L - 1; u += 3.6) for (let v = 1.6; v < 40; v += 3.2) { const x = ax + t[0] * u - t[1] * v, y = ay + t[1] * u + t[0] * v; if (!inside(r, x, y)) continue; const k = P.n / 3; for (const [p, q] of [[-.5, -.2], [-.5, .2], [.5, .2], [.5, -.2]]) V(x + t[0] * p - t[1] * q, y + t[1] * p + t[0] * q, z0 - .015, 0, 0, -1, 0, 0, 0, 0, lamp, [250, 246, 235], 0); I.push(k, k + 1, k + 2, k, k + 2, k + 3); } }
  };
  let q = 0, o = 0; const gab = new Map(); for (let i = 0; i < d.gable.length; i += 3) gab.set(d.gable[i], [d.gable[i + 1], d.gable[i + 2]]);
  let roofed = 0;
  if (d.hall) for (let i = 0; i < d.hall.length; i += 4 + d.hall[i + 3] * 2) gab.set(d.hall[i], [d.hall[i + 1], d.hall[i + 2], Array.from({ length: d.hall[i + 3] }, (_, k) => [d.hall[i + 4 + k * 2], d.hall[i + 5 + k * 2]])]);       // large halls, pipeline/halls.py
  const pitchy = new Set([...gab.keys()].map((p) => d.pb[p]));      // no machines on their lower parts: they would stick out of the roof above
  for (let p = 0; p < d.pb.length; p++) {
    unit = p; let st = B[d.pb[p]]; const z0 = zz(d.pz[p * 2]), rings = []; let z1 = zz(d.pz[p * 2 + 1]);
    for (let r = 0; r < d.pr[p]; r++) { const R = []; for (let i = 0; i < d.rn[q]; i++, o += 2) R.push([d.xy[o] / 50, d.xy[o + 1] / 50]); q++; rings.push(R); }
    if (st.doors && z0 < st.front + 1.5) z1 = roomy(st, rings[0], z1);
    far(st, rings[0], z0, z1 + (gab.get(p)?.[1] || 0) * .6);
    if (rings[0].length > 2) tops.push(topOf(rings, z0, z1 + (gab.get(p)?.[1] || 0), p));
    const g = gab.get(p); if (g?.[2] && st.style === STYLE.shed && g[1] > 9) st = { ...st, blind: true };       // a storage shed has no windows
    const solid = z0 < st.front + 1.5, side = (k) => Math.max(...rings[0].map((v) => v[k])) - Math.min(...rings[0].map((v) => v[k]));
    if (st.style === STYLE.slab && z0 > st.front + 12 && z1 - z0 < 11 && side(0) < 14 && side(1) < 14) st = { ...st, box: true };
    // The room of the elevator has no windows. It covers a small part of the roof it stands on, a storey that is set back covers more.
    const net = areaOf(rings[0]) - rings.slice(1).reduce((n, r) => n + areaOf(r), 0), size = areaOf(rings[0]), room = d.pb[p - 1] === d.pb[p] && !pitchy.has(d.pb[p]) && z0 > st.front + 8 && z1 - z0 < 7 && size < .3 * roofed;
    // A wall round the machines, open to the sky, has none either: pipeline/screens.py. A storey round a court is thicker.
    const long = (r) => r.reduce((n, v, i) => { const w = r[(i + 1) % r.length]; return n + Math.hypot(w[0] - v[0], w[1] - v[1]); }, 0), screen = rings.length > 1 && z0 > st.front + 8 && z1 - z0 < 7 && 2 * net / rings.reduce((n, r) => n + long(r), 0) < SCREEN;
    if (!room && !screen) roofed = size; else if (![STYLE.slab, STYLE.house, STYLE.shed].includes(st.style)) st = { ...st, style: STYLE.shed, flags: 0, front: z0 };
    if (g && rings.length === 1) {
      const roof_ = pitched(rings[0], g[0], g[1], z1, side(0) > 6 && side(1) > 6 ? EAVES : 0, g[2]), slopes = [], paint = { ...st, style: STYLE.house, flags: 8 }, board = st.paint < 96 && paintOf(st.paint & 7) || TRIM, quad = (c, n) => { const k = P.n / 3; for (const [x, y, z] of c) V(x, y, z, ...n, 0, 0, 0, 0, paint, board, 0); I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
      // a shop needs its whole wall, so under real fronts the wall is not split at the ridge: its corner keeps the bends, [how far along, how high]
      const uncut = []; if (st.doors) for (const v of roof_.ring) if (v[3]) uncut.at(-1)[5].push([v[3], v[2]]); else uncut.push([...v, []]);
      wallRun(st.doors ? uncut : roof_.ring, z0, z1 + g[1], st, solid);
      for (const { at, tri, n } of roof_.faces) {
        const b = P.n / 3; for (const v of at) V(v[0], v[1], v[2] + .12, ...n, v[0], v[1], 0, 0, st, st.roof, 255);
        for (let i = 0; i < tri.length; i += 3) { const [A_, B_, C_] = [at[tri[i]], at[tri[i + 1]], at[tri[i + 2]]], cr = (B_[0] - A_[0]) * (C_[1] - A_[1]) - (B_[1] - A_[1]) * (C_[0] - A_[0]); I.push(b + tri[i], b + tri[cr > 0 ? i + 1 : i + 2], b + tri[cr > 0 ? i + 2 : i + 1]); for (const v of [A_, B_, C_]) slopes.push(v[0] + ox, v[1] + oy, v[2] + .12); }
      }
      // The eaves: a pale board, and the underside back to the wall. A roof without them gets the board on top of its walls: from the street even a gap of 12 cm shows the sky
      if (!roof_.edge.length) roof_.ring.forEach((a, i) => { const b = roof_.ring[(i + 1) % roof_.ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > .05) quad([a, b, [b[0], b[1], b[2] + .12], [a[0], a[1], a[2] + .12]], [(b[1] - a[1]) / l, (a[0] - b[0]) / l, 0]); });
      for (const [a, b, c, e] of roof_.edge) {
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]), at = ([x, y, z], dz) => [x, y, z + dz]; quad([at(a, -.1), at(b, -.1), at(b, .12), at(a, .12)], [(b[1] - a[1]) / l, (a[0] - b[0]) / l, 0]); quad([at(e, -.1), at(c, -.1), at(b, -.1), at(a, -.1)], [0, 0, -1]);
      }
      under(st, rings, z0); roof(z1 + g[1], [roof_.ring], slopes); continue;
    }
    rings.forEach((r) => wallRun(r, z0, z1, st, solid));
    if (st.style === STYLE.house && !st.lit && st.flags !== 8) brim({ ...st, flags: 8 }, rings[0], z1, st.paint < 96 && paintOf(st.paint & 7) || TRIM);
    trimmed(st, rings[0], z0, z1, street, (look, n, p) => { const k = P.n / 3; p.forEach(([x, y, z], i) => V(x, y, z, ...n, i === 1 || i === 2 ? 1 : 0, z - st.front, 1, 600, look, look.rgb, 0)); I.push(k, k + 1, k + 2, k, k + 2, k + 3); }, shops.filter((f) => f.done && f.unit === p));
    const flat = rings.flat(), holes = []; for (let r = 1, n = rings[0].length; r < rings.length; n += rings[r].length, r++) holes.push(n);
    const tri = earcut(flat.flat(), holes), b = P.n / 3, rz = z1 - (z1 - st.front > 7 ? .55 : .05);
    roof(rz, rings); faces.push({ unit, own: st.id, k: b, n: flat.length, rings, flat, tri, z: rz }); for (const v of flat) V(v[0], v[1], rz, 0, 0, 1, v[0], v[1], 0, 0, st, st.roof, 255);
    for (let i = 0; i < tri.length; i += 3) { const A_ = flat[tri[i]], B_ = flat[tri[i + 1]], C_ = flat[tri[i + 2]], cr = (B_[0] - A_[0]) * (C_[1] - A_[1]) - (B_[1] - A_[1]) * (C_[0] - A_[0]); I.push(b + tri[i], b + tri[cr > 0 ? i + 1 : i + 2], b + tri[cr > 0 ? i + 2 : i + 1]); }
    under(st, rings, z0);
    // a few machines on large flat roofs, once it is known what else stands there
    if (st.style !== STYLE.house && !pitchy.has(d.pb[p]) && tri.length) flats.push({ p, st, rings, z: rz, low: z0 });
  }
  const box = (r, z, h, st) => { const u = { ...st, style: STYLE.shed, flags: 0, front: z, rgb: [150, 152, 152], roof: LESS.MACHINE }; unit++; wallRun(r, z, z + h, u, false); const b = P.n / 3; faces.push({ unit, own: st.id, k: b, n: 4, rings: [r], flat: r, tri: [0, 1, 2, 0, 2, 3], z: z + h }); for (const v of r) V(v[0], v[1], z + h, 0, 0, 1, v[0], v[1], 0, 0, u, u.roof, 255); I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  for (let m = 0, r = 0; m < d.mb.length; r += d.mb[m + 3] * 3, m += 5) { const R = []; for (let i = 0; i < d.mb[m + 3]; i++) R.push([...d.mr.subarray(r + i * 3, r + i * 3 + 3)]); tops.push(topOf([R], zz(d.mb[m + 4]), Math.max(...R.map((v) => v[2])), -1)); }
  unit = d.pb.length + d.mb.length; for (const { p, st, rings, z, low } of flats) {
    for (const [ring, foot, high] of LESS.standing(tops, p, rings, z, low, (n) => hash(st.id + p, n))) box(ring, foot, high, st);
  }

  // buildings whose roof follows the LiDAR surface
  let mv = 0, mi = 0, mr = 0;
  for (let m = 0; m < d.mb.length; m += 5) {
    const [bi, nv, ni, nr, low] = d.mb.subarray(m, m + 5), st = B[bi], b = P.n / 3, acc = new Float32Array(nv * 3), v = d.mv.subarray(mv, mv + nv * 3), t = d.mi.subarray(mi, mi + ni);
    for (let i = 0; i < ni; i += 3) { const [a, e, c] = [t[i] * 3, t[i + 1] * 3, t[i + 2] * 3], ux = v[e] - v[a], uy = v[e + 1] - v[a + 1], uz = v[e + 2] - v[a + 2], wx = v[c] - v[a], wy = v[c + 1] - v[a + 1], wz = v[c + 2] - v[a + 2], x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx; for (const k of [a, e, c]) { acc[k] += x; acc[k + 1] += y; acc[k + 2] += z; } }
    for (let i = 0; i < nv; i++) { const l = 1 / (Math.hypot(acc[i * 3], acc[i * 3 + 1], acc[i * 3 + 2]) || 1); V(v[i * 3], v[i * 3 + 1], v[i * 3 + 2], acc[i * 3] * l, acc[i * 3 + 1] * l, acc[i * 3 + 2] * l, v[i * 3], v[i * 3 + 1], 0, 0, st, st.roof, 255); }
    for (const i of t) I.push(b + i);
    const ring = []; for (let i = 0; i < nr; i++) ring.push([d.mr[mr + i * 3], d.mr[mr + i * 3 + 1], d.mr[mr + i * 3 + 2]]);
    far(st, ring, zz(low), ring.reduce((s, r) => s + r[2], 0) / nr);
    unit = d.pb.length + m; wallRun(ring, zz(low), Math.max(...ring.map((r) => r[2])), st, true);
    const cover = []; for (const i of t) cover.push(v[i * 3] + ox, v[i * 3 + 1] + oy, v[i * 3 + 2]); roof(Math.max(...ring.map((r) => r[2])), [ring], cover);
    mv += nv * 3; mi += ni; mr += nr * 3;
  }
  const moved = apart(faces, P.a); for (const f of shops) if (f.done) { const m = moved(f.unit); if (m) for (let k = f.start * 3; k < f.stop * 3; k += 3) { P.a[k] -= f.o[0] * m; P.a[k + 2] += f.o[1] * m; } f.a = [f.a[0] - f.o[0] * m, f.a[1] - f.o[1] * m]; }
  return { geo: { pos: P.done(), nor: N.done(), fac: F.done(), sty: S.done(), col: C.done(), idx: I.done() }, balc: new Float32Array(unblocked(balc, faces, ox, oy)), blocks: { at: new Float32Array(boxes.at), dim: new Float32Array(boxes.dim), sty: new Uint8Array(boxes.sty), tint: new Uint8Array(boxes.tint), lid: new Uint8Array(boxes.lid), tips: boxes.tips } };
}

function buildBody(d, homes, signs, ox, oy, g, id, shells) {
  const on = (bits) => (x, y) => { if (x < ox || y < oy || x >= ox + 400 || y >= oy + 400) return 0; const k = Math.min(799, (y - oy) * 2 | 0) * 800 + Math.min(799, (x - ox) * 2 | 0); return bits[k >> 3] >> (k & 7) & 1; }, inRoad = on(g.road);
  const segs = [], raised = [], roofs = [], shops = shopsOf(signs, ox, oy), b = buildBuildings(d, ox, oy, segs, raised, roofs, homes, shops, inRoad, on(g.alley)), fronts = shops.filter((f) => f.done); if (fronts.length) FRONTS.set(id, { fronts, ox, oy });
  const lift = (x, y) => T.level(x, y) + (inRoad(x, y) ? 0 : KERB);      // a sidewalk is one kerb higher than the roadway
  // Logs and rocks lie on the sand, which below the seawall has its own heights. They stop whoever does not jump: half length, top.
  // a boulder on a slope stands so deep that no side of it hangs in the air
  const between = (x, y, k) => { const u = x - ox, v = y - oy, a = Math.min(399, Math.max(0, u | 0)), b = Math.min(399, Math.max(0, v | 0)), f = u - a, h = v - b, [p, q, r, t] = [0, 1, 401, 402].map((c) => { const z = g.fore?.[b * 401 + a + c]; return z && !(z & 2048) ? (z & 1023) / 100 - 1 : NaN; }), z = (p * (1 - f) + q * f) * (1 - h) + (r * (1 - f) + t * f) * h; return z === z ? z : shore(x, y, k); };      // as solid.js reads the same heights
  const stands = (x, y, k) => Math.min(shore(x, y, k) - .04, Math.min(...[.8, 1].flatMap((r) => [between(x - r, y, k), between(x + r, y, k), between(x, y - r, k), between(x, y + r, k)])) + .08);
  const shore = (x, y, kind) => { const k = Math.min(400, Math.round(y - oy)) * 401 + Math.min(400, Math.round(x - ox)), h = g.fore?.[k]; return h && !(h & 2048) ? (h & 1023) / 100 - 1 : kind > 33 && T.ground(x, y) < SEA ? Math.min(T.ground(x, y), SEA - .35) : lift(x, y); };
  const HARD = { 31: [1.6, .65], 32: [2.4, .6], 33: [3.3, .57], 35: [.4, .95], 36: [.9, 1.6], 41: [1.1, .55] };
  // points: trees x,y,z,height,radius,kind · objects x,y,z,angle,kind · cars x,y,z,angle,seed
  // an object's kind also says what carries it: + 64 a bridge deck, + 128 a dock (pipeline/footing.py)
  const high = new Uint8Array(d.ok.length), trees = new Float32Array(d.th.length * 6), objs = new Float32Array(d.ok.length * 5), cars = new Float32Array(d.cs.length * 5);
  // On a slope a trunk goes into the ground on the uphill side and must not hang in the air on the other: it stands on the lowest ground around it
  const root = (x, y, h) => { const e = Math.min(1.1, .25 + h * .022), z = T.level(x, y), low = Math.min(T.level(x + e, y), T.level(x - e, y), T.level(x, y + e), T.level(x, y - e)); return z - low > .06 ? Math.max(low, z - 1.6) : z; };
  for (let i = 0; i < d.th.length; i++) { const x = d.txy[i * 2] / 50 + ox, y = d.txy[i * 2 + 1] / 50 + oy; trees.set([x, y, d.tk[i] & 32 ? T.deck(x, y) ?? T.level(x, y) : root(x, y, d.th[i] / 10), d.th[i] / 10, d.tr[i] / 20, d.tk[i] + (d.ts?.[i] || 0) * 256], i * 6); }
  const tops = new Map((d.meta.tops || []).map(([x, y, z]) => [x * 65536 + y, z]));      // railings on the edge of a walkway, see pipeline/overhead.py
  for (let i = 0; i < d.ok.length; i++) { const x = d.oxy[i * 2] / 50 + ox, y = d.oxy[i * 2 + 1] / 50 + oy, k = d.ok[i] & 63, on = high[i] = d.ok[i] & 192, a = d.oa[i] / 65535 * Math.PI * 2, z = k > 33 && k < 38 ? stands(x, y, k) : k > 30 && k < 38 ? shore(x, y, k) - .04 : on & 64 ? (T.deck(x, y) ?? lift(x, y)) + .02 : on ? SEA + .6 : tops.get(d.oxy[i * 2] * 65536 + d.oxy[i * 2 + 1]) ?? lift(x, y); objs.set([x, y, z, a, k], i * 5); if (HARD[k]) { const [l, top] = HARD[k], c = Math.sin(a) * l, s = -Math.cos(a) * l; g.railSeg.push(x - c, y - s, x + c, y + s, z + top, z - 1); } }
  for (let i = 0; i < d.cs.length; i++) { const x = d.cxy[i * 2] / 50 + ox, y = d.cxy[i * 2 + 1] / 50 + oy; cars.set([x, y, T.level(x, y), d.ca[i] / 65535 * Math.PI * 2, d.cs[i]], i * 5); }
  return { light: LESS.flatter(g.light || LESS.coarse({ ...g.ground, idx: g.ground.mid })), build: b.geo, shine: shine(b.geo), blocks: b.blocks, shells: shells && fronts.some((f) => FRONT.isShop(f.type)) ? FRONT.buildShells(fronts) : null, shops: fronts.map((f) => ({ x: f.a[0] + ox + f.t[0] * f.W / 2, y: f.a[1] + oy + f.t[1] * f.W / 2, t: f.t, o: f.o, W: f.W, z: f.z, type: f.type, back: f.back })), balc: b.balc, trees, objs, high, cars, signs: d.meta.signs.map((s) => ({ x: s[0] + ox, y: s[1] + oy, a: s[2], food: s[3], z: T.level(s[0] + ox, s[1] + oy) })), walls: new Float32Array(segs), roofs: new Float32Array(roofs), rails: new Float32Array(g.railSeg), raised: new Float32Array(raised), pier: g.pier, docks: g.pier && SEAMS.dockEdges(d, ox, oy, g.pier) };
}

// the ground of one tile, with the rock that stands in it. tools/distant.mjs asks for it too, while the game is built
export function lay(d, near) { const { x, y } = d.meta; T.crags = new Crags(); T.crags.add(x, y, d.crag); return d.ft ? LESS.unpack(d, T, x, y) : buildGround(d, x, y, near); }

let told = 0, dated = 0; globalThis.loading = { beat() { const now = performance.now(); if (now - told > 1000) { told = now; postMessage({ alive: 1 }); } }, open(n) { postMessage({ alive: 1, open: n }); } };      // tells the page that it is still at work, see public/guard.js
globalThis.onmessage = async ({ data }) => {
  if (data.init) { marked(data.init.mark); T = new Land(data.init.terrain, data.init.extent); SEA = data.init.sea; OWN = data.init.own || []; SHOPS = data.init.shops; ROOMS = data.init.rooms || []; TUCK = !!data.init.tuck; AFAR = data.init.distant; TURN = !!data.init.first; return fetchParts().catch(() => {}); }
  if (data.fronts) { const { fronts, ox, oy } = FRONTS.get(data.fronts) || {}; if (!fronts) return; if (data.what === 'list') { postMessage({ fronts }); return; } const mesh = data.what === 'shell' ? FRONT.buildShells(fronts) : FRONT.buildDetails(fronts.map((f) => ({ ...f, ground: (x, y) => f.floor ? f.floor - .02 * ((x - f.a[0]) * f.o[0] + (y - f.a[1]) * f.o[1]) : T.level(ox + x, oy + y) + KERB }))); postMessage({ detail: data.fronts, what: data.what, mesh }, [mesh.pos.buffer, mesh.nor.buffer, mesh.loc.buffer, mesh.kind.buffer, mesh.tint.buffer, mesh.idx.buffer]); return; }
  // `near` asks for what only counts close by: exact ground, paint, kerbs. `body` asks for all the rest.
  const { id, url, near = true, body = true, shells = true, full = true, walls = false } = data;
  try {
    await fetchParts().catch((e) => { throw Object.assign(e, { lame: true }); }); const some = body || walls, [d, homes, signs] = await Promise.all([near ? load(url) : LESS.distant(load, url, AFAR), some && homesOf(url), some && SHOPS?.meta.tiles.includes(id) && load(new URL(`../shops/${id}.${EXT}`, url).href)]), { x: ox, y: oy } = d.meta;
    const g = lay(d, near), out = { crag: d.crag?.length ? d.crag.slice() : null, id, full: full || walls, x: ox, y: oy, bytes: d.bytes }; if (near) Object.assign(out, { ground: g.ground = LESS.once(g.ground), under: g.under, paint: g.paint, bars: g.bars, road: g.road, rough: g.rough, soft: g.soft, wood: g.wood, foot: g.foot, rise: g.rise, rim: g.rim, fore: g.fore, ramp: d.ramp?.slice() });
    if (body) Object.assign(out, buildBody(d, homes, signs, ox, oy, g, id, shells)); if (!full) delete out.build;
    if (walls) out.build = buildBody(d, homes, signs, ox, oy, g, id, false).build;      // back within sight: only the buildings, all else is still there
    if (TUCK) { const { FAR, dabs, pieces, tuck } = LESS; if (out.build) { out.dabs = dabs(out.build, STYLE); out.build = pieces(out.build).map((p) => tuck(p)); } if (out.ground) out.ground = tuck(out.ground); if (out.light) out.light = tuck(out.light, FAR); }
    if (TURN) for (const g of [out.ground, out.light]) if (g) { turned(g.idx); if (g.mid) turned(g.mid); }      // the first corner says which ground it is, see core/corner.js. Walls and shops say the same at all three
    const move = new Set(); const walk = (o) => { for (const v of Object.values(o)) if (ArrayBuffer.isView(v)) move.add(v.buffer); else if (v && typeof v === 'object' && !Array.isArray(v)) walk(v); }; walk(out); if (TUCK) out.build?.forEach(walk);
    postMessage(out, [...move]);
  } catch (e) { postMessage({ id, error: String(e && e.stack || e), lame: !!e?.lame }); }      // lame: a part of the program did not come. Safari never asks for it again in the same thread, so this thread can build nothing any more
  if (news.missed || news.date > dated) { dated = Math.max(dated, news.date); postMessage({ news: { ...news } }); news.missed = 0; }
};
