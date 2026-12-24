// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What makes a floating dock a dock: timber edges over black floats, low timber rails to tie up to, piles, cleats, power posts with a
// lamp, boxes, life rings and the ropes of the boats. Which docks have rails and old timber piles is a guess, area by area, after photos
// of marinas in False Creek (Wikimedia Commons, looked at on 24 December 2026).
// Their places come from pipeline/14_marinas.py, which puts them by rule on the docks that the tiles draw.
// 3D made with: Claude Opus 5.6
import { Color } from 'three';
import { Kit, kitMaterial } from './kit.js';
import { Pool } from './scatter.js';
import { points } from './fleet.js';

const TOP = .6, WHITE = [1, 1, 1, 1];                     // m, the planks above the still water
const wood = { c: '#75685a', r: .93 }, trunk = { c: '#3c342d', r: .95 }, rope = { c: '#ffffff', r: .9, paint: 1 }, float = { c: '#1b1c1d', r: .75 }, steel = { c: '#6b6a66', r: .7, m: .3 }, cap = { c: '#e9e9e4', r: .5 }, iron = { c: '#8d9394', r: .45, m: .6 }, white = { c: '#e6e7e3', r: .5 }, blue = { c: '#2a5c8f', r: .5 }, lamp = { c: '#ffe2b0', r: .4, glow: 1 }, chest = { c: '#dfe0dc', r: .55 }, red = { c: '#d8482c', r: .6 }, black = { c: '#202325', r: .7 }, hose = { c: '#2f7a4a', r: .6 };

// each stands at the height of the planks and looks along +x, away from the dock
const pile = () => new Kit().cyl(.17, .17, 6.2, 10, steel, 0, -1, 0).cyl(.21, .02, .32, 10, cap, 0, 2.26, 0).torus(.25, .035, black, 0, .05, 0, Math.PI / 2, 0, Math.PI * 2, 10).box(.3, .1, .1, black, -.3, .05, 0).build();
// an old pile: a trunk soaked in tar, grey at the top
const timber = () => new Kit().cyl(.19, .15, 6.4, 9, trunk, 0, -.8, 0).torus(.27, .035, black, 0, .05, 0, Math.PI / 2, 0, Math.PI * 2, 10).box(.3, .1, .1, black, -.32, .05, 0).build();
const cleat = () => new Kit().box(.07, .06, .14, iron, 0, .03, 0).rod([0, .085, -.16], [0, .085, .16], .02, iron, 5).build();
const post = () => new Kit().box(.2, .82, .2, white, 0, .41, 0).box(.24, .1, .24, lamp, 0, .87, 0).box(.27, .05, .27, blue, 0, .945, 0).box(.03, .2, .12, blue, .11, .56, 0).box(.03, .09, .09, black, .11, .34, 0).torus(.12, .025, hose, 0, .3, .13, 0, 0, Math.PI * 2, 10).build();
const box = () => new Kit().box(.5, .46, 1.05, chest, 0, .25, 0).box(.56, .07, 1.11, white, 0, .5, 0).box(.03, .06, .14, iron, .275, .44, 0).build();
const ring = () => new Kit().box(.09, 1.25, .09, white, 0, .62, 0).box(.05, .62, .5, red, .07, 1.2, 0).torus(.2, .05, cap, .13, 1.2, 0, 0, Math.PI / 2, Math.PI * 2, 14).build();
// a metre of edge, stretched to length: a timber wale at the top and the float below it
const edge = () => new Kit().box(1, .17, .13, wood, 0, -.095, .045).box(1, .8, .12, float, 0, -.58, .0).build();
// the rail along the edge: a timber on blocks, two hands high, to tie up to and to stop a foot
const RAIL = 2.4, rail = () => { const k = new Kit().box(RAIL - .02, .1, .11, wood, 0, .11, -.09); for (const x of [-.85, .85]) k.box(.24, .07, .1, wood, x, .03, -.09); return k.build(); };
// a rope of one metre that hangs through by one metre, stretched to its place
const line = () => new Kit().tube(Array.from({ length: 7 }, (_, i) => [i / 6, -4 * (i / 6) * (1 - i / 6), 0]), .014, rope, 9, 5).build();
const ROPES = ['#e8e6dc', '#e8e6dc', '#c9b98f', '#24406e', '#1d1f22'].map((c) => { const { r, g, b } = new Color(c); return [r, g, b, 1]; });
// Where people step over the edge there is no rail: gangways and ferry stops add theirs, [east, north, metres around it]
export const BOARDING = [];
const any = (x, y, k) => { const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.7) * 43758.5453; return v - Math.floor(v); };
// each marina has its own ways: [timber piles, rails] for a place
export const style = (x, y) => { const a = Math.floor(x / 190), b = Math.floor(y / 190); return [any(a, b, 1) < .7, any(a, b, 2) < .6]; };
// Timber: the grain runs along it, dry cracks, joints between long boards, silver where the sun gets to it, dark and green where the water does
const GRAIN = `if (abs(vKit.x - .94) < .015) {
  bool up_ = vKit.x > .94; vec2 g_ = up_ ? vec2(vOwn.y, atan(vOwn.z, vOwn.x) * .17) : vec2(vOwn.x, vOwn.y + vOwn.z); g_ += vOwn.w * vec2(37., 11.); float a_ = exp(-length(vW - cameraPosition) * .07), wet_ = vOwn.y + .6;
  float s_ = vnoise(g_ * vec2(1.6, 58.)) * .6 + vnoise(g_ * vec2(.7, 21.)) * .4, k_ = smoothstep(.70, .84, vnoise(g_ * vec2(2.3, 83.))); diffuseColor.rgb *= mix(.8, 1.2, h11(floor(g_.x / 3.6) + vOwn.w * 91.)) * mix(1., mix(.62, 1.34, s_) * (1. - .6 * k_), a_);
  if (!up_) diffuseColor.rgb *= 1. - .7 * a_ * (1. - smoothstep(.004, .012, abs(fract(g_.x / 3.6) - .5) * 3.6)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.27, .25, .225) * mix(.75, 1.2, s_), up_ ? smoothstep(1.3, 2.4, vOwn.y + (vnoise(g_ * vec2(.8, 9.)) - .5)) * .65 : .35 * smoothstep(.3, .9, N.y));
  if (up_) { float m_ = wet_ + (vnoise(g_ * vec2(2., 14.)) - .5) * .35; diffuseColor.rgb *= mix(.28, 1., smoothstep(.15, 1.1, m_)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.045, .06, .018), .6 * smoothstep(.45, .1, m_)); rough_ = mix(.5, rough_, smoothstep(.1, .6, m_)); }
}`;
const stuff = () => kitMaterial({ key: 'marina', finish: GRAIN, vPars: 'varying vec4 vOwn;', vMain: 'vOwn = vec4(position, 0.);\n#ifdef USE_INSTANCING\nvOwn.x *= length(instanceMatrix[0].xyz); vOwn.w = fract(dot(instanceMatrix[3].xz, vec2(.317, .713)));\n#endif', patch: { fPars: 'varying vec4 vKit; varying vec3 vTone; varying vec4 vOwn;' } });
const KINDS = [[pile, 420, 60, 900], [cleat, 48, 0, 700], [post, 170, 45, 420], [box, 170, 45, 420], [ring, 150, 40, 160], [timber, 420, 60, 900]];       // model, how far it is drawn, how far it casts a shadow, the most at once
const EDGE = 150, PITCH = 4, RAILS = 95, TIED = 55, OLD = 5;      // m: edges, how far cleats are apart, rails, ropes; and the kind of a timber pile

