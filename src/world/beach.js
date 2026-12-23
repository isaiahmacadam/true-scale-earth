// The map of the beaches, and what lies and grows on them near the eye: tufts of grass along the lawn, heaps of weed where the last
// high water ended, and small driftwood. Where each piece lies follows from its place alone, so it is there again when you come back.
// Source: own design, after photos of English Bay and Kitsilano Beach. How much there is of it is a guess.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { foot } from '../city/foot.js';
import { patch } from '../core/shared.js';
import { logMaterial, logModels } from './logs.js';
import { Pool } from './scatter.js';
import { SHORE } from './shore.js';
import { slim } from './slim.js';
import { exposed } from './swell.js';

// The beaches as pipeline/18_beaches.py wrote them, ready for the graphics card. open(x, y) tells how open the water is, see
// exposed() in swell.js: in a narrow basin the waves on the beach stay small. It is asked 160 m around, once for every 32 m.
export function beaches({ meta: { w, h, cell, x, y }, beach, far, deep, lawn, line }, open = exposed) {
  const px = new Uint8Array(w * h * 4), out = [], known = new Map(), free = (i, j) => { const k = (j >> 3) * w + (i >> 3); let v = known.get(k); if (v === undefined) { v = 0; for (let a = 0; a < 8; a++) v = Math.max(v, open(x + ((i >> 3) * 8 + 4) * cell + Math.cos(a * Math.PI / 4) * 160, y + ((j >> 3) * 8 + 4) * cell + Math.sin(a * Math.PI / 4) * 160)); known.set(k, v = .35 + .65 * THREE.MathUtils.smoothstep(v, .14, .3)); } return v; };
  for (let j = 0, k = 0; j < h; j++) for (let i = 0, a = 0, b = 0, c = 0; i < w; i++, k++) { px[k * 4] = beach[k] && beach[k] * free(i, j); px[k * 4 + 1] = a += far[k]; px[k * 4 + 2] = b += deep[k]; px[k * 4 + 3] = c += lawn[k]; }
  for (let i = 0; i < line.length; i += 3) out.push({ x: line[i], y: line[i + 1], s: line[i + 2] / 100 * free((line[i] - x) / cell | 0, (line[i + 1] - y) / cell | 0) }); return { w, h, cell, x, y, px, line: out };
}

const ROOTS = new Set([2, 4, 8, 9, 10, 32]);      // lawn, sand, gravel, forest floor and grass, as numbered in core/materials.js
const REACH = 55, chance = (x, y, k) => { const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };

// Blades that start at the middle and bend outward, each ending in a point. uv.x runs along a blade.
function blades(list) {
  const pos = [], uv = [], idx = [];
  for (const { a, len, wide, rise, sag, turn = 0, from = 0, dir = 0, segs = 3 } of list) {
    const b = pos.length / 3; let x = Math.cos(a) * from, z = Math.sin(a) * from, d = a + dir;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, w = wide * (1 - t * t), y = .01 + rise * t - sag * t * t; pos.push(x - Math.sin(d) * w, y, z + Math.cos(d) * w); uv.push(t, 0); if (i < segs) { pos.push(x + Math.sin(d) * w, y, z - Math.cos(d) * w); uv.push(t, 1); }
      if (i && i < segs) idx.push(b + i * 2 - 2, b + i * 2 - 1, b + i * 2, b + i * 2, b + i * 2 - 1, b + i * 2 + 1); else if (i) idx.push(b + i * 2 - 2, b + i * 2 - 1, b + i * 2); d += turn / segs; x += Math.cos(d) * len / segs; z += Math.sin(d) * len / segs;
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => +(i % 3 === 1)), 3)); g.setIndex(idx); return g;
}
const many = (n, f) => blades(Array.from({ length: n }, (_, i) => f(i * 2.39996, (k) => chance(i, 3, k))));
// a tuft of beach grass, about 35 cm high when its size is 1, and strands of eelgrass and rockweed that lie across each other, about 70 cm across
const tuft = () => many(22, (a, r) => ({ a: a + r(0), len: .10 + r(1) * .20, wide: .005 + r(2) * .004, rise: .28 + r(3) * .26, sag: .05 + r(4) * .24, from: r(5) * .09 }));
const heap = () => many(34, (a, r) => ({ a: a + r(0) * 2, dir: r(7) * 6.3, len: .14 + r(1) * .26, wide: .006 + r(2) * .013, rise: .025 + r(3) * .05, sag: .025 + r(3) * .05, turn: (r(5) - .5) * 4.4, from: Math.sqrt(r(6)) * .34 }));

