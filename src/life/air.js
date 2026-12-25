// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Planes in the sky and on the harbour that fly by themselves: airliners on their way to and from the airport, and seaplanes
// that come and go. Where they fly, and how often, belongs to the city: see models/air-traffic.js there.
import * as THREE from 'three';
import { Kit, kitMaterial } from '../world/kit.js';
import { slim } from '../world/slim.js';
import { hitch } from '../world/hitch.js';
import { floatplane } from '../world/craft.js';
import { FOG, U } from '../core/shared.js'; import { pixels } from '../play/aircraft.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const GLIDE = Math.tan(3 * Math.PI / 180);              // the usual slope of an approach: 3 degrees

// A line through points [x, y, z, speed], rounded off and measured along its length. `z` and `speed` may be left out.
export class Way {
  constructor(points, step = 40) {
    const c = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal'), n = points.length - 1, S = this.s = [0], P = this.p = [], V = this.v = []; let last = null;
    for (let i = 0; i < n; i++) { const [a, b] = [points[i], points[i + 1]], m = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = i ? 1 : 0; k <= m; k++) { const t = k / m, q = c.getPoint((i + t) / n); if (last) S.push(S.at(-1) + Math.hypot(q.x - last.x, q.y - last.y)); last = q; P.push([q.x, q.y, a[2] === undefined ? 0 : mix(a[2], b[2], t * t * (3 - 2 * t))]); V.push(a[3] === undefined ? 0 : mix(a[3], b[3], t)); } }
    this.length = S.at(-1);
  }
  at(s, out = {}) {
    const S = this.s; let lo = 0, hi = S.length - 1; s = clamp(s, 0, this.length); while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; } const t = (s - S[lo]) / (S[hi] - S[lo] || 1), a = this.p[lo], b = this.p[hi];
    out.x = mix(a[0], b[0], t); out.y = mix(a[1], b[1], t); out.z = mix(a[2], b[2], t); out.v = mix(this.v[lo], this.v[hi], t); return out;
  }
  // place, heading, climb and the curve of the path at a distance along it
  pose(s, d = 15) { const o = this.at(s), a = this.at(s - d), b = this.at(s + d), l = Math.hypot(o.x - a.x, o.y - a.y), m = Math.hypot(b.x - o.x, b.y - o.y), h = Math.atan2(b.y - a.y, b.x - a.x), turn = l > .1 && m > .1 ? Math.atan2(Math.sin(Math.atan2(b.y - o.y, b.x - o.x) - Math.atan2(o.y - a.y, o.x - a.x)), Math.cos(Math.atan2(b.y - o.y, b.x - o.x) - Math.atan2(o.y - a.y, o.x - a.x))) / ((l + m) / 2) : 0; o.a = h; o.up = Math.atan2(b.z - a.z, l + m || 1); o.turn = turn; return o; }
}

// Height and speed of an airliner: down a steady 3 degrees to the runway, or up from it.
export const landing = (left) => ({ z: 4 + Math.min(2600, left * GLIDE), v: mix(70, 128, clamp(left / 32000, 0, 1)) });
export const leaving = (gone) => { const s = gone - 1900; return s < 0 ? { z: 4, v: mix(12, 80, Math.sqrt(clamp(gone / 1900, 0, 1))) } : { z: 4 + (s < 9000 ? s * .1 : 900 + (s - 9000) * .07) * clamp(s / 900, 0, 1), v: mix(80, 130, clamp(s / 14000, 0, 1)) }; };

