// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What lies inside a building, for the checks that look straight down on the ground: nobody sees the paving in there, so its faults must not
// hide the ones that people do see. Used by check-meetings.mjs and check-paving.mjs.
import { STYLE } from '../src/city/styles.js'; import { Site } from '../src/world/site.js';

const RISE = 1.5, TALL = 2.5;      // m: a part of a building that begins higher above the ground is a bridge or an overhang, and people walk below it; a closed ring of a model that is lower is a planter or a bench

// A landmark model that notes its own closed walls: `hulls`, [corners, top]
export class Walled extends Site {
  hulls = [];
  solid(line, top, closed = true) { if (closed && line.length > 2) this.hulls.push([line, top]); return super.solid(line, top, closed); }
}

// outlines of what stands on the ground in a tile, in metres from its corner: [[ring, holes ...]]. t: the tile as it is in the file, level(x, y): the ground
export function outlines(t, level) {
  const out = []; let q = 0, o = 0, r = 0;
  for (let p = 0; p < t.pb.length; p++) {
    const rings = []; for (let k = 0; k < t.pr[p]; k++) { const ring = []; for (let c = t.rn[q++]; c > 0; c--, o += 2) ring.push([t.xy[o] / 50, t.xy[o + 1] / 50]); rings.push(ring); }
    const b = t.pb[p], open = t.bstyle[b] === STYLE.shed && t.bflag[b] & 64; if (!open && t.pz[p * 2] / 100 - 20 < level(...rings[0][0]) + RISE) out.push(rings);      // open: a roof on posts
  }
  for (let m = 0; m < t.mb.length; r += t.mb[m + 3], m += 5) { const ring = Array.from({ length: t.mb[m + 3] }, (_, c) => [t.mr[(r + c) * 3], t.mr[(r + c) * 3 + 1]]); if (ring.length > 2 && t.mb[m + 4] / 100 - 20 < level(...ring[0]) + RISE) out.push([ring]); }
  return out;
}
export const hulls = (site, level) => site.hulls.filter(([l, top]) => top > level(...l[0]) + TALL).map(([l]) => l.map(([x, y]) => [x, y]));

// 1 for every point of an n by n picture, `cell` metres apart, that lies inside one of the outlines
export function indoors(shapes, n, cell) {
  const out = new Uint8Array(n * n);
  for (const rings of shapes) {
    const rows = new Map(); for (const p of rings) for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, ay] = p[j], [bx, by] = p[i]; if (ay === by) continue; for (let v = Math.max(0, Math.ceil(Math.min(ay, by) / cell - .5)); v < n && v < Math.max(ay, by) / cell - .5; v++) { const x = (ax + (bx - ax) * ((v + .5) * cell - ay) / (by - ay)) / cell - .5, l = rows.get(v); l ? l.push(x) : rows.set(v, [x]); } }
    for (const [v, xs] of rows) { xs.sort((a, b) => a - b); for (let q = 0; q + 1 < xs.length; q += 2) for (let u = Math.max(0, Math.ceil(xs[q])); u < n && u <= xs[q + 1]; u++) out[v * n + u] = 1; }
  }
  return out;
}
