// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Swimming pools: clear water over a pale painted bottom that gets deeper, with the dark lines of the lanes, bent through the
// surface and under a moving net of light. Mirrors and ripples are those of the lakes, see water.js. Knows nothing about any one city.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { Site } from './site.js';
import { sight, waterMaterial } from './water.js';

let MAT;
// every pool that was filled: outline, height of its water, the box around it. For whoever wants to swim
export const pools = [];
// `pool` of a corner: metres of water below it, metres along the lanes, metres across them, metres to the pool's edge
function material() {
  if (MAT) return MAT; const m = waterMaterial('lake'), put = (key, a, b) => { if (!(typeof a === 'string' ? m[key].includes(a) : a.test(m[key]))) throw new Error(`pool.js: water.js has changed, ${a} is gone`); m[key] = m[key].replace(a, b); };      // the build takes spaces out of shaders
  put('vertexShader', 'varying vec3 vW;', 'varying vec3 vW; varying vec4 vPool; attribute vec4 pool;'); put('vertexShader', 'void main(){', 'void main(){ vPool = pool;');
  put('fragmentShader', 'varying vec3 vW;', 'varying vec3 vW; varying vec4 vPool; uniform vec3 uLanes;');
  put('fragmentShader', /float calm_ ?= ?/, `{ // what lies below: the eye's ray runs flatter outside than in the water
    float down = max(vPool.x, .05), way = down * (1. + 1. / sqrt(1. - .56 * (1. - v.y * v.y))), near = 1. - smoothstep(18., 70., dist); vec2 h = vec2(v.x, v.z) * .75 / sqrt(1. - .56 * (1. - v.y * v.y)), off = h * down + g * down * .45, b = p + off;
    // the same step in the pool's own directions, from how they change across the picture
    vec2 ex = dFdx(p), ey = dFdy(p); float det = ex.x * ey.y - ex.y * ey.x; vec2 st = abs(det) > 1e-12 ? vec2(off.x * ey.y - off.y * ey.x, ex.x * off.y - ex.y * off.x) / det : vec2(0.); vec2 q = vPool.yz + dFdx(vPool.yz) * st.x + dFdy(vPool.yz) * st.y;
    vec3 bed = mix(vec3(.42, .62, .60), vec3(.17, .53, .62), smoothstep(.2, 1.7, vPool.x)) * mix(.90, 1.05, vnoise(b * .35)) * (1. - .10 * near * smoothstep(.45, .5, abs(fract(b.x / 4.) - .5)) );
    float w = fwidth(vPool.z) * .7 + .02, lane = uLanes.x > 0. ? abs(fract(q.y / uLanes.x) - .5) * uLanes.x : 9., in_ = step(0., q.y) * step(q.y, uLanes.x * uLanes.y) * smoothstep(1.7, 1.8, q.x) * smoothstep(uLanes.z - 1.7, uLanes.z - 1.8, q.x), T = step(lane, .5) * max(step(abs(q.x - 1.9), .13), step(abs(q.x - uLanes.z + 1.9), .13));
    bed = mix(bed, vec3(.02, .07, .16), max((1. - smoothstep(.12, .12 + w, lane)) * min(1., .3 / w) * in_, T * step(0., q.y) * step(q.y, uLanes.x * uLanes.y)) * .9);
    float net = near > 0. ? 1. - abs(vnoise(b * 2.1 + uTime * .31) + vnoise(b.yx * 2.7 - uTime * .26) - 1.) * 2.4 : 0.; vec3 sun = uHorizon * .9 + uSunCol * .3 * mix(.35, 1., cs) * max(uSun.y, 0.);
    bed *= 1. + near * max(net, 0.) * net * .95 * cs * max(uSun.y, 0.) * (1. - uCover) * smoothstep(.02, .3, down); bed *= mix(.72, 1., smoothstep(0., .5, vPool.w));
    deep = mix(vec3(.035, .30, .36) * sun, bed * sun, exp(-way * vec3(.42, .085, .060))) * (1. - uNight * .75) + uNight * vec3(.0021, .0026, .0034);
    if (uNight > .05) { vec3 shine_; deep += bed * lampLight(vW, vec3(0., 1., 0.), v, 1., shine_) * exp(-way * vec3(.42, .085, .060)) * .4; } }      // lamps beside the pool reach its floor
        float calm_ = `);
  m.uniforms = Object.assign(Object.create(Object.getPrototypeOf(m.uniforms)), m.uniforms, { uLanes: { value: new THREE.Vector3() } }); return MAT = m;
}

