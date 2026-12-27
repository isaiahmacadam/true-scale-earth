// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The mountains behind the city, from the data of pipeline/20_mountains.py: true ridge lines, forest, bare rock, snow by date, ski
// runs with their lamps, and the shadows that the mountains throw on each other. Fetched after the start. All of it goes into the
// one piece of far land that far.js already draws, so it adds no draw call.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { U, patch } from '../core/shared.js';
import { fit } from './far.js';

const STEEP = 3, TREE = [60, 120, 180], PAINT = 255;      // the steepest slope the picture can hold; what a corner is: left, right and tip of a tree, or something painted white
const breath = () => new Promise((go) => setTimeout(go));      // lets the game draw a picture in between
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// the two snow lines on a day of the year, in the open and in the woods, from the list in cities/<city>/mountains.json
export function snowOn(lines, day) {
  const d = ((day % 365) + 365) % 365; let a = lines.at(-1), b = lines[0]; a = [a[0] - 365, a[1], a[2]]; for (const l of lines) { if (l[0] > d) { b = l; break; } a = l; b = [lines[0][0] + 365, lines[0][1], lines[0][2]]; }
  const t = (d - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
export const lampsOn = (l, day, hour) => !!l && (l.days[0] > l.days[1] ? day >= l.days[0] || day <= l.days[1] : day >= l.days[0] && day <= l.days[1]) && hour > 12 && hour < l.until;

// the heights of the file in half metres, and how high the land is anywhere between them, in metres
export function relief({ z, meta: { w, h, step, area: [x0, y0] } }) {
  const H = new Int16Array(w * h), sum = new Int32Array(w);
  for (let j = 0, k = 0; j < h; j++) for (let i = 0, a = 0; i < w; i++, k++) { a += z[k]; sum[i] += a; H[k] = sum[i]; }
  const at = (x, y) => { const a = clamp((x - x0) / step, 0, w - 1.001), b = clamp((y - y0) / step, 0, h - 1.001), i = a | 0, j = b | 0, k = j * w + i, u = a - i, v = b - j; return ((H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + w] * (1 - u) + H[k + w + 1] * u) * v) / 2; };
  return { H, at };
}

// What the material looks things up in: slope to the east and north, share of trees, kind of ground. A dot every 20 m, 40 m on a phone.
function picture(d, H, small) {
  const { w, h, step } = d.meta, k = small ? 2 : 1, W = Math.floor((w - 1) / k) + 1, L = Math.floor((h - 1) / k) + 1, out = new Uint8Array(W * L * 4), half = (w + 1) >> 1, code = (s2, s = s2 / 2) => Math.round(128 + 127 * Math.sign(s) * Math.sqrt(Math.min(1, Math.abs(s) / STEEP)));
  for (let j = 0, o = 0; j < L; j++) for (let i = 0; i < W; i++, o += 4) {
    const x = i * k, y = j * k, a = Math.max(0, x - 1), b = Math.min(w - 1, x + 1), c = Math.max(0, y - 1), e = Math.min(h - 1, y + 1), n = d.tree[y * half + (x >> 1)];
    out[o] = code((H[y * w + b] - H[y * w + a]) / (b - a) / step); out[o + 1] = code((H[e * w + x] - H[c * w + x]) / (e - c) / step); out[o + 2] = (x & 1 ? n >> 4 : n & 15) * 17; out[o + 3] = d.kind[y * w + x];
  }
  const t = new THREE.DataTexture(out, W, L, THREE.RGBAFormat); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = small ? 2 : 4; t.needsUpdate = true;
  t.onUpdate = () => { t.image = { width: W, height: L, data: null }; t.onUpdate = null; }; return t;      // from then on only the graphics card holds it
}

// How open each corner is: a gully gets less light from the sky than a ridge
function opening(d, relief, wide = 8) {
  const { w, h } = d.meta, W = Math.ceil(w / wide), L = Math.ceil(h / wide), s = new Float32Array(W * L), n = new Uint16Array(W * L); for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) { const q = (j / wide | 0) * W + (i / wide | 0); s[q] += relief.H[k] / 2; n[q]++; } for (let i = 0; i < s.length; i++) s[i] /= n[i];
  return (i, j) => { let a = 0, c = 0; const x = i / wide - .5, y = j / wide - .5; for (let v = Math.floor(y) - 1; v <= Math.floor(y) + 2; v++) for (let u = Math.floor(x) - 1; u <= Math.floor(x) + 2; u++) if (u >= 0 && v >= 0 && u < W && v < L) { const g = Math.exp(-((u - x) ** 2 + (v - y) ** 2) / 1.6); a += g * s[v * W + u]; c += g; } return clamp(.62 + (relief.H[j * w + i] / 2 - a / c) / 130, 0, 1); };
}

