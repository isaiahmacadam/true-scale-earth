// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The lights of a festive season: wound round the trunks and limbs of street trees, along porches, roofs and balconies, and on one tall tree.
// Loaded only on days when they are up, by play/moments.js. Every light of a season is one dot in a single drawing. The list is put
// together anew when you have moved on: all lights close by, and further away fewer that stand for several each. They shine steadily:
// nothing here blinks, see the rule on flashes in life/special.js.
import * as THREE from 'three';
import { FOG, U } from '../core/shared.js';
import { dice, pick, porchLines, roofLines, shown } from '../life/festive.js';
import { read } from './porches.js';
import { GUST } from './drift.js';
import { fir } from './fir.js'; import { clear } from './later.js';
import { FEAST } from './tent.js';

const MOST = 60000, STEP = 9;                            // dots in all, and metres between two lists
const TREE = { bulbs: 300, full: 26, least: 22, far: 900, size: .042 }, HOME = { every: .24, full: 45, least: 5, far: 520, size: .06 }, RAIL = { every: .17, full: 60, least: 5, far: 600, size: .07 }, STRING = { every: .5, full: 60, least: 8, far: 700, size: .08 }, FIR = { bulbs: 3600, full: 90, least: 700, far: 2600, size: .075 };
const FINE = 260;                                        // metres up to which the tall tree has its boughs one by one

let under = null;                                        // the season that colours the sails

const material = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { ...U, uPx: { value: 500 } },
  vertexShader: `attribute vec4 look, root; uniform float uPx, uTime, uNight, uHaze; ${FOG} varying vec3 vC; varying float vPx; ${GUST}
    void main(){ vec3 w = position; if (root.w > 0.) w.xz += lean(root.xy, root.z) * root.w;      // they move with their tree
      float to = root.w < 0. ? smoothstep(-.1, .75, dot(normalize(cameraPosition.xz - w.xz), root.xy)) : 1.;      // on the tall tree a bough hides the lights that sit on its other side
      vec4 p = viewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * p; float d = max(-p.z, .1), px = uPx * look.a * .5 * 3.4 / d; vPx = clamp(px, 1.7, 46.); gl_PointSize = vPx;      // a bulb with the shine around it
      vC = look.rgb * look.rgb * min(1., pow(px / 1.7, 1.25)) * to * mix(.05, 1., uNight) * exp(-d * uHaze * 1.3 - fogOn(cameraPosition, w)) * smoothstep(.15, .6, d); }`,
  fragmentShader: `varying vec3 vC; varying float vPx; void main(){ float d = length(gl_PointCoord - .5) * 2., far = smoothstep(7., 2.5, vPx), k = pow(max(1. - d, 0.), 2.2) * .55, core = smoothstep(.36, .16, d); vec3 c = vC * mix(k + core * 2.2, max(1. - d * d, 0.) * 1.5, far) + dot(vC, vec3(.33)) * core * (1. - far) * .45; gl_FragColor = vec4(c, 1.);
    #include <colorspace_fragment>
  }` });

export class Festive {
  // game: { city, trees, terrain, lamps, streets, porches() }; data: one season from cities/<city>/festive/
  constructor(scene, game, data) {
    const { colours } = data; this.salt = [...data.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7);      // so that two seasons at once don't pick the same homes
   
    Object.assign(this, { scene, game, data }); this.tones = Object.fromEntries(Object.entries(colours).map(([k, l]) => [k, l.map((c) => c.map((v) => Math.round(Math.sqrt(v) * 255)))]));
    const g = this.g = new THREE.BufferGeometry(), dyn = (n, A, norm) => { const a = new THREE.BufferAttribute(new A(MOST * n), n, norm); a.setUsage(THREE.DynamicDrawUsage); return a; };
    g.setAttribute('position', dyn(3, Float32Array)); g.setAttribute('look', dyn(4, Uint8Array, true)); g.setAttribute('root', dyn(4, Float32Array)); g.setDrawRange(0, 0);
    this.m = new THREE.Points(g, material()); this.m.frustumCulled = false; this.m.renderOrder = 5; this.m.onBeforeRender = (r, _, cam) => { this.m.material.uniforms.uPx.value = (r.tall || r.domElement.height) / 2 * cam.projectionMatrix.elements[5]; }; scene.add(this.m);
    this.at = [1e9, 0, 0]; this.done = new Map(); this.lit = []; this.shapes = []; this.houses = null; this.fir = null;
    // strings of lights from one place to another, such as over a lane: heights are above the ground there
    this.strung = (data.strings || []).map((s) => ({ ...this.line(s.between.map(([x, y, h]) => [x, y, game.terrain.ground(x, y) + h]), { ...STRING, every: s.every || STRING.every, size: s.size || STRING.size }, s.colours), sag: s.sag ?? .4 }));
    if (data.tree) this.raise(data.tree);
    if (data.sails) { const [a, b] = data.sails.lights.map((k) => colours[k][0]); FEAST.uFeastA.value.setRGB(...a); FEAST.uFeastB.value.setRGB(...b); FEAST.uFeast.value = 1; under = this; }
  }