// where the shore has been raised over the edge of a dock, nothing of the dock shows
export const dry = (list, terrain, sea) => { const out = []; for (let i = 0; i < list.length; i += 4) if (terrain.ground(list[i], list[i + 1]) < sea + TOP - .1) out.push(...list.subarray(i, i + 4)); return new Float32Array(out); };

export class Marina {
  constructor(scene, d, man, terrain) {
    const n = d.fk.length, at = points(d.fxy), f = []; for (let i = 0; i < n; i++) { f[i * 4] = at[i * 2] / 50; f[i * 4 + 1] = at[i * 2 + 1] / 50; f[i * 4 + 2] = d.fa[i] / 256 * Math.PI * 2; f[i * 4 + 3] = d.fk[i] || (style(f[i * 4], f[i * 4 + 1])[0] ? OLD : 0); }
    this.f = dry(Float32Array.from(f), terrain, man.seaLevel); this.t = terrain; this.sea = man.seaLevel; this.version = -1; this.z = man.seaLevel + TOP; this.at = [1e9, 0]; this.reach = 1; this.ropes = []; this.tied = null; const mat = stuff(); this.pools = KINDS.map(([make, , , most]) => new Pool(scene, make(), mat, most)); this.edges = new Pool(scene, edge(), mat, 4200, { cast: false }); this.rails = new Pool(scene, rail(), mat, 1500, { cast: false }); this.lines = new Pool(scene, line(), mat, 420, { cast: false });
  }
  // the edges of a tile's docks, along every straight stretch cleats, a hand in from the edge, and the pieces of the rail
  edging(docks) {
    const e = dry(docks, this.t, this.sea), c = [], r = [], f = this.f, near = (x, y) => { for (let i = 0; i < f.length; i += 4) if (Math.abs(f[i] - x) < 1.5 && Math.abs(f[i + 1] - y) < 1.5 && f[i + 3] % OLD) return true; return BOARDING.some(([u, v, d]) => Math.hypot(u - x, v - y) < d + RAIL / 2); };
    for (let i = 0; i < e.length; i += 4) {
      const [x, y, t, L] = e.subarray(i, i + 4), p = Math.cos(t), s = Math.sin(t); for (let q = Math.max(L > 1.6 ? 1 : 0, Math.floor((L - 1) / PITCH)), k = 0; k < q; k++) { const u = (k - (q - 1) / 2) * PITCH; c.push(x + p * u - s * .16, y + s * u + p * .16, t - Math.PI / 2, 1); }
      if (!style(x, y)[1] || L < 1.6) continue; const n = Math.max(1, Math.round((L - .3) / RAIL)), l = (L - .3) / n; for (let k = 0; k < n; k++) { const u = (k - (n - 1) / 2) * l; if (!near(x + p * u, y + s * u)) r.push(x + p * u, y + s * u, t, l / RAIL); }
    }
    return { e, c: Float32Array.from(c), r: Float32Array.from(r), open: BOARDING.length };
  }
  update(x, y, city) {
    if (Math.hypot(x - this.at[0], y - this.at[1]) < 9 && this.version === city.version) return; this.at = [x, y]; this.version = city.version; const { z, reach } = this; for (const p of [...this.pools, this.edges, this.rails]) p.begin(); this.ties = []; this.tied = null;
    const stand = (f) => { for (let i = 0; i < f.length; i += 4) { const dx = Math.abs(f[i] - x), dy = Math.abs(f[i + 1] - y), k = f[i + 3], far = KINDS[k][1] * reach; if (dx > far || dy > far) continue; const d = Math.hypot(dx, dy); if (d < far) this.pools[k].put(f[i], f[i + 1], z, f[i + 2], 1, 1, 1, WHITE, 0, d < KINDS[k][2]); } }; stand(this.f);
    for (const t of city.near(x, y, EDGE * reach)) {
      if (!t.docks) continue; if (t.edging?.open !== BOARDING.length) t.edging = this.edging(t.docks); const { e, c, r } = t.edging, far = RAILS * reach; this.ties.push([c, e]);
      for (let i = 0; i < c.length; i += 4) if (!style(c[i], c[i + 1])[1]) stand(c.subarray(i, i + 4));
      for (let i = 0; i < r.length; i += 4) { const d = Math.hypot(r[i] - x, r[i + 1] - y); if (d < far) this.rails.put(r[i], r[i + 1], z, r[i + 2], r[i + 3], Math.min(1, (far - d) / 20), 1, WHITE, 0, false); }
      for (let i = 0; i < e.length; i += 4) { const far = EDGE * reach + e[i + 3] / 2, dx = Math.abs(e[i] - x), dy = Math.abs(e[i + 1] - y); if (dx < far && dy < far && dx * dx + dy * dy < far * far) this.edges.put(e[i], e[i + 1], z, e[i + 2], e[i + 3], 1, 1, WHITE, 0, false); }
    }
    for (const p of [...this.pools, this.edges, this.rails]) p.end();
  }
  // Ropes from the cleats of the boats close by to the dock they lie at: one from every corner that reaches it, and on longer boats one
  // that runs back along the side. They follow the boats as these ride on the water. Every frame, after Fleet.sway
  tie(fleet) {
    const { ropes, lines } = this; if (this.tied !== fleet.at && this.ties && fleet.near) { this.tied = fleet.at; ropes.length = 0; for (const l of fleet.live) if (ropes.length < lines.cap - 6) this.rope(fleet, l); }
    lines.begin(); const m = lines.m.instanceMatrix.array;
    for (const r of ropes) {
      const e = r.l.pool.m.instanceMatrix.array, o = r.l.o, x = e[o] * r.x + e[o + 4] * r.y + e[o + 8] * r.z + e[o + 12], y = e[o + 1] * r.x + e[o + 5] * r.y + e[o + 9] * r.z + e[o + 13], z = e[o + 2] * r.x + e[o + 6] * r.y + e[o + 10] * r.z + e[o + 14], u = r.u - x, v = r.v - y, w = r.w - z, d = Math.hypot(u, w) || 1, q = lines.n * 16;
      if (!lines.put(0, 0, 0, 0, 1, 1, 1, r.tone, 0, false)) break; m[q] = u; m[q + 1] = v; m[q + 2] = w; m[q + 4] = 0; m[q + 5] = r.sag; m[q + 6] = 0; m[q + 8] = -w / d; m[q + 9] = 0; m[q + 10] = u / d; m[q + 12] = x; m[q + 13] = y; m[q + 14] = z;
    }
    lines.end();
  }
  rope(fleet, l) {
    const { b, loose, ties, model } = fleet, i = l.i, x = b[i], y = b[i + 1], L = b[i + 3], B = b[i + 4], cleats = ties[model[i / 6]]; if (!cleats || loose[i / 6] || Math.hypot(x - this.at[0], y - this.at[1]) > TIED * this.reach) return;
    const tone = ROPES[Math.floor(l.seed * ROPES.length)], put = (c, side, [u, v]) => { const [X, Y, Z] = c, len = Math.hypot(u[0] - X * l.sx, u[1] - side * Z * l.sz); this.ropes.push({ l, x: X, y: Y, z: side * Z, u: v[0], v: this.z + .1, w: -v[1], sag: .05 + len * .035, tone }); };
    // cleats around this boat, on the edges that face it, as metres ahead of its middle and to its right
    const near = [], sides = []; for (const [, e] of this.ties) for (let k = 0; k < e.length; k += 4) if (Math.hypot(e[k] - x, e[k + 1] - y) < L + e[k + 3] / 2) sides.push(e.subarray(k, k + 4));
    // a rope does not run across a dock to its other side
    const over = (c, side, to) => { const [X, , Z] = c, u = X * l.sx, v = side * Z * l.sz, ax = x + l.c * u + l.s * v, ay = y + l.s * u - l.c * v, d = Math.hypot(to[0] - ax, to[1] - ay), bx = to[0] - (to[0] - ax) / d * .3, by = to[1] - (to[1] - ay) / d * .3; let n = 0; for (const [ex, ey, t, len] of sides) { const p = Math.cos(t), s = Math.sin(t), f = (ax - ex) * -s + (ay - ey) * p, g = (bx - ex) * -s + (by - ey) * p; if (f * g >= 0) continue; const k = f / (f - g), q = (ax + (bx - ax) * k - ex) * p + (ay + (by - ay) * k - ey) * s; if (Math.abs(q) < len / 2) n++; } return n > 1; };
    for (const [c] of this.ties) for (let k = 0; k < c.length; k += 4) { const dx = c[k] - x, dy = c[k + 1] - y; if (Math.abs(dx) + Math.abs(dy) > L + 6 || dx * Math.cos(c[k + 2]) + dy * Math.sin(c[k + 2]) > 0) continue; const u = dx * l.c + dy * l.s, v = dx * l.s - dy * l.c; if (Math.abs(v) < B / 2 + 2.6 && Math.abs(u) < L / 2 + 3 && (Math.abs(v) > B / 2 - .1 || Math.abs(u) > L / 2)) near.push([[u, v], [c[k], c[k + 1]]]); }
    cleats.forEach((c, end) => { for (const side of [1, -1]) {
      let best = null, gap = 3.4, back = null, off = 1e9; const X = c[0] * l.sx, Z = side * c[2] * l.sz; for (const n of near) { const [u, v] = n[0], d = Math.hypot(u - X, v - Z); if (v * side < Math.abs(Z) * .7 || d > L * .62 && d > 4.2 || over(c, side, n[1])) continue; const g = Math.abs(d - 1.3); if (g < gap && d < 4.2) { gap = g; best = n; } if (Math.abs(v) > B / 2 - .1 && Math.abs(u) < off && d < L * .62 && d > 2.4) { off = Math.abs(u); back = n; } }
      if (best) put(c, side, best); if (back && back !== best && L > 8) put(c, side, back);
    } });
  }
  each(kind, fn) { for (let i = 0; i < this.f.length; i += 4) if (this.f[i + 3] === kind) fn(this.f[i], this.f[i + 1], this.f[i + 2]); }
  // the lamps on the power posts, for the light on the docks and the water at night
  lights() { const l = []; this.each(2, (x, y) => l.push({ x, y, z: this.z + .87, h: .87, reach: 5, power: .3, glow: false })); return l; }
  // posts, boxes and life rings stop whoever walks into them
  walls() { const w = []; for (const [k, a, b, h] of [[2, .1, .1, .95], [3, .25, .52, .52], [4, .06, .22, 1.4]]) this.each(k, (x, y, t) => { const c = Math.cos(t), s = Math.sin(t), P = [[a, b], [-a, b], [-a, -b], [a, -b]].map(([u, v]) => [x + c * u - s * v, y + s * u + c * v]); P.forEach((p, i) => { const q = P[(i + 1) % 4]; w.push(...p, ...q, this.z + h, this.z - .3); }); }); return new Float32Array(w); }
}