export class Beach {
  constructor(scene, city, terrain, map, scatter) {
    const wood = logMaterial(), logs = logModels(); for (const k in logs) { slim(logs[k]); scatter.add(k, logs[k], wood, 400); }
    this.city = city; this.t = terrain; this.map = map; this.at = [1e9, 1e9]; this.floors = -1; this.reach = 1; this.far = { value: REACH };
    const leaf = patch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .8 }), {
      key: 'beach', uniforms: { uFar: this.far }, shadowAt: 'vW + vec3(0., .5, 0.)', vPars: 'attribute vec4 tone; uniform float uTime, uFar; varying float vB; varying vec3 vT;',
      vMain: 'vB = uv.x; vT = tone.rgb; vec3 ip_ = instanceMatrix[3].xyz; transformed *= 1. - smoothstep(uFar * .7, uFar, distance(ip_, cameraPosition)); transformed.x += sin(uTime * 1.9 + ip_.x + ip_.z * .7) * .05 * position.y * uv.x * tone.w;',      // towards the end of their range they sink into the sand
      fPars: 'varying float vB; varying vec3 vT;', fColor: 'diffuseColor.rgb = vT * mix(.55, 1.15, vB); rough_ = mix(.85, .45, uWet); occ = mix(.55, 1., vB) * ambient(skyOpen(vW)); occS = occ * .3;', fNormal: 'normal = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);',
    });
    this.pools = [new Pool(scene, tuft(), leaf, 900, { cast: false }), new Pool(scene, heap(), leaf, 420, { cast: false }), new Pool(scene, logs.logShort, wood, 90, { cast: false })];
  }
  // metres to the lawn, positive on the sand; undefined away from the beaches and where something else than grass borders on the sand
  lawn(x, y) {
    const { w, h, cell, px } = this.map, u = (x - this.map.x) / cell, v = (y - this.map.y) / cell, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i > w - 2 || j > h - 2) return; const k = (j * w + i) * 4 + 3, a = px[k], b = px[k + 4], c = px[k + w * 4], d = px[k + w * 4 + 4]; if (Math.max(a, b, c, d) - Math.min(a, b, c, d) > 140) return;
    const s = u - i, t = v - j; return ((a * (1 - s) + b * s) * (1 - t) + (c * (1 - s) + d * s) * t) / 255 * 16 - 8;
  }
  // grass takes root in lawn and sand, not in paving; while the exact ground is not there yet, nobody can tell
  soil(x, y) { const m = foot(this.city.tiles, this.city.man, x, y); return m === undefined || ROOTS.has(m); }
  update(x, y, up = 0) {
    if (Math.hypot(x - this.at[0], y - this.at[1], up - this.up) < 5 && this.floors === this.city.floors) return; this.at = [x, y]; this.up = up; this.floors = this.city.floors;
    const R = REACH * Math.min(1, this.reach), { t: T, pools: [tufts, heaps, sticks], map: { w, h, cell, px, x: X, y: Y } } = this, sea = SHORE.uSea.value; this.far.value = R; for (const p of this.pools) p.begin();
    if (up - T.ground(x, y) < R) for (let j = Math.max(0, Math.floor((y - R - Y) / cell)), j1 = Math.min(h, (y + R - Y) / cell); j < j1; j++) for (let i = Math.max(0, Math.floor((x - R - X) / cell)), i1 = Math.min(w, (x + R - X) / cell); i < i1; i++) {
      const k = (j * w + i) * 4, L = px[k + 3], x0 = X + i * cell, y0 = Y + j * cell; if (Math.hypot(x0 - x, y0 - y) > R + 3) continue;
      if (L > 70 && L < 190) for (let n = 0; n < 26; n++) {
        const u = x0 + chance(i, j, n) * cell, v = y0 + chance(i, j, n + 40) * cell, l = this.lawn(u, v), drift = Math.sin(u * .31 + Math.sin(v * .23) * 2) * Math.cos(v * .27 + u * .11); if (l === undefined || l < -1.4 || l > .6 + drift * 1.8 || chance(j, i, n) > .62 + drift * .55 || !this.soil(u, v)) continue;
        const big = .45 + chance(i, j, n + 80) * .75, dry = chance(i, j, n + 120); tufts.put(u, v, T.surface(u, v, 1e3) - .015, n * 1.7, big, big, big, [.115 + dry * .19, .165 + dry * .08, .040 + dry * .045, 1], 0, false);
      }
      if (px[k] < 20 || L < 200) continue;
      for (let n = 0; n < 7; n++) {
        const u = x0 + chance(i, j, n + 200) * cell, v = y0 + chance(i, j, n + 240) * cell, z = T.surface(u, v, 1e3), H = z - sea; if (H < .6 || H > 2.4) continue; const a = chance(i, j, n + 280), b = chance(i, j, n + 320), line = 1.30 + Math.sin(u * .09 + v * .05) * .14;
        if (Math.abs(H - line) < .13 && a < .8 || Math.abs(H - .75) < .05 && a < .3) heaps.put(u, v, z - .01, a * 40, .5 + b, .7 + b * .6, .5 + b, b > .35 ? [.040 + a * .03, .030 + a * .02, .012, 0] : [.045, .062, .016, 0], 0, false);
        else if (n < 2 && a < .16 && H > 1.1) { const l = .12 + b * b * .42, r = .10 + b * .16; sticks.put(u, v, z - .01, a * 97, r, r, l, undefined, 0, false); }
      }
    }
    for (const p of this.pools) p.end();
  }
}