// Where the sun is hidden behind a mountain, corner by corner. A little at a time while the sun moves on, all at once when it jumps.
export class Shadows {
  constructor(relief, area, pos, marks, from, to) { Object.assign(this, { relief, area, pos, marks, from, to }); this.next = new Uint8Array(to - from); this.sun = new THREE.Vector3(); this.aim = new THREE.Vector3(); this.at = -1; }
  lit(x, y, z, s) {
    if (s.y < -.03) return 255; const flat = Math.hypot(s.x, s.z), ux = s.x / flat, uy = -s.z / flat, rise = s.y / flat, [x0, y0, x1, y1] = this.area; let least = 1;
    for (let r = 60, step = 45; r < 14000; r += step, step *= 1.16) { const X = x + ux * r, Y = y + uy * r; if (X < x0 || X > x1 || Y < y0 || Y > y1) break; const over = z + 8 + rise * r; if (over > 2100) break; least = Math.min(least, .5 + (over - this.relief.at(X, Y)) / (r * .022 + 14)); if (least <= 0) return 0; }
    return Math.round(255 * smooth(0, 1, least));
  }
  run(from, to) { const { pos, aim } = this; for (let i = from; i < to; i++) this.next[i - this.from] = this.lit(pos[i * 3], -pos[i * 3 + 2], pos[i * 3 + 1], aim); }
  show() { const m = this.marks.array; for (let i = this.from; i < this.to; i++) m[i * 4 + 1] = this.next[i - this.from]; this.sun.copy(this.aim); this.at = -1; this.marks.needsUpdate = true; }
  update(sun) {
    const off = sun.distanceTo(this.sun);
    if (off > .06) { this.aim.copy(sun); this.run(this.from, this.to); this.show(); }
    else if (this.at >= 0) { const to = Math.min(this.to, this.at + 3000); this.run(this.at, to); this.at = to; if (to === this.to) this.show(); }
    else if (off > .008) { this.aim.copy(sun); this.at = this.from; }
  }
}

