// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Fronts of hand-made buildings: walls with real openings, collected by surface and handed to a Site as a few large shapes.
// A wall is a frame (u, z, d): metres along it, height above sea level, and metres out of it (negative is inwards).
import * as THREE from 'three';
import { visited } from './later.js';

const lerp = (a, b, t) => a + (b - a) * t;
export const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const area = (p) => p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + (q[0] * r[1] - r[0] * q[1]) / 2; }, 0);
export const ccw = (p) => area(p) < 0 ? [...p].reverse() : p;
// an outline moved inwards by d on every side
export function inset(poly, d) {
  const p = ccw(poly), n = p.length, dir = (i) => { const a = p[i], b = p[(i + 1) % n], l = len(a, b) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  return p.map((q, i) => { const a = dir((i + n - 1) % n), b = dir(i), k = Math.max(.3, 1 + a[0] * b[0] + a[1] * b[1]); return [q[0] + (a[0] + b[0]) / k * d, q[1] + (a[1] + b[1]) / k * d]; });
}
// The frame of a straight wall from a to b. The outside is on the right of that direction, as on a counter-clockwise outline.
export function frame(a, b) { const l = len(a, b), x = (b[0] - a[0]) / l, y = (b[1] - a[1]) / l, f = (u, z, d = 0) => [a[0] + x * u + y * d, a[1] + y * u - x * d, z]; f.l = l; f.a = Math.atan2(y, x); return f; }
export const walls = (poly) => ccw(poly).map((a, i, p) => frame(a, p[(i + 1) % p.length]));
export const rnd = (...k) => { let h = 7; for (const v of k) h = Math.imul(h ^ (v * 7919 | 0), 1540483477) ^ h >>> 13; h = Math.imul(h ^ h >>> 15, 1540483477); return (h >>> 0) / 4294967296; };   // the same numbers on every visit

export class Front {
  // part: 'main' leaves out what is wrapped in fine(), 'fine' keeps only that, for parts that are put together near the camera alone (see visited in later.js)
  constructor(site, part = null) { this.s = site; this.sets = new Map(); this.clear = new Set(); this.part = part; this.mute = part === 'fine'; }
  fine(make) { if (this.part === 'main') return this; const was = this.mute; this.mute = false; make(this); this.mute = was; return this; }
  // surfaces named here are drawn as clear glass instead of a solid shape
  glass(...styles) { for (const g of styles) this.clear.add(g); return this; }
  // four corners, counter-clockwise from outside
  quad(a, b, c, d, st) { if (this.mute) return this; let l = this.sets.get(st); if (!l) this.sets.set(st, l = []); l.push(a[0], a[2], -a[1], b[0], b[2], -b[1], c[0], c[2], -c[1], a[0], a[2], -a[1], c[0], c[2], -c[1], d[0], d[2], -d[1]); return this; }
  tri(a, b, c, st) { if (this.mute) return this; let l = this.sets.get(st); if (!l) this.sets.set(st, l = []); l.push(a[0], a[2], -a[1], b[0], b[2], -b[1], c[0], c[2], -c[1]); return this; }
  // a flat rectangle on a wall
  rect(f, u0, z0, u1, z1, d, st) { return u1 - u0 < .005 || z1 - z0 < .005 ? this : this.quad(f(u0, z0, d), f(u1, z0, d), f(u1, z1, d), f(u0, z1, d), st); }
  // a block standing out of a wall between depths d0 and d1; `ends` closes left and right
  block(f, u0, z0, u1, z1, d0, d1, st, { ends = true, top = true, under = true, back = d0 > .3 } = {}) {      // back: it stands clear of the wall and is seen from behind too
    this.rect(f, u0, z0, u1, z1, d1, st); if (back) this.quad(f(u1, z0, d0), f(u0, z0, d0), f(u0, z1, d0), f(u1, z1, d0), st); if (top) this.quad(f(u0, z1, d1), f(u1, z1, d1), f(u1, z1, d0), f(u0, z1, d0), st); if (under) this.quad(f(u0, z0, d0), f(u1, z0, d0), f(u1, z0, d1), f(u0, z0, d1), st);
    if (ends) this.quad(f(u0, z0, d0), f(u0, z0, d1), f(u0, z1, d1), f(u0, z1, d0), st).quad(f(u1, z0, d1), f(u1, z0, d0), f(u1, z1, d0), f(u1, z1, d1), st); return this;
  }
  // a thin upright or level bar in front of a pane
  bar(f, u0, z0, u1, z1, d0, d1, st) { const up = z1 - z0 > u1 - u0; return this.block(f, u0, z0, u1, z1, d0, d1, st, { ends: up, top: !up, under: !up }); }
  // A piece of wall from u0,z0 to u1,z1 with one opening [x0, y0, x1, y1] set back by `deep`. `pane` null leaves it open.
  hole(f, u0, z0, u1, z1, [x0, y0, x1, y1], deep, { wall, side = wall, pane, d = 0 }) {
    this.rect(f, u0, z0, x0, z1, d, wall).rect(f, x1, z0, u1, z1, d, wall).rect(f, x0, z0, x1, y0, d, wall).rect(f, x0, y1, x1, z1, d, wall); const e = d - deep;
    this.quad(f(x0, y0, d), f(x0, y0, e), f(x0, y1, e), f(x0, y1, d), side).quad(f(x1, y0, e), f(x1, y0, d), f(x1, y1, d), f(x1, y1, e), side).quad(f(x0, y0, d), f(x1, y0, d), f(x1, y0, e), f(x0, y0, e), side).quad(f(x0, y1, e), f(x1, y1, e), f(x1, y1, d), f(x0, y1, d), side);
    if (pane) this.rect(f, x0, y0, x1, y1, e, pane); return this;
  }
  // the same with a round head: y1 is where the arch springs, `n` its number of sides
  arch(f, u0, z0, u1, z1, [x0, y0, x1, y1], deep, { wall, side = wall, pane, d = 0, n = 8, flat = 1 }) {
    this.rect(f, u0, z0, x0, z1, d, wall).rect(f, x1, z0, u1, z1, d, wall).rect(f, x0, z0, x1, y0, d, wall); const e = d - deep, m = (x0 + x1) / 2, r = (x1 - x0) / 2, p = Array.from({ length: n + 1 }, (_, i) => [m - Math.cos(i / n * Math.PI) * r, y1 + Math.sin(i / n * Math.PI) * r * flat]);
    this.quad(f(x0, y0, d), f(x0, y0, e), f(x0, y1, e), f(x0, y1, d), side).quad(f(x1, y0, e), f(x1, y0, d), f(x1, y1, d), f(x1, y1, e), side).quad(f(x0, y0, d), f(x1, y0, d), f(x1, y0, e), f(x0, y0, e), side); if (pane) this.rect(f, x0, y0, x1, y1, e, pane);
    for (let i = 0; i < n; i++) { const [a, b] = [p[i], p[i + 1]]; this.quad(f(a[0], a[1], d), f(b[0], b[1], d), f(b[0], z1, d), f(a[0], z1, d), wall).quad(f(a[0], a[1], e), f(b[0], b[1], e), f(b[0], b[1], d), f(a[0], a[1], d), side); if (pane) this.tri(f(m, y1, e), f(b[0], b[1], e), f(a[0], a[1], e), pane); } return this;
  }
  // A wall with columns of sash windows (their middles) and rows [sill, head]; every column has a single pair of side faces, so hundreds of
  // windows stay cheap. `sd` sets what lies between two rows back from the piers.
  grid(f, u0, u1, z0, z1, cols, rows, { wall, panes, w = 1.35, d = 0, sd = 0, between = wall, deep = .28, lit = .17, id = 0, sill = wall, rail = null }) {
    const e = d - sd, p = e - deep; let u = u0;
    for (const m of cols) {
      const a = m - w / 2, b = m + w / 2; this.rect(f, u, z0, a, z1, d, wall); u = b; let z = z0;
      this.quad(f(a, z0, d), f(a, z0, p), f(a, z1, p), f(a, z1, d), wall).quad(f(b, z0, p), f(b, z0, d), f(b, z1, d), f(b, z1, p), wall);
      rows.forEach(([lo, hi], k) => {
        this.rect(f, a, z, b, lo, e, between).quad(f(a, lo, e), f(b, lo, e), f(b, lo, p), f(a, lo, p), sill).quad(f(a, hi, p), f(b, hi, p), f(b, hi, e), f(a, hi, e), wall); z = hi;
        this.rect(f, a, lo, b, hi, p, pick(panes, lit, id, Math.round(m * 9), k)); if (rail) this.rect(f, a, (lo + hi) / 2 - .05, b, (lo + hi) / 2 + .05, p + .07, rail);
      });
      this.rect(f, a, z, b, z1, e, between);
    }
    return this.rect(f, u, z0, u1, z1, d, wall);
  }
  // top and inner side of a parapet round a roof at z0; `skip` names the edges without one
  parapet(poly, z0, z1, top, side = top, { skip = [], t = .4 } = {}) {
    const q = inset(poly, t); poly.forEach((a, i) => { if (skip.includes(i)) return; const j = (i + 1) % poly.length, b = poly[j], c = q[j], d = q[i]; this.quad([...a, z1], [...b, z1], [...c, z1], [...d, z1], top).quad([...c, z0], [...d, z0], [...d, z1], [...c, z1], side); }); return this;
  }
  // glazing bars across a pane
  bars(f, [x0, y0, x1, y1], cols, rows, d, w, st, out = .05) { for (let i = 1; i < cols; i++) { const u = lerp(x0, x1, i / cols); this.bar(f, u - w / 2, y0, u + w / 2, y1, d, d + out, st); } for (let i = 1; i < rows; i++) { const z = lerp(y0, y1, i / rows); this.bar(f, x0, z - w / 2, x1, z + w / 2, d, d + out, st); } return this; }
  // A curtain wall: one pane for each bay and floor, thin uprights every `every` bays and at both ends, where they close the step to the wall beside it, and a line at every floor.
  glazing(f, u0, u1, z0, z1, { bay = 3, floor = 3.9, list, lit = .3, id = 0, line, w = .1, every = 1, d = -.12, out = .04, foot = 0, spandrel = 0, under = line }) {
    const n = Math.max(1, Math.round((u1 - u0) / bay)), m = Math.max(1, Math.round((z1 - z0) / floor)), b = (u1 - u0) / n, h = (z1 - z0) / m;
    for (let k = 0; k < m; k++) { for (let i = 0; i < n; i++) this.rect(f, u0 + i * b, z0 + k * h + spandrel - (k ? 0 : foot), u0 + i * b + b, z0 + k * h + h, d, pick(list, lit, id, i, k)); if (spandrel) this.rect(f, u0, z0 + k * h, u1, z0 + k * h + spandrel, d, under); }
    if (line) { for (let i = 0; i <= n; i++) if (i % every === 0 || i === n) this.bar(f, u0 + i * b - w / 2, z0 - foot, u0 + i * b + w / 2, z1, d, out, line); for (let k = 0; k <= m; k++) this.bar(f, u0, z0 + k * h - w, u1, z0 + k * h + w, d, out + .01, line); } return this;
  }
  // a flat figure [u, z] standing out of a wall between two depths
  shape(f, poly, d0, d1, st) { const p = ccw(poly); for (const t of THREE.ShapeUtils.triangulateShape(p.map(([x, y]) => new THREE.Vector2(x, y)), [])) this.tri(...t.map((i) => f(...p[i], d1)), st); p.forEach((a, i) => { const b = p[(i + 1) % p.length]; this.quad(f(...a, d0), f(...b, d0), f(...b, d1), f(...a, d1), st); }); return this; }
  // a moulding that runs round an outline: profile points [out, height], from the bottom up; corners are mitred
  cornice(poly, profile, st, { closed = true } = {}) {
    const p = closed ? ccw(poly) : poly, n = p.length, dir = (i) => { const a = p[i], b = p[(i + 1) % n], l = len(a, b) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }, at = (i, [o, z]) => { const a = closed || i ? dir((i + n - 1) % n) : dir(0), b = closed || i < n - 1 ? dir(i) : a, k = Math.max(.3, 1 + a[0] * b[0] + a[1] * b[1]); return [p[i][0] + (a[0] + b[0]) / k * o, p[i][1] + (a[1] + b[1]) / k * o, z]; };
    for (let i = 0; i < n - (closed ? 0 : 1); i++) { const j = (i + 1) % n; for (let k = 0; k < profile.length - 1; k++) this.quad(at(i, profile[k]), at(j, profile[k]), at(j, profile[k + 1]), at(i, profile[k + 1]), st); } return this;
  }
  // a level or sloping face; corners [x, y, z]
  flat(poly, st, up = true) { const p = ccw(poly); for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(p.map(([x, y]) => new THREE.Vector2(x, y)), [])) this.tri(p[a], p[up ? b : c], p[up ? c : b], st); return this; }
  // a plain solid with upright sides
  prism(poly, z0, z1, st, top = st, under = false) { const p = ccw(poly); for (const f of walls(p)) this.rect(f, 0, z0, f.l, z1, 0, st); this.flat(p.map(([x, y]) => [x, y, z1]), top); if (under) this.flat(p.map(([x, y]) => [x, y, z0]), st, false); return this; }
  // A roof on which somebody can land and walk: drawn, and known to the city, see stand() in site.js. box: a prism with such a roof
  stand(poly, z, holes) { this.s.stand(poly, z, holes); return this; }
  roof(poly, st) { return this.stand(ccw(poly)).flat(poly, st); }
  box(poly, z0, z1, st, top) { return this.stand(poly, z1).prism(poly, z0, z1, st, top); }
  done() { for (const [st, pos] of this.sets) this.s.raw(pos, st, this.clear.has(st) ? st.thin ? this.s.thin : this.s.glass : undefined); this.sets.clear(); return this; }
}

// Fine parts that are only there within `reach` metres of a place. `make` gets a Site of its own. Walls to run into and lamps stay.
export const near = (s, at, reach, make) => s.passing ? make(s) : visited(s, at, reach, [make], { solid: true });
// One pane style out of a few, so that a wall of glass doesn't look like one sheet. `lit` is the share with the light on at night.
export const pick = (list, lit, ...k) => { const r = rnd(...k); return r < lit ? list[0] : list[1 + Math.floor((r - lit) / (1 - lit) * (list.length - 1) * .999)]; };