  raise(spec) {
    const { terrain, city } = this.game, f = this.fir = fir(terrain, spec, FIR.bulbs); this.scene.add(f.near, f.all); this.keys = city.addWalls(f.walls, `festive-${this.data.id}`, 0);
    const mixed = this.tones[spec.lights], tone = [(i) => mixed[Math.floor(dice(i, 7) * mixed.length)], () => this.tones[spec.star_light][0], () => this.tones[spec.garland][0]], size = [FIR.size, .05, .05], [x, y] = spec.at, order = f.lights.map((_, i) => i).sort((a, b) => dice(a, 9) - dice(b, 9)), first = order.filter((i) => f.lights[i][3]), rest = order.filter((i) => !f.lights[i][3]);
    f.list = [...first, ...rest].map((i) => { const l = f.lights[i]; const long = Math.hypot(l[0] - x, l[1] - y) || 1; return [l[0], l[2], -l[1], ...tone[l[3]](i), size[l[3]], (l[0] - x) / long, (y - l[1]) / long]; }); f.first = first.length; f.x = x; f.y = y; f.lights = null;
    // what falls on the paving around it
    this.light([{ x, y, z: f.z + 8, h: 8, reach: spec.wide * 2.6, power: .42, glow: false }]);
  }
  light(list) { if (list.length) { this.game.lamps.add(list, this.scene); this.lit.push(...list); } }