// The triangles in order around the middle of the city, from the south by the west, the north and the east. Whatever a camera sees
// is then one stretch of the list, and only that is drawn. The first quarter stands there twice, for a look across the south.
const PARTS = 48, RINGS = 5, AGAIN = 12;
export class Around {
  constructor(idx, pos) {
    const n = idx.length / 3, part = new Uint8Array(n), begin = new Uint32Array(PARTS + 1), low = new Float32Array(PARTS * RINGS * 6).fill(1e9); this.boxes = Array.from({ length: PARTS }, () => []);
    for (let t = 0; t < n; t++) {
      let x = 0, z = 0; for (let e = 0; e < 3; e++) { x += pos[idx[t * 3 + e] * 3] / 3; z += pos[idx[t * 3 + e] * 3 + 2] / 3; }
      const k = part[t] = Math.min(PARTS - 1, (Math.atan2(-x, z) / (Math.PI * 2) + 1) % 1 * PARTS | 0), b = (k * RINGS + Math.min(RINGS - 1, Math.log2(1 + Math.hypot(x, z) / 3000) | 0)) * 6; begin[k + 1]++;
      for (let e = 0; e < 3; e++) for (let a = 0; a < 3; a++) { const v = pos[idx[t * 3 + e] * 3 + a]; low[b + a] = Math.min(low[b + a], v); low[b + 3 + a] = Math.min(low[b + 3 + a], -v); }
    }
    for (let k = 0; k < PARTS; k++) { begin[k + 1] += begin[k]; for (let r = 0; r < RINGS; r++) { const b = (k * RINGS + r) * 6; if (low[b] < 1e9) this.boxes[k].push(new THREE.Box3(new THREE.Vector3(low[b] - 9, low[b + 1] - 80, low[b + 2] - 9), new THREE.Vector3(9 - low[b + 3], 40 - low[b + 4], 9 - low[b + 5]))); } }      // room for the tips of the trees and for the round earth
    const next = begin.slice(), out = this.index = new (pos.length > 65536 * 3 ? Uint32Array : Uint16Array)((n + begin[AGAIN]) * 3); for (let t = 0; t < n; t++) { const o = next[part[t]]++ * 3; out[o] = idx[t * 3]; out[o + 1] = idx[t * 3 + 1]; out[o + 2] = idx[t * 3 + 2]; }
    out.copyWithin(n * 3, 0, begin[AGAIN] * 3); this.begin = begin; this.frustum = new THREE.Frustum(); this.view = new THREE.Matrix4();
  }
  // the first number of the list to draw, and how many
  seen(camera) {
    this.frustum.setFromProjectionMatrix(this.view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth); const { begin } = this, on = this.boxes.map((l) => l.some((b) => this.frustum.intersectsBox(b))), all = [0, begin[PARTS] * 3];
    if (!on.includes(true)) return [0, 0]; if (!on.includes(false)) return all; let gap = 0, from = 0;      // it starts after the longest stretch out of sight
    for (let k = 0; k < PARTS; k++) if (!on[k]) { let l = 1; while (!on[(k + l) % PARTS]) l++; if (l > gap) { gap = l; from = (k + l) % PARTS; } }
    const to = from + PARTS - gap, at = (k) => k <= PARTS ? begin[k] : begin[PARTS] + begin[k - PARTS]; return to > PARTS + AGAIN ? all : [at(from) * 3, (at(to) - at(from)) * 3];
  }
}

