// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Covered moorings in a marina: narrow metal roofs on posts, side by side over the water, open at both ends. Each roof comes from the
// laser scan, see pipeline/boathouses.py; the boats below them are among the others in marinas.bin. A wide roof is a hall with walls.
// Guessed everywhere: posts, the narrow docks between two boats, which berths have a tarpaulin in front. 3D made with: Claude Opus 5.6
import { FINISH } from './site.js';
import { visited } from './later.js';

const HALL = 14, EDGE = .32, OVER = .35;
const chance = (x, y, n) => { const v = Math.sin(x * 12.9898 + y * 78.233 + n * 37.719) * 43758.5453; return v - Math.floor(v); };
const post = { c: '#8d8f8c', r: .6, m: .3 }, plank = { c: '#8b8377', r: .92, finish: FINISH.boards }, float = { c: '#2c2f31', r: .8 }, TARP = [{ c: '#2f62a8', r: .8 }, { c: '#34699f', r: .8 }, { c: '#41657a', r: .8 }];

// a: direction across the roofs. b: one roof, [middle east, middle north, width, length, eaves, ridge]
const place = (a, [x, y]) => { const c = Math.cos(a), n = Math.sin(a); return (u, v, z) => [x + u * c - v * n, y + u * n + v * c, z]; };

function roof(s, a, b, look) {
  const [, , w, d, e, g] = b, f = place(a, b), l = d / 2 + (w > HALL ? 0 : OVER), h = w / 2;
  for (const k of [1, -1]) {
    const q = [f(k * h, -l * k, e), f(k * h, l * k, e), f(0, l * k, g), f(0, -l * k, g)]; s.panel(...q, look.top); s.panel(...[...q].reverse().map(([x, y, z]) => [x, y, z - .07]), look.under);
    for (const t of [1, -1]) { const lo = t * k > 0 ? [f(0, t * l, g - EDGE), f(k * h, t * l, e - EDGE), f(k * h, t * l, e), f(0, t * l, g)] : [f(k * h, t * l, e - EDGE), f(0, t * l, g - EDGE), f(0, t * l, g), f(k * h, t * l, e)]; s.panel(...(t > 0 ? [...lo].reverse() : [...lo].reverse()), look.edge); s.panel(...lo, look.edge); }
  }
  const at = [[-h, -l, e], [h, -l, e], [h, l, e], [-h, l, e], [0, -l, g], [0, l, g]].map((q) => f(...q)), tri = [[1, 2, 5], [1, 5, 4], [3, 0, 4], [3, 4, 5]].flat().flatMap((i) => at[i]); s.roofs.push(g, 1, 4, ...at.slice(0, 4).flatMap((q) => q.slice(0, 2)), 4, ...tri);      // to land on
  if (w <= HALL) return; for (let i = 0; i < 4; i++) { const [p, q] = [at[i], at[(i + 1) % 4]]; s.walls.push(p[0], p[1], q[0], q[1], e); }
  for (const k of [1, -1]) {                             // a hall: ribbed walls down to its dock, and in the end towards the water a wide door
    s.panel(f(k * h, -l * k, .3), f(k * h, l * k, .3), f(k * h, l * k, e), f(k * h, -l * k, e), look.wall);
    s.panel(f(h * k, l * k, .3), f(-h * k, l * k, .3), f(-h * k, l * k, e), f(h * k, l * k, e), look.wall); s.raw([[h * k, e], [-h * k, e], [0, g]].flatMap(([u, z]) => { const [x, y, q] = f(u, l * k, z); return [x, q, -y]; }), look.wall);
    const m = Math.min(h - 1.2, 5); s.panel(f(m * k, (l + .04) * k, .3), f(-m * k, (l + .04) * k, .3), f(-m * k, (l + .04) * k, e - .5), f(m * k, (l + .04) * k, e - .5), look.door);
  }
}

function below(s, a, b, first, last) {
  const [x, y, w, d, e] = b, f = place(a, b), h = w / 2, n = Math.max(1, Math.round(d / 4.6)), box = (u, v, z, uu, vv, zz, st) => s.box(...f(u, v, z), uu, vv, zz, st, a); if (w > HALL) return;
  for (const k of last ? [-1, 1] : [-1]) {
    for (let i = 0; i <= n; i++) box(k * (h - .08), -d / 2 + .15 + (d - .3) * i / n, -.4, .15, .15, e + .4, post);
    box(k * (h - .08), 0, e - .2, .1, d, .2, post);      // the beam that the roof lies on
    if (!first || k > 0) { const o = k * (h - .1); box(o, 0, .08, .9, d - .4, .3, float); box(o, 0, .38, .95, d - .3, .07, plank); }
  }
  if (chance(x, y, 3) < .1) { const v = (chance(x, y, 4) < .5 ? -1 : 1) * (d / 2 - .05), t = TARP[Math.floor(chance(x, y, 5) * 3)], q = [f(-h + .2, v, .7), f(h - .2, v, .7), f(h - .2, v, e), f(-h + .2, v, e)]; s.panel(...q, t); s.panel(...q.reverse(), t); }
}

// rows: from cities/<city>/boathouses.json. looks: colours, one after the other for the rows
export function boathouses(s, rows, looks, { reach = 230 } = {}) {
  const L = looks.map((c) => ({ top: { c: c.top, r: .5, m: .25, finish: FINISH.ribs }, under: { c: '#9aa09c', r: .85 }, edge: { c: c.edge, r: .55 }, wall: { c: c.wall || '#c9ccc8', r: .6, finish: FINISH.ribs }, door: { c: '#6f777a', r: .55, finish: FINISH.slats } }));
  rows.forEach((r, i) => {
    const l = L[i % L.length], look = { ...l, top: { ...l.top, run: (r.a + Math.PI / 2) % Math.PI } };      // the seams run down the slope
    r.b.forEach((b) => roof(s, r.a, b, look)); const m = [0, 1].map((k) => r.b.reduce((n, b) => n + b[k], 0) / r.b.length);
    const beside = (b, o, k) => { const [x, y] = place(r.a, b)(k * (b[2] / 2 + o[2] / 2), 0, 0); return Math.hypot(o[0] - x, o[1] - y) < 4; };
    visited(s, m, reach, [(t) => r.b.forEach((b) => below(t, r.a, b, !r.b.some((o) => o !== b && beside(b, o, -1)), !r.b.some((o) => o !== b && beside(b, o, 1))))]);
  });
}
