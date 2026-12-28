// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A pier that stands on piles: a deck of planks on heavy beams, round piles down into the water, a timber kerb and a railing where the
// water begins. Large ones are quays for ships: concrete, with a kerb only. 3D made with: Claude Opus 5.6
import { FINISH } from './site.js';

const PLANKS = { c: '#8d7b66', r: .9, finish: FINISH.strips }, CONCRETE = { c: '#716f6a', r: .95 }, BEAM = { c: '#4c4035', r: .92 }, UNDER = { c: '#2f2924', r: .95 }, PILE = { c: '#544a3f', r: .95 }, WET = { c: '#2b2c22', r: .7 }, RAIL = { c: '#c9ccc9', r: .5, m: .3 };
export const PLATE = .95;                                 // length of the level landing in gangway.js
const INNER = .24;                                         // inner face of the timber kerb
const THICK = .34, STEP = 4.2, CARGO = 1700;                // m; piers with more m² than CARGO are quays for ships: concrete, without a railing

const inside = (poly, x, y) => { let odd = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if (poly[i][1] > y !== poly[j][1] > y && x < (poly[j][0] - poly[i][0]) * (y - poly[i][1]) / (poly[j][1] - poly[i][1]) + poly[i][0]) odd = !odd; return odd; };

const cargo = (poly) => Math.abs(poly.reduce((n, [x, y], i) => { const [u, v] = poly[(i + 1) % poly.length]; return n + x * v - u * y; }, 0) / 2) > CARGO;

// The height of a pier's deck: it meets the quay that it joins without a step. `z` is what the scan says.
export function top(level, z, poly) {
  const near = poly.flatMap(([x, y], i) => { const [u, v] = poly[(i + 1) % poly.length], l = Math.hypot(u - x, v - y) || 1, m = [(x + u) / 2, (y + v) / 2]; return [1, -1].map((e) => level(m[0] + (v - y) / l * e * 1.2, m[1] - (u - x) / l * e * 1.2)); }).filter((h) => Math.abs(h - z) < .7).sort((a, b) => a - b);
  return (near.length ? near[near.length >> 1] + .15 : z) + .02;
}
// The deck under a point, null where there is none.
export const on = (list, level, x, y) => { const w = list.find(([, poly]) => inside(poly, x, y)); return w ? top(level, ...w) : null; };

// The ground, or the deck of another pier where one goes on from `poly`: no railing runs between the two.
export function joined(level, list, poly) {
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]), box = [Math.min(...xs) - 2, Math.max(...xs) + 2, Math.min(...ys) - 2, Math.max(...ys) + 2];
  const next = list.filter(([, p]) => p !== poly && p.some((a, i) => { const b = p[(i + 1) % p.length]; return Math.max(a[0], b[0]) > box[0] && Math.min(a[0], b[0]) < box[1] && Math.max(a[1], b[1]) > box[2] && Math.min(a[1], b[1]) < box[3]; }));
  return (x, y) => next.reduce((h, [z, p]) => inside(p, x, y) ? Math.max(h, z) : h, level(x, y));
}

// The stretches of an outline that have water beside them: [a, b, direction out]. `level(x, y)` is the height of the ground.
export function open(poly, level, z, { gates = [], wide = 1.3 } = {}) {
  const out = []; poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .3) return; let n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (inside(poly, m[0] + n[0] * .1, m[1] + n[1] * .1)) n = [-n[0], -n[1]];
    const k = Math.max(1, Math.round(l / .8)), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; let from = null;
    for (let j = 0; j <= k; j++) { const p = at((j + .5) / k), free = j < k && level(p[0] + n[0] * 1.2, p[1] + n[1] * 1.2) < z - 1 && !gates.some((g) => Math.hypot(g[0] - p[0], g[1] - p[1]) < wide); if (free && from === null) from = j; if (!free && from !== null) { if (j - from > 0) out.push([at(from / k), at(j / k), n]); from = null; } }
  });
  // The water samples above miss the corners of wide or oblique gangways. Trim the kerb and the
  // collision line together, right up to the frame on either side of the level plate.
  let edges = out;
  for (const [x, y, u, v, , w = 1.5] of gates) {
    const l = Math.hypot(u - x, v - y); if (!l) continue;
    const c = (u - x) / l, s = (v - y) / l, half = w / 2 + .07, reach = half + PLATE + INNER;      // frame 3 cm outside the deck, 3.5 cm tube radius
    const next = [];
    for (const edge of edges) {
      const [a, b, n] = edge;
      if (Math.max(a[0], b[0]) < x - reach || Math.min(a[0], b[0]) > x + reach || Math.max(a[1], b[1]) < y - reach || Math.min(a[1], b[1]) > y + reach) { next.push(edge); continue; }
      let from = 0, to = 1;
      const clip = (i, j, low, high) => {
        const back = INNER * (n[0] * i + n[1] * j); low += Math.min(0, back); high += Math.max(0, back);
        const start = (a[0] - x) * i + (a[1] - y) * j, step = (b[0] - a[0]) * i + (b[1] - a[1]) * j;
        if (Math.abs(step) < 1e-9) return start >= low && start <= high;
        const p = (low - start) / step, q = (high - start) / step;
        from = Math.max(from, Math.min(p, q)); to = Math.min(to, Math.max(p, q)); return from < to;
      };
      if (!clip(c, s, 0, PLATE) || !clip(-s, c, -half, half)) { next.push(edge); continue; }
      const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      if (from > 0) next.push([a, at(from), n]);
      if (to < 1) next.push([at(to), b, n]);
    }
    edges = next;
  }
  return edges;
}