export function material(tex, { w, h, step, area: [x0, y0] }) {
  const uniforms = { uPeaks: { value: tex }, uPeaksAt: { value: new THREE.Vector4(x0 - step / 2, y0 - step / 2, w * step, h * step) }, uSnow: { value: new THREE.Vector3(2500, 2600, 0) }, uRuns: { value: 0 } };
  const m = patch(new THREE.MeshStandardMaterial({ roughness: 1 }), {
    key: 'peaks', noCityShadow: true, uniforms,
    vPars: 'attribute vec4 town; varying vec4 vMark;', vMain: `vMark = town; float part_ = town.w * 255.;
      if (part_ > 30. && part_ < 200.) {      // a tree: one narrow triangle that faces you
        float dice_ = fract(sin(dot(position.xz, vec2(12.9898, 78.233))) * 43758.5453); vec2 to_ = normalize(cameraPosition.xz - position.xz); transformed += part_ > 150. ? vec3(0., 15. + 15. * dice_, 0.) : vec3(to_.y, 0., -to_.x) * (part_ < 90. ? -1. : 1.) * (4. + 2.5 * dice_); vMark.w = 0.; }
      float off_ = distance(cameraPosition.xz, transformed.xz); transformed.y -= off_ * off_ / 1.48e7 * smoothstep(12000., 18000., off_);      // the earth is round: 25 m at 20 km`,
    fPars: 'varying vec4 vMark; uniform sampler2D uPeaks; uniform vec4 uPeaksAt; uniform vec3 uSnow; uniform float uRuns; vec3 slope_;', fColor: `
      float h = vW.y, far_ = length(vW - cameraPosition), dot_ = far_ * .0011; vec2 p = vW.xz, at_ = (vec2(p.x, -p.y) - uPeaksAt.xy) / uPeaksAt.zw, rim_ = min(at_, 1. - at_) * uPeaksAt.zw; float map_ = smoothstep(20., 420., min(rim_.x, rim_.y));
      vec4 m = texture(uPeaks, at_); vec2 q_ = m.rg * 2.00787 - 1.00394; q_ *= abs(q_) * ${STEEP.toFixed(1)}; vec3 up_ = normalize(vec3(-q_.x, 1., q_.y)); N = normalize(mix(N, up_, map_)); slope_ = N; float steep = length(N.xz) / max(N.y, .15), kind = m.a * 255.;
      // three sizes of unevenness; each goes away before it is smaller than a dot of the screen, so that nothing flickers
      dot_ /= clamp(dot(N, (cameraPosition - vW) / far_), .12, 1.);      // a slope seen at a flat angle shows less of itself
      vec2 sun_ = normalize(uSun.xz + 1e-4); float n1 = vnoise(p * .0024) * .62 + vnoise(p * .0061 + 9.) * .38, k2 = 1. - smoothstep(12., 48., dot_), k3 = 1. - smoothstep(3.5, 10., dot_), n2 = mix(.5, vnoise(p * .021 + 3.), k2), n3 = mix(.5, vnoise(p * .085), k3);
      float wood = mix(smoothstep(1650., 1350., h + n1 * 300.), m.b, map_); wood = mix(wood, smoothstep(.24, .76, wood + (n2 - .5) * .5 + (n3 - .5) * .35), .75);
      float rocky = mix(smoothstep(.35, .9, steep) * smoothstep(900., 1500., h), clamp((kind - 70.) / 130., 0., 1.), map_), lake = map_ * smoothstep(240., 250., kind) * (1. - wood), homes = map_ * smoothstep(210., 220., kind) * smoothstep(244., 236., kind), run = map_ * smoothstep(55., 40., kind) * (1. - wood), lit_ = map_ * smoothstep(22., 9., kind) * (1. - wood);
      rocky *= 1. - homes; rocky = smoothstep(.3, .7, rocky + (n2 - .5) * .5 + (n3 - .5) * .3);
      // conifers are very dark from afar; lighter where alders and young trees grow, in the gullies and lower down
      vec3 forest = mix(vec3(.0125, .0215, .0125), vec3(.0205, .0325, .0150), smoothstep(.35, .75, n1)); forest = mix(forest, vec3(.040, .058, .022), smoothstep(.62, .85, n1 * .55 + n2 * .45) * smoothstep(800., 250., h) * .8); forest *= mix(.50, 1.10, n2 * .55 + n3 * .45);
      vec3 heath = mix(mix(vec3(.036, .050, .024), vec3(.070, .078, .040), n2), vec3(.072, .055, .032), uSnow.z * .75) * mix(.8, 1.2, n3); heath = mix(heath, vec3(.058, .074, .034) * mix(.85, 1.15, n2), run * (1. - uSnow.z * .5));
      float grain = vnoise(vec2(dot(p, vec2(N.z, -N.x)) * .045, h * .012)); vec3 rock = mix(vec3(.105, .102, .098), vec3(.235, .230, .220), mix(.5, grain, k2) * .6 + n3 * .4);
      vec3 c = mix(mix(heath, rock, rocky), forest, wood);
      // houses, streets and gardens, as on the rest of the far land
      float old_ = 1. - map_, sl = 1. - N.y, urban = max(homes * (1. - wood * .6), smoothstep(300., 160., h + n1 * 120.) * smoothstep(.16, .05, sl) * smoothstep(.12, .55, vMark.x + (n2 - .5) * .25) * old_), lane = 0.;
      if (urban > .01) { vec2 blk = p / vec2(95., 62.); lane = max(smoothstep(.43, .49, abs(fract(blk.x) - .5)), smoothstep(.41, .485, abs(fract(blk.y) - .5))) * exp(-far_ * .00022); vec3 t = mix(vec3(.040, .060, .028), vec3(.135, .13, .12), smoothstep(.30, .85, mix(h21(floor(p / vec2(13., 17.))), (n2 - .5) * 1.6 + .5, smoothstep(5., 14., far_ * .0011)) * .55 + n3 * .5)); c = mix(c, mix(t, vec3(.10, .10, .102), lane * .7), urban); }
      // Snow: more on the north side, less where it is steep, and between trees much of it is hidden by their crowns
      float over = h - mix(uSnow.x, uSnow.y, wood) - N.z * 260. + (n1 - .5) * 260. + (n2 - .5) * 130. + run * 60., snow = smoothstep(-190., 190., over); snow *= 1. - .9 * smoothstep(.85, 1.55, steep + (n2 - .5) * .7 + (grain - .5) * .5); snow *= mix(1., .10 + .52 * smoothstep(.28, .72, n3 * .55 + n2 * .45), wood);
      c = mix(c, vec3(.74, .78, .84), snow * (1. - lake * .4)); c = mix(c, vec3(.010, .020, .024), lake * (1. - snow));
      diffuseColor.rgb = c * mix(1., .75, uWet * (1. - snow)); rough_ = mix(1., .12, lake * (1. - snow));
      // crowns shade each other: brighter towards the sun, darker behind
      float bump = (n2 - mix(.5, vnoise((p - sun_ * 16.) * .021 + 3.), k2)) * .6 + (n3 - mix(.5, vnoise((p - sun_ * 5.) * .085), k3)) * .8; sunny *= vMark.y * clamp(1. - bump * mix(.5, 1.7, wood), .25, 1.8); occ = mix(.50, 1., vMark.z) * mix(1., .75, wood); occS = occ * (1. - snow * .5) * mix(.35, .24, lake);
      emi = urban * uNight * vec3(.020, .0125, .0062) * (.12 + 1.5 * lane) * mix(.4, 1.3, n2) + c * lit_ * uRuns * vec3(1.55, 1.42, 1.18);
      if (vMark.w > .9) { diffuseColor.rgb = vec3(.78); emi = vec3(0.); occ = occS = 1.; sunny = 1.; slope_ = normalize(vWN); }`,
    fNormal: 'normal = normalize((viewMatrix * vec4(slope_, 0.)).xyz);',
  });
  m.userData = uniforms; return m;
}

