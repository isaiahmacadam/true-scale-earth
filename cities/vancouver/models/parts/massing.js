// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Big buildings made of many flat-roofed blocks (hospitals, malls). Every block is an outline and a roof height out of the laser scan; walls are
// drawn only where a block stands above its neighbour or above the ground, so nothing is hidden inside and no two faces lie in one plane.
// 3D made with: Claude Opus 5.6
import { Front, ccw, frame, inset, pick } from '../../../../src/world/front.js';
import { row } from '../../../../src/world/groundfloor.js';
import { later } from '../../../../src/world/later.js';

export const inside = (p, x, y) => { let odd = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) odd = !odd; return odd; };
// A plan with its own axes: u along a street turned by `deg`, v across it
export const turned = (x, y, deg) => { const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180), pt = (u, v) => [x + u * c - v * s, y + u * s + v * c]; return { pt, rect: (u0, v0, u1, v1) => [pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1)] }; };

// blocks: [{ p: outline, z: roof, face(f, u0, u1, z0, z1, block, edge), roof: style, rim: height of the parapet, top: its style, whole: walls are not cut where a neighbour changes, soft: nothing to run into }]
export function mass(F, s, blocks, { rim = .5, sink = .5 } = {}) {
  const B = blocks.map((b) => ({ rim, ...b, p: ccw(b.p) })), top = (b) => b.z + b.rim;
  // outlines read from the scan miss each other by centimetres: a corner within 20 cm of an earlier block is put on its corner or its wall, or a slit would stay open
  B.forEach((b, k) => { b.p = b.p.map((q) => {
    let best = q, d = .2; for (const o of B.slice(0, k)) for (const r of o.p) { const l = Math.hypot(q[0] - r[0], q[1] - r[1]); if (l < d) { d = l; best = r; } } if (best !== q) return best;
    for (const o of B.slice(0, k)) o.p.forEach((r, i) => { const t = o.p[(i + 1) % o.p.length], x = t[0] - r[0], y = t[1] - r[1], u = ((q[0] - r[0]) * x + (q[1] - r[1]) * y) / (x * x + y * y), c = [r[0] + x * u, r[1] + y * u], l = Math.hypot(q[0] - c[0], q[1] - c[1]); if (u > 0 && u < 1 && l < d) { d = l; best = c; } }); return best;
  }); });
  for (const b of B) {
    b.p.forEach((a, e) => {
      const f = frame(a, b.p[(e + 1) % b.p.length]), cut = [0, f.l], dir = [Math.cos(f.a), Math.sin(f.a)];
      for (const o of B) if (o !== b) o.p.forEach((q, i) => {
        const on = ([x, y]) => (x - a[0]) * dir[0] + (y - a[1]) * dir[1], off = ([x, y]) => (x - a[0]) * dir[1] - (y - a[1]) * dir[0], r = o.p[(i + 1) % o.p.length], d0 = off(q), d1 = off(r);
        if (Math.abs(d0) < .35) cut.push(on(q)); if (d0 * d1 < 0) cut.push(on(q) - (on(r) - on(q)) * d0 / (d1 - d0));
      });
      const at = cut.filter((u) => u >= 0 && u <= f.l).sort((x, y) => x - y).filter((u, i, l) => !i || u - l[i - 1] > .06), run = []; if (at.length < 2) return; at[0] = 0; at[at.length - 1] = f.l;
      for (let i = 0; i < at.length - 1; i++) {
        const [x, y] = f((at[i] + at[i + 1]) / 2, 0, .15); let low = null; for (const o of B) if (o !== b && inside(o.p, x, y)) low = Math.max(low ?? -99, o.z);
        const land = low === null;  if (land) { low = 99; for (let u = at[i]; u <= at[i + 1] + .01; u += Math.max(.5, (at[i + 1] - at[i]) / 6)) { const [X, Y] = f(u, 0, .3); low = Math.min(low, s.terrain.level(X, Y)); } }
        const [X0, Y0] = f((at[i] + at[i + 1]) / 2, 0, -.15); let own = land ? low - sink : low; for (const o of B) if (o !== b && o.z < b.z && o.z > own && inside(o.p, X0, Y0)) own = inside(o.p, x, y) ? o.z : Math.min(top(o), b.z);      // it stands on a lower block here; flush with its wall it begins above the parapet
        const base = own > (land ? low - sink : low); if (base) low = own;
        const last = run.at(-1); if (last && last.land === (land && !base) && (land && !base || Math.abs(last.low - low) < .05)) { last.u1 = at[i + 1]; last.low = Math.min(last.low, low); } else run.push({ u0: at[i], u1: at[i + 1], low, land: land && !base });
      }
      if (b.whole && run.length > 1) run.splice(0, 9e9, { u0: 0, u1: f.l, low: Math.min(...run.map((r) => r.low)), land: run.some((r) => r.land) });      // rows of windows run through, whatever stands before the wall
      for (const r of run) if (r.low < top(b) - .05) (b.face)(f, r.u0, r.u1, r.land ? r.low - sink : r.low, top(b), b, e, r.land);
    });
    if (b.roof) F.flat(b.p.map(([x, y]) => [x, y, F.far ? top(b) : b.z]), b.roof);
    if (b.roof && b.rim > .05) F.parapet(b.p, b.z, top(b), b.top || b.roof, b.top || b.roof, { t: b.t || .35 });
    if (F.part !== 'fine' && !b.soft) s.solid(b.p, b.z);
  }
}
// rows of openings [sill, head] that repeat every `step` metres downwards from `head`, as far as they fit between z0 and z1
export function rows(z0, z1, head, list, step) { const out = []; for (let k = 40; k > -40; k--) for (const [lo, hi] of list) { const a = head + k * step + lo, b = head + k * step + hi; if (a > z0 + .5 && b < z1 - .3) out.push([a, b]); } return out.sort((p, q) => p[0] - q[0]); }
// the middles of n equal columns between u0 and u1
export const columns = (u0, u1, pitch, edge = 0) => { const n = Math.max(0, Math.floor((u1 - u0 - 2 * edge) / pitch + .15)), m = (u0 + u1) / 2; return Array.from({ length: n }, (_, i) => m + (i - (n - 1) / 2) * pitch); };
// a long skylight with a round top, from a to b, `r` half its width
export function barrel(F, a, b, z, r, h, glass, bar, { every = 2.2, n = 6 } = {}) {
  const f = frame(a, b), p = (u, i, k = 1) => { const t = i / n * Math.PI; return f(u, z + Math.sin(t) * h * k, Math.cos(t) * r * k); }, m = Math.max(1, Math.round(f.l / every));
  for (let i = 0; i < n; i++) F.quad(p(0, i), p(f.l, i), p(f.l, i + 1), p(0, i + 1), glass);
  for (const [u, k] of [[0, 1], [f.l, -1]]) for (let i = 1; i < n; i++) k > 0 ? F.tri(p(u, 0), p(u, i), p(u, i + 1), glass) : F.tri(p(u, 0), p(u, i + 1), p(u, i), glass);
  F.fine(() => { for (let j = 0; j <= m; j++) { const u = Math.min(f.l - .1, j * f.l / m); for (let i = 0; i < n; i++) F.quad(p(u, i, 1.05), p(u + .1, i, 1.05), p(u + .1, i + 1, 1.05), p(u, i + 1, 1.05), bar); } for (let i = 1; i < n; i += 1) { const q = (u, t, k) => f(u, z + Math.sin(t) * h * k, Math.cos(t) * r * k), t = i / n * Math.PI; F.quad(q(0, t - .02, 1.05), q(f.l, t - .02, 1.05), q(f.l, t + .02, 1.05), q(0, t + .02, 1.05), bar); } });
}
// The same building for those who are far away (FAR and more): every row of windows is a flat band whose colour lies between glass and wall, in pieces of
// a few windows so that some are lit at night. Short rows, as on a slender tower, keep every window. No reveals, bars or parapets: a window is less than four dots wide on a screen by then.
const FAR = 600, hex = (c, k) => parseInt(c.slice(1 + k * 2, 3 + k * 2), 16), mixes = new Map();
const mix = (a, b, t) => { const key = `${a.c}${a.glow}${b.c}${t.toFixed(1)}`; if (!mixes.has(key)) mixes.set(key, { c: `#${[0, 1, 2].map((k) => (Math.round((hex(a.c, k) + (hex(b.c, k) - hex(a.c, k)) * t) / 10) * 10).toString(16).padStart(2, '0')).join('')}`, r: a.r + (b.r - a.r) * t, ...a.m && { m: a.m * (1 - t) }, ...a.glow && { glow: a.glow * (1 - t) } }); return mixes.get(key); };
class Coarse extends Front {
  constructor(site) { super(site, 'main'); this.far = true; }
  bar() { return this; }
  parapet() { return this; }
  block(f, u0, z0, u1, z1, d0, d1, st, o = {}) { return super.block(f, u0, z0, u1, z1, d0, d1, st, { ...o, ends: d1 - d0 > 1, under: false }); }
  hole(f, u0, z0, u1, z1, [x0, y0, x1, y1], deep, { wall, pane, d = 0 }) { this.rect(f, u0, z0, u1, y0, d, wall).rect(f, u0, y1, u1, z1, d, wall).rect(f, u0, y0, x0, y1, d, wall).rect(f, x1, y0, u1, y1, d, wall); return pane ? this.rect(f, x0, y0, x1, y1, d, pane) : this.quad(f(x0, y0, d - deep), f(x1, y0, d - deep), f(x1, y1, d - deep), f(x0, y1, d - deep), wall); }
  grid(f, u0, u1, z0, z1, cols, rows, { wall, panes, w = 1.35, d = 0, between = wall, lit = .17, id = 0 }) {
    if (!cols.length) return this.rect(f, u0, z0, u1, z1, d, wall); const n = cols.length, a = cols[0] - w / 2, b = cols.at(-1) + w / 2, few = n < 6, m = few ? n : Math.round(n / 5), t = Math.round((1 - n * w / (b - a)) * 10) / 10; let z = z0; this.rect(f, u0, z0, a, z1, d, wall).rect(f, b, z0, u1, z1, d, wall);
    rows.forEach(([lo, hi], k) => { this.rect(f, a, z, b, lo, d, between); z = hi; for (let i = 0; i < m; i++) few ? this.rect(f, cols[i] - w / 2, lo, cols[i] + w / 2, hi, d, pick(panes, lit, id, Math.round(cols[i] * 9), k)).rect(f, cols[i] + w / 2, lo, i < n - 1 ? cols[i + 1] - w / 2 : 0, hi, d, wall) : this.rect(f, a + (b - a) * i / m, lo, a + (b - a) * (i + 1) / m, hi, d, mix(pick(panes, lit, id, i, k), wall, t)); }); return this.rect(f, a, z, b, z1, d, between);
  }
  glazing(f, u0, u1, z0, z1, o = {}) { return super.glazing(f, u0, u1, z0, z1, { ...o, bay: Math.max(o.bay || 3, 9), line: null, under: o.under || o.line }); }
}
// A building in two versions, see later.js: the coarse one is always there, the real one is put together when somebody is less than FAR metres away and given
// back afterwards. Only that way a hospital of 90,000 triangles costs next to no memory for those who are at the other end of the city. draw(F, s) draws all of
// it with F and s. What has to be there from the start (walls to run into, trees, lamps, flags) is handed to the real `s` a single time, everything else comes and goes.
const STAYS = new Set(['solid', 'tree', 'shrub', 'lamp', 'sparks', 'flag']), READ = new Set(['terrain', 'land', 'height', 'passing']), nothing = new Proxy(function () {}, { get: () => nothing, apply: () => nothing });
// `s` with nothing but the functions that `use` allows, by their name and what they are called with
const only = (s, use) => { const q = new Proxy(s, { get(o, k) { const v = o[k]; if (READ.has(k)) return typeof v === 'function' ? v.bind(o) : v; if (typeof v !== 'function') return use(k, []) ? v : nothing; return (...a) => { const r = use(k, a) ? v.apply(o, a) : o; return r === o ? q : r; }; } }); return q; };
export function standing(s, [x, y, z], r, draw) {
  const F = new Front(s, 'main'), real = (part) => (t) => { const E = new Front(t, part); draw(E, only(t, (k) => !STAYS.has(k))); E.done(); }; F.mute = true; draw(F, only(s, (k) => STAYS.has(k)));
  return later(s, [{ at: [x, y, z], r, far(t) { const E = new Coarse(t); draw(E, only(t, (k, a) => k === 'rod' && a[2] > .3)); E.done(); }, near: real('main'), fine: real('fine') }], { size: 1, from: FAR });
}
// A row of shops, see row() in groundfloor.js; from afar a wall with one lighted pane for each shop
export function shops(F, s, f, top, names, o) {
  if (F.part === 'fine') return F; if (!F.far) return row(F, s, f, top, names, o); const { ends: e = .6, high = 3.4, wall } = o, [ends, last] = Array.isArray(e) ? e : [e, e], w = (f.l - ends - last) / names.length;
  const low = (a, b) => Math.min(...[a, (a + b) / 2, b].map((u) => s.height(f(u, 0, .7).slice(0, 2)))); F.rect(f, 0, low(0, ends) - .8, ends, top, 0, wall).rect(f, f.l - last, low(f.l - last, f.l) - .8, f.l, top, 0, wall);
  names.forEach((name, i) => { const a = ends + i * w, z = low(a, a + w), h = Math.min(top - .8, z + high); if (name === 'GATE') return F.rect(f, a, z - .8, a + w, top, 0, wall); F.rect(f, a, z - .8, a + w, z, 0, wall).rect(f, a, z, a + w, h, 0, INDOORS).rect(f, a, h, a + w, top, 0, wall); }); return F;
}
const INDOORS = { c: '#6f6656', r: .3, glow: .2 };
export { inset };