// A pier is level. Where an entire timber quay is mapped as a pier too,
// follow the paved walk at the same three-metre intervals as Site.ground.
const height = (z, p) => typeof z === 'function' ? z(p) : z;
function outline(poly, z) {
  if (typeof z !== 'function') return poly.map(([x, y]) => [x, y, z]);
  return poly.flatMap(([x, y], i) => {
    const [u, v] = poly[(i + 1) % poly.length], n = Math.ceil(Math.hypot(u - x, v - y) / 3);
    return Array.from({ length: n }, (_, j) => { const p = [x + (u - x) * j / n, y + (v - y) * j / n]; return [...p, z(p)]; });
  });
}

// What carries you, and what stops you at the edge.
export function deck(s, poly, z, edges) { s.ground(outline(poly, z), null, { under: THICK }); if (cargo(poly)) return; for (const [a, b] of edges) { const k = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 90), at = (t) => [a[0] + (b[0] - a[0]) * t / k, a[1] + (b[1] - a[1]) * t / k]; for (let i = 0; i < k; i++) s.rails.push(...at(i), ...at(i + 1), height(z, at(i)) + 1.1, height(z, at(i)) - .4); } }

// How much of a pier lies on dry land that is about as high as its deck. The boardwalk of a quay is a pier on the map too, and there the map's own paving is drawn already:
// two floors at nearly the same height showed through each other in ragged patches. From DRY on the plate lies a hand's width lower, `SUNK`, and only closes what the land leaves open.
export const DRY = .8, SUNK = .15;
export function ashore(poly, level, z) {
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]), step = Math.max(.7, Math.sqrt((Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)) / 900)); let all = 0, dry = 0;
  for (let x = Math.min(...xs) + step / 2; x < Math.max(...xs); x += step) for (let y = Math.min(...ys) + step / 2; y < Math.max(...ys); y += step) if (inside(poly, x, y)) { all++; if (level(x, y) > z - .55) dry++; }
  return all ? dry / all : 0;
}
// Always drawn: the deck as a plate.
export function plate(d, poly, z) { d.slab(outline(poly, z), THICK, cargo(poly) ? { top: CONCRETE, edge: CONCRETE, under: UNDER } : { top: PLANKS, edge: BEAM, under: UNDER }); }

// From close by: piles, kerb and railing.
export function legs(d, poly, z, edges) {
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); let best = [0, 0]; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > best[0]) best = [l, Math.atan2(b[1] - a[1], b[0] - a[0])]; });
  const c = Math.cos(best[1]), q = Math.sin(best[1]), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, r = Math.hypot(x1 - x0, y1 - y0) / 2, n = Math.ceil(r / STEP), piles = [];
  for (const [a, b, o] of edges) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(l / STEP)); for (let i = 0; i <= k; i++) piles.push([a[0] + (b[0] - a[0]) * i / k - o[0] * .3, a[1] + (b[1] - a[1]) * i / k - o[1] * .3]); }
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const x = mx + (i * c - j * q) * STEP, y = my + (i * q + j * c) * STEP; if (inside(poly, x, y) && d.terrain.level(x, y) < height(z, [x, y]) - 1.4 && piles.length < 260) piles.push([x, y]); }
  const taken = [], big = cargo(poly), side = big ? CONCRETE : BEAM; for (const p of piles) if (!taken.some((t) => Math.hypot(t[0] - p[0], t[1] - p[1]) < 1.6)) { taken.push(p); d.rod([...p, -1.6], [...p, .95], .17, WET, 7, true).rod([...p, .95], [...p, height(z, p) - THICK + .02], .165, PILE, 7, true); }
  for (const [a, b, o] of edges) { const f = (p, i, h) => [p[0] - o[0] * i, p[1] - o[1] * i, height(z, p) + h]; d.panel(f(a, .02, 0), f(b, .02, 0), f(b, .02, .2), f(a, .02, .2), side).panel(f(b, INNER, 0), f(a, INNER, 0), f(a, INNER, .2), f(b, INNER, .2), side).panel(f(a, .02, .2), f(b, .02, .2), f(b, INNER, .2), f(a, INNER, .2), side); if (!big && Math.hypot(b[0] - a[0], b[1] - a[1]) > 1) d.railing([f(a, .13, .18), f(b, .13, .18)], .92, RAIL, 2.2); }
}