// the wind turbine on the mountain: a tapering tower and three blades
function turbine({ at: [x, y], hub, blade }, z, put) {
  const quad = (a, b, c, d) => { put(a, b, c); put(a, c, d); }, R = [2.1, 1.2], c = (r, k, h) => [x + r * Math.cos(k * Math.PI / 3), y + r * Math.sin(k * Math.PI / 3), z + h]; for (let k = 0; k < 6; k++) quad(c(R[0], k, -3), c(R[0], k + 1, -3), c(R[1], k + 1, hub), c(R[1], k, hub));
  for (let k = 0; k < 3; k++) { const a = .35 + k * Math.PI * 2 / 3, u = [Math.sin(a), Math.cos(a)], v = [u[1], -u[0]], p = (r, s, d = -2.4) => [x + u[0] * r + v[0] * s, y + d, z + hub + u[1] * r + v[1] * s]; for (const f of [1, -1]) quad(p(0, -.9 * f), p(0, .9 * f), p(blade, .3 * f), p(blade, -.3 * f)); }
}

export async function mountains(d, { far, sky, light, phone }) {
  const { area, w, h, step, snow, wind, lights } = d.meta, [x0, y0, x1, y1] = area, { land, blocks } = far, high = relief(d), { H, at } = high, inside = (x, y) => x > x0 && x < x1 && y > y0 && y < y1; await breath();
  const tex = picture(d, H, phone), mat = material(tex, d.meta), look = mat.userData; await breath();
  for (const k of ['px', 'py', 'pz', 'a']) for (let i = 1; i < d[k].length; i++) d[k][i] += d[k][i - 1];
  const open = opening(d, high), n = d.px.length, trees = d.tx.length, white = []; let around; if (wind) turbine(wind, at(...wind.at), (...t) => white.push(...t)); await breath();

  function join() {                                  // the coarse land outside, then the mountains, the trees and the turbine
    const keep = [], old = [], all0 = [land, ...land.children.filter((c) => c.isMesh)]; for (const { geometry: { index: I, attributes: { position: p } } } of all0) {
      const at = new Map(); old.push(at); const from = old.reduce((s, l) => s + l.size, 0), stay = (i) => { if (!at.has(i)) at.set(i, from + at.size); return at.get(i); };
      for (let i = 0; i < I.count; i += 3) { const [a, b, c] = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; if (!inside((p.getX(a) + p.getX(b) + p.getX(c)) / 3, -(p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3)) keep.push(stay(a), stay(b), stay(c)); }
    }
    const m = old.reduce((s, l) => s + l.size, 0), t0 = m + n, v0 = t0 + trees * 3, all = v0 + white.length, pos = new Float32Array(all * 3), nor = new Int8Array(all * 4), mark = new Uint8Array(all * 4), idx = new Uint32Array(keep.length + d.a.length * 3 + trees * 3 + white.length); all0.forEach(({ geometry: { attributes: { position: p, normal: q } } }, k) => { for (const [i, o] of old[k]) { const v = [q.getX(i), q.getY(i), q.getZ(i)], l = Math.hypot(...v) || 1; pos.set([p.getX(i), p.getY(i), p.getZ(i)], o * 3); nor.set(v.map((e) => e / l * 127), o * 4); mark.set([clamp(l * 2 - 1, 0, 1) * 255, 255, 200, 0], o * 4); } });      // the length of a direction says how built-up a corner is, see reach() in far.js
    const slope = (i, j, o) => { const a = Math.max(0, i - 1), b = Math.min(w - 1, i + 1), c = Math.max(0, j - 1), e = Math.min(h - 1, j + 1), u = -(H[j * w + b] - H[j * w + a]) / 2 / (b - a) / step, v = (H[e * w + i] - H[c * w + i]) / 2 / (e - c) / step, l = 127 / Math.hypot(u, v, 1); nor[o * 4] = u * l; nor[o * 4 + 1] = l; nor[o * 4 + 2] = v * l; };
    for (let i = 0, o = m; i < n; i++, o++) { const X = d.px[i], Y = d.py[i], rim = X === 0 || Y === 0 || X === w - 1 || Y === h - 1, z = d.pz[i] / 2; pos.set([x0 + X * step, z < 1 ? Math.min(z, -14) : Math.max(1, z - (rim ? .6 : 0)), -(y0 + Y * step)], o * 3); slope(X, Y, o); mark.set([0, 255, Math.round(open(X, Y) * 255), 0], o * 4); }
    idx.set(keep); let q = keep.length; for (let i = 0; i < d.a.length; i++) { const a = m + d.a[i], b = a + d.b[i], c = b + d.c[i]; idx[q++] = a; idx[q++] = b; idx[q++] = c; }
    for (let i = 0, o = t0; i < trees; i++) { const X = d.tx[i], Y = d.ty[i], a = (i * 7919 % 997 / 997 - .5) * step, b = (i * 6101 % 991 / 991 - .5) * step, x = x0 + X * step + a, y = y0 + Y * step + b, k = Y * ((w + 1) >> 1) + (X >> 1), s = (X & 1 ? d.tree[k] >> 4 : d.tree[k] & 15) / 15, z = at(x, y) + 22 * clamp(s * 1.4 - .4, 0, 1) - 6, u = Math.round(open(X, Y) * 255); for (let e = 0; e < 3; e++, o++) { pos.set([x, z, -y], o * 3); slope(X, Y, o); mark.set([0, 255, u, TREE[e]], o * 4); idx[q++] = o; } }
    for (let i = 0; i < white.length; i += 3) { const [a, b, c] = white.slice(i, i + 3).map(([x, y, z]) => new THREE.Vector3(x, z, -y)), f = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); [a, b, c].forEach((p, e) => { const o = v0 + i + e; p.toArray(pos, o * 3); nor.set([f.x * 127, f.y * 127, f.z * 127], o * 4); mark.set([0, 255, 255, PAINT], o * 4); idx[q++] = o; }); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); const marks = new THREE.BufferAttribute(mark, 4, true); marks.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('town', marks); around = new Around(idx, pos); geo.setIndex(new THREE.BufferAttribute(around.index, 1)); geo.computeBoundingSphere();
    for (const o of all0) { o.geometry.dispose(); if (o !== land) land.remove(o); } land.geometry = geo; land.material = mat; land.frustumCulled = false; return new Shadows(high, area, pos, marks, m, v0);
  }

  // lamps along the runs that have some, as more points of the far street lights
  function lamps() {
    const p = land.children.find((c) => c.isPoints); if (!p || !lights) return () => {}; const A = p.geometry.attributes.position, L = p.geometry.attributes.lamp, spots = []; for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) if (d.kind[k] === 0 && (i * 7 + j * 3) % 5 === 0) spots.push(x0 + i * step, H[k] / 2 + 11, -(y0 + j * step));
    const c = spots.length / 3, pos = new Float32Array(A.array.length + spots.length), lamp = new Uint8Array(L.array.length + c * 4); pos.set(A.array); pos.set(spots, A.array.length); lamp.set(L.array); for (let i = 0; i < c; i++) lamp.set([255, 240, 214, 0], L.array.length + i * 4);
    // houses and street lights stood on the coarse land
    for (let i = 0; i < A.count; i++) if (inside(pos[i * 3], -pos[i * 3 + 2])) pos[i * 3 + 1] = at(pos[i * 3], -pos[i * 3 + 2]) + 8;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('lamp', new THREE.BufferAttribute(lamp, 4, true)); p.geometry.dispose(); p.geometry = g;
    return (on) => { const a = p.geometry.attributes.lamp; for (let i = a.count - c; i < a.count; i++) a.array[i * 4 + 3] = on ? 190 : 0; a.needsUpdate = true; };
  }

  return { material: mat, ready() {
    // the houses move up on to the slopes, and how far their group reaches moves with them, or it would count as out of view
    for (const b of blocks.children) {
      const { fa, fs } = b.geometry.attributes; let moved = false;
      for (let i = 0; i < fa.count; i++) if (inside(fa.getX(i), -fa.getZ(i))) {
        // A longer wall reaches down the slope. Keep its foot at least as low
        // when the ground rises, without adding any of that length to the roof.
        const dm = Math.round(at(fa.getX(i), -fa.getZ(i)) * 10), rank = b.userData.ranks[i];
        const old = blocks.userData.extensions.get(rank) || 0, down = Math.max(old, Math.ceil((dm - fa.getY(i)) / 10));
        if (down > old) { fs.setY(i, fs.getY(i) + down - old); fs.needsUpdate = true; blocks.userData.extensions.set(rank, down); }
        fa.setY(i, dm - down * 10); moved = true;
      }
      if (moved) { fa.needsUpdate = true; fit(b, blocks.userData.middle); }
    }
    const shadows = join(), glow = lamps(), ground = sky.farGround.bind(sky), before = land.onBeforeRender; let day, on;
    sky.farGround = (x, y) => { if (!inside(x, y)) return ground(x, y); const z = at(x, y); return z < 1 ? -10 : z; };
    land.onBeforeRender = (...a) => {
      before.apply(land, a); land.geometry.setDrawRange(...around.seen(a[2])); shadows.update(U.uSun.value); if (light.day !== day) { day = light.day; look.uSnow.value.set(...snowOn(snow, day), day > 200 ? smooth(258, 285, day) : 1 - smooth(125, 160, day)); }
      const now = lampsOn(lights, light.day, light.hour); if (now !== on) glow(on = now); look.uRuns.value = on ? U.uNight.value : 0;
    };
    d = null;      // the file is read, only its heights are needed from here on
  } };
}
