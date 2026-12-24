// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What makes a floating dock a dock: timber edges over black floats, piles, cleats, power posts with a lamp, boxes and life rings.
// Their places come from pipeline/14_marinas.py, which puts them by rule on the docks that the tiles draw.
// 3D made with: Claude Opus 5.6
import { Kit, kitMaterial } from './kit.js';
import { Pool } from './scatter.js';
import { points } from './fleet.js';

const TOP = .6, WHITE = [1, 1, 1, 1];                     // m, the planks above the still water
const wood = { c: '#6d5b45', r: .9 }, float = { c: '#1b1c1d', r: .75 }, steel = { c: '#6b6a66', r: .7, m: .3 }, cap = { c: '#e9e9e4', r: .5 }, iron = { c: '#8d9394', r: .45, m: .6 }, white = { c: '#e6e7e3', r: .5 }, blue = { c: '#2a5c8f', r: .5 }, lamp = { c: '#ffe2b0', r: .4, glow: 1 }, chest = { c: '#dfe0dc', r: .55 }, red = { c: '#d8482c', r: .6 }, black = { c: '#202325', r: .7 }, hose = { c: '#2f7a4a', r: .6 };

// each stands at the height of the planks and looks along +x, away from the dock
const pile = () => new Kit().cyl(.17, .17, 6.2, 10, steel, 0, -1, 0).cyl(.21, .02, .32, 10, cap, 0, 2.26, 0).torus(.25, .035, black, 0, .05, 0, Math.PI / 2, 0, Math.PI * 2, 10).box(.3, .1, .1, black, -.3, .05, 0).build();
const cleat = () => new Kit().box(.07, .06, .14, iron, 0, .03, 0).rod([0, .085, -.16], [0, .085, .16], .02, iron, 5).build();
const post = () => new Kit().box(.2, .82, .2, white, 0, .41, 0).box(.24, .1, .24, lamp, 0, .87, 0).box(.27, .05, .27, blue, 0, .945, 0).box(.03, .2, .12, blue, .11, .56, 0).box(.03, .09, .09, black, .11, .34, 0).torus(.12, .025, hose, 0, .3, .13, 0, 0, Math.PI * 2, 10).build();
const box = () => new Kit().box(.5, .46, 1.05, chest, 0, .25, 0).box(.56, .07, 1.11, white, 0, .5, 0).box(.03, .06, .14, iron, .275, .44, 0).build();
const ring = () => new Kit().box(.09, 1.25, .09, white, 0, .62, 0).box(.05, .62, .5, red, .07, 1.2, 0).torus(.2, .05, cap, .13, 1.2, 0, 0, Math.PI / 2, Math.PI * 2, 14).build();
// a metre of edge, stretched to length: a timber wale at the top and the float below it
const edge = () => new Kit().box(1, .2, .2, wood, 0, -.085, .06).box(1, .8, .16, float, 0, -.6, .04).build();
const KINDS = [[pile, 420, 60, 900], [cleat, 48, 0, 700], [post, 170, 45, 420], [box, 170, 45, 420], [ring, 150, 40, 160]];       // model, how far it is drawn, how far it casts a shadow, the most at once
const EDGE = 150, PITCH = 4;                              // m, and how far cleats are apart

// where the shore has been raised over the edge of a dock, nothing of the dock shows
export const dry = (list, terrain, sea) => { const out = []; for (let i = 0; i < list.length; i += 4) if (terrain.ground(list[i], list[i + 1]) < sea + TOP - .1) out.push(...list.subarray(i, i + 4)); return new Float32Array(out); };

export class Marina {
  constructor(scene, d, man, terrain) {
    const n = d.fk.length, at = points(d.fxy), f = []; for (let i = 0; i < n; i++) { f[i * 4] = at[i * 2] / 50; f[i * 4 + 1] = at[i * 2 + 1] / 50; f[i * 4 + 2] = d.fa[i] / 256 * Math.PI * 2; f[i * 4 + 3] = d.fk[i]; }
    this.f = dry(Float32Array.from(f), terrain, man.seaLevel); this.t = terrain; this.sea = man.seaLevel; this.version = -1; this.z = man.seaLevel + TOP; this.at = [1e9, 0]; this.reach = 1; const mat = kitMaterial(); this.pools = KINDS.map(([make, , , most]) => new Pool(scene, make(), mat, most)); this.edges = new Pool(scene, edge(), mat, 4200, { cast: false });
  }
  // the edges of a tile's docks, and cleats along every straight stretch, a hand in from the edge
  edging(docks) {
    const e = dry(docks, this.t, this.sea), c = []; for (let i = 0; i < e.length; i += 4) { const [x, y, t, L] = e.subarray(i, i + 4), p = Math.cos(t), s = Math.sin(t); for (let q = Math.floor((L - 1) / PITCH), k = 0; k < q; k++) { const u = (k - (q - 1) / 2) * PITCH; c.push(x + p * u - s * .16, y + s * u + p * .16, t - Math.PI / 2, 1); } } return [e, Float32Array.from(c)];
  }
  update(x, y, city) {
    if (Math.hypot(x - this.at[0], y - this.at[1]) < 9 && this.version === city.version) return; this.at = [x, y]; this.version = city.version; const { z, reach } = this; for (const p of this.pools) p.begin(); this.edges.begin();
    const stand = (f) => { for (let i = 0; i < f.length; i += 4) { const dx = Math.abs(f[i] - x), dy = Math.abs(f[i + 1] - y), k = f[i + 3], far = KINDS[k][1] * reach; if (dx > far || dy > far) continue; const d = Math.hypot(dx, dy); if (d < far) this.pools[k].put(f[i], f[i + 1], z, f[i + 2], 1, 1, 1, WHITE, 0, d < KINDS[k][2]); } }; stand(this.f);
    for (const t of city.near(x, y, EDGE * reach)) {
      if (!t.docks) continue; const [e, cleats] = t.edging ||= this.edging(t.docks); stand(cleats);
      for (let i = 0; i < e.length; i += 4) { const far = EDGE * reach + e[i + 3] / 2, dx = Math.abs(e[i] - x), dy = Math.abs(e[i + 1] - y); if (dx < far && dy < far && dx * dx + dy * dy < far * far) this.edges.put(e[i], e[i + 1], z, e[i + 2], e[i + 3], 1, 1, WHITE, 0, false); }
    }
    for (const p of this.pools) p.end(); this.edges.end();
  }
  each(kind, fn) { for (let i = 0; i < this.f.length; i += 4) if (this.f[i + 3] === kind) fn(this.f[i], this.f[i + 1], this.f[i + 2]); }
  // the lamps on the power posts, for the light on the docks and the water at night
  lights() { const l = []; this.each(2, (x, y) => l.push({ x, y, z: this.z + .87, h: .87, reach: 5, power: .3, glow: false })); return l; }
  // posts, boxes and life rings stop whoever walks into them
  walls() { const w = []; for (const [k, a, b, h] of [[2, .1, .1, .95], [3, .25, .52, .52], [4, .06, .22, 1.4]]) this.each(k, (x, y, t) => { const c = Math.cos(t), s = Math.sin(t), P = [[a, b], [-a, b], [-a, -b], [a, -b]].map(([u, v]) => [x + c * u - s * v, y + s * u + c * v]); P.forEach((p, i) => { const q = P[(i + 1) % 4]; w.push(...p, ...q, this.z + h, this.z - .3); }); }); return new Float32Array(w); }
}