// The water of a pool: outline [x, y], height z of the surface, depth(x, y) in metres. lanes: { from: [x, y], to: [x, y], width, n } runs
// along the first lane's edge, with the other lanes to the left of it. Cut into squares so that the bottom can slope.
export function poolWater(poly, z, depth, lanes = null, cell = 3) {
  const X = poly.map((p) => p[0]), Y = poly.map((p) => p[1]); pools.push({ poly, z, b: [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)] }); const x0 = Math.min(...X), y0 = Math.min(...Y), pos = [], data = [], idx = [], known = new Map(), L = lanes ? Math.hypot(lanes.to[0] - lanes.from[0], lanes.to[1] - lanes.from[1]) : 1, u = lanes ? [(lanes.to[0] - lanes.from[0]) / L, (lanes.to[1] - lanes.from[1]) / L] : [1, 0];
  const edge = (x, y) => { let d = 1e9; poly.forEach(([ax, ay], i) => { const [bx, by] = poly[(i + 1) % poly.length], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(x - ax - dx * t, y - ay - dy * t)); }); return d; };
  const dot = ([x, y]) => { const k = `${Math.round(x * 500)},${Math.round(y * 500)}`; let i = known.get(k); if (i === undefined) { known.set(k, i = pos.length / 3); pos.push(x, z, -y); const a = lanes ? x - lanes.from[0] : 0, b = lanes ? y - lanes.from[1] : 0; data.push(depth(x, y), a * u[0] + b * u[1], b * u[0] - a * u[1], edge(x, y)); } return i; };
  const cut = (p, k, v, s) => { const o = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length], da = (a[k] - v) * s, db = (b[k] - v) * s; if (da >= 0) o.push(a); if (da * db < 0) { const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); return o; };
  for (let x = x0; x < Math.max(...X); x += cell) { const row = cut(cut(poly, 0, x, 1), 0, x + cell, -1); for (let y = y0; y < Math.max(...Y); y += cell) {
    const p = cut(cut(row, 1, y, 1), 1, y + cell, -1); if (p.length < 3) continue; for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(p.map((q) => new THREE.Vector2(...q)), [])) { const w = (p[b][0] - p[a][0]) * (p[c][1] - p[a][1]) - (p[b][1] - p[a][1]) * (p[c][0] - p[a][0]); if (Math.abs(w) > 1e-5) idx.push(...(w > 0 ? [a, b, c] : [a, c, b]).map((i) => dot(p[i]))); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('pool', new THREE.Float32BufferAttribute(data, 4)); g.setIndex(idx);
  const m = new THREE.Mesh(g, material()); m.userData.pool = true; const k = new THREE.Vector3(lanes?.width || 0, lanes?.n || 0, L); m.onBeforeRender = () => { const q = MAT.uniforms.uLanes.value; if (!q.equals(k)) { q.copy(k); MAT.uniformsNeedUpdate = true; } }; return sight.ask(m);
}

// What stands there only from the first to the last day of a season, [month, day], and what takes its place for the rest of the year.
// Both are small things, drawn up to 600 m from their middle.
export function season(s, from, to, summer, winter = null) {
  const day = ([m, d]) => (Date.UTC(2026, m - 1, d) - Date.UTC(2026, 0, 0)) / 864e5, a = day(from), b = day(to), [on, off] = [summer, winter].map((make) => { if (!make) return null; const d = new Site(s.terrain); make(d); const g = d.finish(); s.extra.push(g); return g; }), middle = new THREE.Box3().setFromObject(on || off).getCenter(new THREE.Vector3());
  if (off) off.visible = false; s.moving.push((dt, w) => { const open = w.day === undefined || w.day >= a && w.day <= b, near = w.x === undefined || Math.hypot(w.x - middle.x, w.y + middle.z) < 600; if (on) on.visible = open && near; if (off) off.visible = !open && near; });
}
// An outline moved outwards by d metres, with the same number of corners
export function outset(poly, d) {
  const turn = Math.sign(poly.reduce((n, [x, y], i) => { const [u, v] = poly[(i + 1) % poly.length]; return n + x * v - u * y; }, 0)), dir = poly.map(([x, y], i) => { const [u, v] = poly[(i + 1) % poly.length], l = Math.hypot(u - x, v - y) || 1; return [(v - y) / l * turn, (x - u) / l * turn]; });
  return poly.map(([x, y], i) => { const a = dir[(i + poly.length - 1) % poly.length], b = dir[i], k = d / Math.max(.45, 1 + a[0] * b[0] + a[1] * b[1]); return [x + (a[0] + b[0]) * k, y + (a[1] + b[1]) * k]; });
}