// a twin jet for about 180 people, 38 m long with 35 m of wing: our own plain shape
function jet() {
  const k = new Kit(), white = { c: '#eef0f1', r: .35 }, grey = { c: '#b9bec2', r: .4, m: .2 }, dark = { c: '#23282c', r: .4 }, paint = { c: '#ffffff', r: .4, paint: 1 };
  const ring = ([x, y, r]) => Array.from({ length: 13 }, (_, i) => [x, y + Math.sin(i / 6 * Math.PI) * r, Math.cos(i / 6 * Math.PI) * r]); k.loft([[-19, .9, .15], [-15, .6, .95], [-9, .1, 1.85], [-6, 0, 2], [13, 0, 2], [15.8, -.12, 1.7], [17.8, -.4, 1.05], [19, -.6, .12]].map(ring), white, { caps: true });
  const wing = (rows, s) => k.loft(rows.map(([z, x, y, c, t]) => [[x + c * .5, y, z], [x + c * .1, y + t * .6, z], [x - c * .5, y, z], [x + c * .1, y - t * .4, z], [x + c * .5, y, z]]), s, { caps: true });
  for (const s of [1, -1]) { wing([[s * 1.2, 1.5, -1.1, 7.2, .9], [s * 6, -.6, -.7, 4.2, .5], [s * 17, -5.2, .25, 1.5, .18]], grey); wing([[s * 17, -5.2, .25, 1.5, .18], [s * 17.7, -6.3, 2.3, .7, .08]], paint); wing([[s * .4, -15.6, 1.1, 3.6, .35], [s * 6.2, -18.3, 1.5, 1.4, .14]], grey); k.cyl(1.05, .95, 3.6, 12, white, 2.1, -2, s * 5.2, 0, 0, -Math.PI / 2).cyl(.86, .86, .1, 12, dark, 3.95, -2, s * 5.2, 0, 0, -Math.PI / 2); k.box(28, .34, .03, dark, -.5, .55, s * 1.94); }
  k.loft([[-12.2, 1.6, .2], [-15.4, 4.6, .2], [-17.4, 8, .1], [-19.2, 8, .08], [-18.2, 1.4, .1]].map(([x, y, t]) => [[x, 1, -t], [x, y, -t * .6], [x, y, t * .6], [x, 1, t]]), paint, { caps: true }); k.box(1.5, .5, 2.1, dark, 16.3, .55, 0); return k.build();
}
const TAILS = ['#2f7f86', '#8a5a83', '#c99a3a', '#4d6b4a', '#6c7a89', '#b0634a'];   // plain colours, no airline
const LAMPS = [[-5.4, .4, -17.6, 1, .1, .06], [-5.4, .4, 17.6, .1, 1, .25], [-19, 1, 0, 1, 1, 1], [0, -2.2, 0, 1, .12, .08], [6, -1, 0, 1, .96, .86]];   // left red, right green, white at the tail, red below, landing light

// A lamp far away is a small bright point with a faint shine around it, never a disc: `wide` is how wide the shine looks, as a share
// of the distance (the moon is .018), on every screen alike. Close by it is as large as it is, about a metre and a half.
const glint = (geo) => { const px = { value: 900 }, p = new THREE.Points(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPx: px, uHaze: U.uHaze, uFog: U.uFog },
  vertexShader: `${FOG} uniform float uPx, uHaze; attribute vec3 color; attribute float wide; varying vec3 vC; varying float vR; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; float d = max(-p.z, 1.), s = uPx * max(wide, min(1.5 / d, .03)); gl_PointSize = max(s, 4.); vR = gl_PointSize; vC = color * exp(-d * uHaze * .35 - fogOn(cameraPosition, (modelMatrix * vec4(position, 1.)).xyz)); if (max(color.r, color.g) < .004) gl_Position = vec4(2., 2., 2., 1.); }`,
  fragmentShader: `varying vec3 vC; varying float vR; void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; float r = d * vR * .5, c = max(.7, vR * .11), core = exp(-r * r / (c * c)), shine = (1. - d) * (1. - d) * (1. - d); gl_FragColor = vec4(vC * (core * 1.6 + shine * .14), 1.); }` })); p.onBeforeRender = pixels(px); return p; };

export class AirTraffic {
  // plan: { jets: { east, west }: lists of { way, land, share }, hourly: [night, day], harbour: { come, go, wait } }
  constructor(plan, { rnd = Math.random, lights = typeof document !== 'undefined' } = {}) {
    this.plan = plan; this.rnd = rnd; this.jets = []; this.next = 0; this.group = new THREE.Group(); const N = this.max = 12, mesh = (geo, n) => { const m = new THREE.InstancedMesh(slim(geo), kitMaterial({ key: 'small', slim: true }), n); geo.setAttribute('tone', new THREE.InstancedBufferAttribute(new Float32Array(n * 4).fill(1), 4)); m.frustumCulled = false; m.count = 0; this.group.add(m); return m; };
    for (const l of Object.values(plan.jets)) for (const r of l) r.path ||= new Way(r.way, 150); this.big = mesh(jet(), N); this.small = mesh(floatplane(), 2); this.small.castShadow = true;
    if (plan.harbour) { const h = plan.harbour; this.come = new Way(h.come, 4); this.go = new Way(h.go, 4); this.boats = [{ leg: 0, s: this.come.length * .45, rest: 0, v: 40, tone: '#e0b52e' }, { leg: -1, s: 0, rest: h.wait * 3, v: 40, tone: '#1f4f8a' }]; hitch(this.boats, [[-.55, 1.42, .585], [-.55, -1.42, .585]], 'seaplane'); }
    if (lights) { const b = new THREE.BufferGeometry(); for (const [n, k] of [['position', 3], ['color', 3], ['wide', 1]]) b.setAttribute(n, new THREE.BufferAttribute(new Float32Array(N * 5 * k), k)); this.lamps = glint(b); this.lamps.frustumCulled = false; this.lamps.renderOrder = 6; this.group.add(this.lamps); }
    this.t = 0; this.launch('west', true);
  }