  // Places on the bark of a tree model where a bulb sits, as [out east, up, out south, up squared]: a tree of the city is one of these,
  // stretched. More of them on the trunk and the thick limbs, none in the thin top.
  template(v) {
    this.models ||= []; if (this.models[v]) return this.models[v]; const [leaf, wood] = this.game.trees.near[v], needles = !this.game.trees.near[v][2], { position: p, normal: q } = (needles ? leaf : wood).g.attributes, I = (needles ? leaf : wood).g.index.array, sum = [], out = new Float32Array(TREE.bulbs * 3); let total = 0;
    for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]], y = (p.getY(a) + p.getY(b) + p.getY(c)) / 3, long = Math.max(Math.hypot(p.getX(a) - p.getX(b), (p.getY(a) - p.getY(b)) * 3, p.getZ(a) - p.getZ(b)), Math.hypot(p.getX(c) - p.getX(b), (p.getY(c) - p.getY(b)) * 3, p.getZ(c) - p.getZ(b))); sum.push(total += y < .06 ? 0 : long * Math.max(0, Math.min(1, (.92 - y) / .3))); }
    for (let k = 0; k < TREE.bulbs; k++) {
      const v0 = dice(k, v, 1) * total; let lo = 0, hi = sum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (sum[m] < v0) lo = m + 1; else hi = m; } let u = dice(k, v, 2), w = dice(k, v, 3); if (u + w > 1) { u = 1 - u; w = 1 - w; } const [a, b, c] = [I[lo * 3], I[lo * 3 + 1], I[lo * 3 + 2]], f = (g, e) => g.getComponent(a, e) + (g.getComponent(b, e) - g.getComponent(a, e)) * u + (g.getComponent(c, e) - g.getComponent(a, e)) * w;
      out.set([f(p, 0) + f(q, 0) * .006, f(p, 1), f(p, 2) + f(q, 2) * .006], k * 3);
    } return this.models[v] = out;
  }

  // what of a tile has lights: trees along the streets that are named, and some balconies
  tile(t) {
    const { trees, streets, city } = this.game, { data } = this, rows = [], rails = [], S = city.man.tile / 2, near = (data.streets || []).filter(({ box: b }) => !b || t.ref.cx + S > b[0] && t.ref.cx - S < b[2] && t.ref.cy + S > b[1] && t.ref.cy - S < b[3]);
    if (near.length) for (let i = 0, o = t.trees; i < o.length; i += 6) {
      const [x, y, z, h, r, k] = o.subarray(i, i + 6); const all = streets.near(x, y, 24).filter((e) => e.s.name && e.d < e.s.half + 8), l = near.find((q) => (!q.box || x > q.box[0] && x < q.box[2] && y > q.box[1] && y < q.box[3]) && all.some((e) => e.s.name === q.street)); if (!l || h < 3 || dice(x, y) > (l.share ?? 1)) continue;
      rows.push({ x, y, z, h, r, spare: k & 64, v: trees.variant(x, y, k, h / r), a: trees.seed(x, y) * 6.283, tone: this.tones[pick(l.colours, dice(x, y, 2))] });
    }
    const b = data.balconies; if (b) for (let i = 0, o = t.balc || []; i < o.length; i += 9) if (o[i + 5] < 2 && dice(o[i], o[i + 1], o[i + 2] + this.salt) < b.share) { const [x, y, z, a, w] = o.subarray(i, i + 5), c = Math.cos(a), s = Math.sin(a), at = (e) => [x + c * 1.55 + s * e, y + s * 1.55 - c * e, z + 1.06]; rails.push(this.line([at(-w / 2 + .05), at(w / 2 - .05)], RAIL, b.colours)); }
    const lamps = rows.map(({ x, y, z, h }) => ({ x, y, z: z + 3, h: 3, reach: Math.min(8, 3 + h * .5), power: .05, glow: false })); this.light(lamps); return { rows, rails };
  }
  line([a, b], kind, colours) { const n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / kind.every)); return { a, b, n, kind, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: a[2], tone: this.tones[pick(colours, dice(a[0], a[1], 5))] }; }
  homes(p) {
    const { homes: b } = this.data, { terrain } = this.game, out = []; if (b) for (let i = 0; i < p.d.kind.length; i++) {
      const h = read(p.d, i); if (dice(h.x, h.y, this.salt) > b.share) continue; const roof = dice(h.x, h.y, 2) < b.roofs ? roofLines(h) : [], lines = roof.length ? [...roof, ...(dice(h.x, h.y, 3) < .4 ? porchLines(h, (x, y) => terrain.ground(x, y)) : [])] : porchLines(h, (x, y) => terrain.ground(x, y)), tone = pick(b.colours, dice(h.x, h.y, 4)); for (const l of lines) out.push(this.line(l, HOME, { [tone]: 1 }));
    } return out;
  }

  // Bulbs that are left out give their light to those that stay
  build(x, y, up) {
    const { position: P, look: L, root: R } = this.g.attributes, p = P.array, l = L.array, r = R.array; let n = 0;
    const dot = (X, Y, Z, c, size, wx = 0, wz = 0, tall = 0, sway = 0) => { if (n >= MOST) return; p[n * 3] = X; p[n * 3 + 1] = Y; p[n * 3 + 2] = Z; l[n * 4] = c[0]; l[n * 4 + 1] = c[1]; l[n * 4 + 2] = c[2]; l[n * 4 + 3] = Math.min(255, size * 510); r[n * 4] = wx; r[n * 4 + 1] = wz; r[n * 4 + 2] = tall; r[n * 4 + 3] = sway; n++; };
    const f = this.fir, q = this.game.trees.reach; if (f) { const d = Math.max(0, Math.hypot(f.x - x, f.y - y, f.z - up) - 8), m = d > FIR.far ? 0 : Math.max(f.first, shown(f.list.length, d, FIR.full, FIR.least)), k = Math.sqrt((f.list.length - f.first) / Math.max(1, m - f.first)); for (let i = 0; i < m; i++) { const e = f.list[i]; if (i < f.first) dot(e[0], e[1], e[2], [e[3], e[4], e[5]], e[6]); else dot(e[0], e[1], e[2], [e[3], e[4], e[5]], e[6] * k, e[7], e[8], 0, -1); } f.near.visible = d < FINE; }
    const strings = (list) => { for (const s of list) { const d = Math.hypot(s.x - x, s.y - y, s.z - up); if (d > s.kind.far * q) continue; const m = shown(s.n, d, s.kind.full, s.kind.least), k = Math.sqrt(s.n / m), i0 = Math.floor(dice(s.x, s.y, 6) * 7); for (let i = 0; i < m; i++) { const t = (i + .5) / m, sag = s.sag ? 4 * s.sag * t * (1 - t) : .03 * Math.sin(t * s.n * .9); dot(s.a[0] + (s.b[0] - s.a[0]) * t, s.a[2] + (s.b[2] - s.a[2]) * t - Math.abs(sag), -s.a[1] - (s.b[1] - s.a[1]) * t, s.tone[(i + i0) % s.tone.length], s.kind.size * k); } } };
    const here = [...this.done].filter(([id]) => this.game.city.tiles.has(id)).map((e) => e[1]); for (const t of here) for (const w of t.rows) {
      if (w.spare && !this.game.trees.every) continue;      // a tree that only finer graphics show
      const d = Math.hypot(w.x - x, w.y - y, w.z - up); if (d > TREE.far * Math.max(.6, q)) continue; const T = this.template(w.v), m = shown(TREE.bulbs, d, TREE.full * Math.max(.6, q), TREE.least), k = Math.sqrt(TREE.bulbs / m), c = Math.cos(w.a), s = Math.sin(w.a), X = w.x, Z = -w.y;
      // from afar a tree is a flat card that hides what lies behind its middle, so its lights come a little towards you
      const far = Math.min(1, Math.max(0, (d - 40) / 30)) * w.r * .55, fx = (x - X) / Math.max(d, 1) * far, fz = (-y - Z) / Math.max(d, 1) * far;
      for (let i = 0; i < m; i++) { const u = T[i * 3] * w.r, v = T[i * 3 + 1], e = T[i * 3 + 2] * w.r; dot(X + c * u + s * e + fx, w.z + v * w.h, Z - s * u + c * e + fz, w.tone[i % w.tone.length], TREE.size * k, X, Z, w.h, v * v); }
    }
    for (const t of here) strings(t.rails); if (this.houses) strings(this.houses); strings(this.strung);
    this.n = n; this.g.setDrawRange(0, n); for (const a of [P, L, R]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } this.m.visible = n > 0;
  }

  // x, y, up: where the camera is
  update(x, y, up) {
    const { city, porches } = this.game; let late = false; for (const t of city.tiles.values()) if (!this.done.has(t.id)) { this.done.set(t.id, this.tile(t)); late = true; }
    if (!this.houses && porches()) { this.houses = this.homes(porches()); late = true; }
    if (late || Math.hypot(x - this.at[0], y - this.at[1], up - this.at[2]) > STEP) { this.at = [x, y, up]; this.build(x, y, up); }
  }
  // the day has changed: everything comes down again, and its light with it
  remove() {
    if (under === this) { FEAST.uFeast.value = 0; under = null; } this.scene.remove(this.m); this.g.dispose(); this.m.material.dispose(); const f = this.fir; if (f) for (const o of [f.near, f.all]) { this.scene.remove(o); clear(o); } if (this.keys) this.game.city.dropWalls(this.keys, `festive-${this.data.id}`);
    if (this.lit.length) this.game.lamps.add(this.lit.map((l) => ({ ...l, power: -l.power })), this.scene);
  }
}
