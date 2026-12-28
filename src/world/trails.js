// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Forest trails and named walks: where they run, for the ground that draws them (litter.js, forest.js) and for what grows beside them.
// Lines, walks and things come from trails.bin (pipeline/23_trails.py, written from cities/<city>/walks.json). Fetched after the start.
import { inside } from '../city/terrain.js';
import { AROUND } from './litter.js';
import { crowd, Marsh, shore } from './marsh.js'; import { reach } from './banks.js';
import { Trailside } from './trailside.js';
export { imageMaterial, padMaterial } from './marsh.js'; export { plateMaterial } from './trailside.js';      // for soon.js

const EARTH = [0, .62, 1, -1], KEEP = 4.6;                 // how earthy grey gravel, forest gravel and bare earth look, -1 for a greenway; m of paving kept where a trail meets it, on a map that doesn't say where the paved ways run

// numbers of the file, back in metres: one entry for each piece of trail, and the line of every walk
export function read(d) {
  const u = d.meta.unit, lines = []; let o = 0; const pull = (a, n) => { const p = []; for (let i = 0; i < n; i++, o++) p.push([a[o * 2] * u, a[o * 2 + 1] * u]); return p; };
  for (let i = 0; i < d.n.length; i++) { const p = pull(d.pts, d.n[i]), X = p.map((q) => q[0]), Y = p.map((q) => q[1]); lines.push({ p, name: d.meta.names[d.name[i] - 1] || '', half: d.half[i] / 100, earth: EARTH[d.kind[i]], x0: Math.min(...X), x1: Math.max(...X), y0: Math.min(...Y), y1: Math.max(...Y) }); }
  o = 0; const paved = d.pavedn && Array.from(d.pavedn, (n, i) => ({ p: pull(d.paved, n), half: d.pavedh[i] / 50 }));
  o = 0; const walks = d.meta.walks.map((w) => ({ ...w, p: pull(d.walks, w.n) })); return { lines, walks, things: d.meta.things, marsh: d.meta.marsh, ends: Array.from({ length: d.ends.length / 2 }, (_, i) => [d.ends[i * 2] * u, d.ends[i * 2 + 1] * u]), paved };
}

// an outline with its inside on the left
const facing = (p) => { let a = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += p[j] * p[i + 1] - p[i] * p[j + 1]; if (a >= 0) return p; const o = []; for (let i = p.length - 2; i >= 0; i -= 2) o.push(p[i], p[i + 1]); return o; };
// the lakes of a city, as high as their water is drawn, and whether a place lies in one
export function lakesOf(man) { const span = (p, k) => { const v = p.filter((_, i) => i % 2 === k); return [Math.min(...v), Math.max(...v)]; }; return (man.lakes || []).map(({ z, p: own }) => { const p = facing(own); const [x0, x1] = span(p, 0), [y0, y1] = span(p, 1); return { z: z + .22, p, b: [x0, y0, x1, y1] }; }); }
export const afloat = (lakes) => (x, y) => lakes.some(({ p, b }) => x > b[0] && x < b[2] && y > b[1] && y < b[3] && shore(p, x, y) > 0);

export class Trails {
  // puts it all together in little steps, see bits.js, but none of it is there before stand(). here(): what update() is called with at the moment, for what is made there and the colours of the day
  *growing(scene, d, { trees, terrain, man, city, undergrowth, here, lifted }) {
    Object.assign(this, read(d)); this.lakes = lakesOf(man); yield; const banks = yield* reach(man, (x, y) => terrain.ground(x, y)); this.marsh = yield* new Marsh().growing(this, terrain, banks, here()[4]);
    this.side = yield* new Trailside().growing(scene, this, { terrain, city, leaf: this.marsh.leaf, wood: undergrowth.wood, crowd, water: afloat(this.lakes), here, lifted }); this.with = { scene, trees, undergrowth }; return this;
  }
  // all of it at once: what one sees, bumps into and stands on. The marsh with its flowers and in the colours of the day
  stand(...here) {
    const { scene, trees, undergrowth } = this.with, on = this.side.all.floors.map(({ poly }) => { const X = poly.map((p) => p[0]), Y = poly.map((p) => p[1]); return { poly, x0: Math.min(...X), x1: Math.max(...X), y0: Math.min(...Y), y1: Math.max(...Y) }; });
    this.marsh.update(...here); undergrowth.add(this.side.all.shrubs); this.side.stand(); const L = this.litter = trees.litter; L.trace = () => this.trace(L); trees.fell = null; // nothing grows in the middle of a trail or through the boards of a lookout
    const clear = [...this.side.stumps.map(([x, y, , , s]) => [x, y, s * 1.9]), ...this.things.filter((t) => t.kind === 'panel').map((t) => [t.at[0] - Math.cos(t.a) * .5, t.at[1] - Math.sin(t.a) * .5, 1.1])];
    undergrowth.beside = (x, y) => clear.some(([a, b, r]) => Math.abs(x - a) < r && Math.abs(y - b) < r) || on.some((f) => x > f.x0 - .1 && x < f.x1 + .1 && y > f.y0 - .1 && y < f.y1 + .1 && inside(f.poly, x, y)) ? 1 : L.inside(x, y); undergrowth.floors = -1; scene.add(...this.marsh.all); this.with = null; return this;
  }
  // the name of the trail under somebody's feet
  name(x, y) { let best = 3.2, name = ''; for (const t of this.lines) if (t.name && x > t.x0 - 4 && x < t.x1 + 4 && y > t.y0 - 4 && y < t.y1 + 4) for (let i = 1; i < t.p.length; i++) { const [a, b] = t.p[i - 1], u = t.p[i][0] - a, v = t.p[i][1] - b, k = Math.min(1, Math.max(0, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1))), d = Math.hypot(a + u * k - x, b + v * k - y); if (d < best) { best = d; name = t.name; } } return name; }
  // The greenway mask only selects the material. Reach the outermost measured edge even where the mapped line is off centre.
  trace(L) {
    const R = AROUND + 6; for (const t of this.lines) if (t.x1 > L.x - R && t.x0 < L.x + R && t.y1 > L.y - R && t.y0 < L.y + R) for (let i = 1; i < t.p.length; i++) { const [a, b] = t.p[i - 1], [c, e] = t.p[i]; if (Math.abs(a - L.x) < R && Math.abs(b - L.y) < R) L.way(a, b, c, e, t.earth < 0 ? 2.5 : t.half, t.earth); }
    const near = ([x, y]) => Math.abs(x - L.x) < R && Math.abs(y - L.y) < R; if (this.paved) { for (const { p, half } of this.paved) for (let i = 1; i < p.length; i++) if (near(p[i - 1]) || near(p[i])) L.keep(...p[i - 1], ...p[i], half); } else for (const e of this.ends) if (near(e)) L.keep(...e, ...e, KEEP);
    for (const { p, b } of this.lakes) if (b[2] > L.x - R && b[0] < L.x + R && b[3] > L.y - R && b[1] < L.y + R) for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (Math.max(p[i], p[j]) > L.x - R && Math.min(p[i], p[j]) < L.x + R && Math.max(p[i + 1], p[j + 1]) > L.y - R && Math.min(p[i + 1], p[j + 1]) < L.y + R) L.bank(p[j], p[j + 1], p[i], p[i + 1]);
  }
  update(x, y, up = 0, reach = 1, day = 165) { this.marsh.update(x, y, up, reach, day); if (this.rush) { this.side.rush = true; this.side.at = [1e9, 1e9]; } this.side.update(x, y, up, reach); }
}