  // one more airliner; `soon` puts it a minute away from the middle of the city
  launch(wind, soon = false) {
    const l = this.plan.jets[wind] || Object.values(this.plan.jets)[0]; let k = this.rnd(), r = soon ? l[0] : l.at(-1); if (!soon) for (const q of l) if ((k -= q.share) <= 0) { r = q; break; } if (this.jets.length >= this.max) return; let s = 0;
    // nobody follows closer than 9 km to the same runway or away from it: it waits its turn
    const end = (q) => q.path.at(q.land ? q.path.length : 0), to = end(r), left = (q, s) => q.land ? q.path.length - s : s; if (!soon && this.jets.some((j) => { const e = end(j.r); return !!j.r.land === !!r.land && Math.hypot(e.x - to.x, e.y - to.y) < 100 && Math.abs(left(j.r, j.s) - left(r, 0)) < 9000; })) { this.next = Math.min(this.next, 15); return; }
    if (soon) { let best = 1e9; for (let d = 0; d < r.path.length; d += 200) { const p = r.path.at(d), q = Math.hypot(p.x, p.y); if (q < best) { best = q; s = d; } } s = Math.max(0, s - 7000); } this.jets.push({ r, s, tone: TAILS[this.rnd() * TAILS.length | 0], blink: this.rnd() * 2 });
  }

  // w: { x, y, z, hour, night 0..1, wind 'west' or 'east', on, playing, sound }
  update(dt, w) {
    this.group.visible = w.on !== false; if (!this.group.visible) { this.hum(w, []); return; } this.t += dt; this.next -= dt; if (this.next <= 0) { const n = this.plan.hourly[+(w.hour >= 6)], gap = 3600 / n; this.next = gap * (.5 + this.rnd()); if (this.t > 1) this.launch(w.wind || 'west'); }
    const M = new THREE.Matrix4(), E = new THREE.Euler(0, 0, 0, 'YZX'), one = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3(), Q = new THREE.Quaternion(), col = new THREE.Color(), L = this.lamps?.geometry.attributes, night = w.night || 0;
    const put = (m, i, p, tone) => { m.setMatrixAt(i, M.compose(at.set(p.x, p.z, -p.y), Q.setFromEuler(E.set(p.bank, p.a, p.up)), one)); col.set(tone); m.geometry.attributes.tone.setXYZ(i, col.r, col.g, col.b); };
    this.jets = this.jets.filter((j) => j.s < j.r.path.length); this.jets.forEach((j, i) => {
      const left = j.r.path.length - j.s, h = j.r.land ? landing(left) : leaving(j.s); j.s += h.v * dt; const p = j.r.path.pose(j.s, 300), k = j.r.land ? landing(left - 50) : leaving(j.s + 50); p.z = h.z; p.up = Math.atan2(k.z - h.z, 50) + (h.z > 5 ? j.r.land ? .07 : .04 : 0); p.bank = clamp(-Math.atan(p.turn * h.v * h.v / 9.81), -.45, .45); j.x = p.x; j.y = p.y; j.z = p.z; put(this.big, i, p, j.tone);
      // the landing light shines ahead: only whoever the plane flies towards is dazzled by it, from the side there is hardly any
      const dx = w.x - p.x, dy = w.y - p.y, ahead = (Math.cos(p.a) * dx + Math.sin(p.a) * dy) / Math.max(1, Math.hypot(dx, dy)), beam = (.12 * night + (1 - .12 * night) * Math.max(0, Math.min(1, (ahead - .6) / .38)) ** 2);
      if (L) LAMPS.forEach(([x, y, z, r, g, b], n) => { const f = (this.t + j.blink) % 1.3, a = n < 2 ? night * .5 : n === 2 ? (f < .06 || (f > .16 && f < .22) ? .25 + night : 0) : n === 3 ? (f > .7 && f < .82 ? night * .8 : 0) : j.r.land && h.z < 1900 ? beam * (.3 + night * 1.2) : 0; at.set(x, y, z).applyMatrix4(M); L.position.setXYZ(i * 5 + n, at.x, at.y, at.z); L.color.setXYZ(i * 5 + n, r * a, g * a, b * a); L.wide.setX(i * 5 + n, n < 4 ? .0032 : .004 + .006 * beam * night); });
    });
    this.big.count = this.jets.length; if (L) { this.lamps.geometry.setDrawRange(0, this.jets.length * 5); L.position.needsUpdate = L.color.needsUpdate = L.wide.needsUpdate = true; }
    let n = 0; const afloat = [...this.jets]; for (const b of this.boats || []) if (this.sail(b, dt, w)) { put(this.small, n++, b, b.tone); afloat.push(b); } this.small.count = n;
    for (const m of [this.big, this.small]) { m.instanceMatrix.needsUpdate = true; m.geometry.attributes.tone.needsUpdate = true; } this.hum(w, afloat);
  }

  // A seaplane comes in, ties up for a while, and leaves again. It waits for anyone who is in front of it, and passes above
  // whoever flies close by. New ones only come by day, because pilots have to see the water.
  sail(b, dt, w) {
    if (b.leg < 0) { b.rest -= dt; if (b.rest > 0 || (w.night || 0) > .3) return false; b.leg = 0; b.s = 0; b.lift = 0; }
    const way = b.leg ? this.go : this.come, p = way.pose(b.s, 4), ahead = Math.hypot(w.x - p.x - Math.cos(p.a) * 22, w.y - p.y - Math.sin(p.a) * 22), low = (w.z || 0) < 12 && !b.guest, stop = p.z < 1 && p.v < 14 && low && ahead < 26, held = p.z < 1 && p.v < 7 && b.leg && low && b.s > way.length * .02 && this.busy(way, b.s, w);
    if (b.rest > 0) b.rest -= dt; else { b.v += ((stop || held ? 0 : Math.max(p.v, .5)) - b.v) * Math.min(1, dt * 1.5); b.s += b.v * dt; } const by = Math.hypot(w.x - p.x, w.y - p.y) < 260 && p.z > 15 && Math.abs((w.z || 0) - p.z) < 70; b.lift = (b.lift || 0) + ((by ? 55 : 0) - (b.lift || 0)) * Math.min(1, dt * .35);
    Object.assign(b, { x: p.x, y: p.y, z: p.z + b.lift * Math.min(1, p.z / 40), a: p.a, up: p.up + (p.z > 1 ? .03 : p.v > 10 ? .05 : 0), bank: p.z > 1 ? clamp(-Math.atan(p.turn * p.v * p.v / 9.81), -.6, .6) : 0 });
    if (b.s >= way.length - .3) { if (b.leg) { b.leg = -1; b.z = -90; b.rest = 20 + this.rnd() * 60; return false; } b.leg = 1; b.s = 0; b.v = 0; b.rest = this.plan.harbour.wait * (.6 + this.rnd() * .8); } return true;
  }
  // somebody on or just above the water where it wants to take off
  busy(way, s, w) { const q = way.at(s + 5); if (q.v < 5) return false; for (let d = 40; d < 900; d += 40) { const p = way.at(s + d); if (p.z > 20) return false; if (p.v > 14 && Math.hypot(p.x - w.x, p.y - w.y) < 60) return true; } return false; }

  // Each one is heard from where it is: a far rumble for a jet, a drone for a seaplane, softer while it only floats.
  hum(w, list) {
    const S = w.sound, on = w.playing === false ? 0 : 1, live = this.heard ||= new Map(); if (!S?.voice) return; for (const [p, v] of live) if (!list.includes(p)) { v.stop(); live.delete(p); }
    for (const p of list) { let v = live.get(p); if (!v) live.set(p, v = S.voice(p.r ? 'jet' : 'floatplane', { x: p.x, y: p.y, z: p.z, gain: 0 })); v.set(p.x, p.y, p.z, { gain: on * (p.r ? .8 : .12 + .5 * Math.min(1, p.v / 30)), rate: p.r ? 1 : .7 + .35 * Math.min(1, p.v / 30) }); }
  }
}
