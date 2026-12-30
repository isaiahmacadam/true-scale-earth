// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The map of the beaches, and what lies and grows on them near the eye: tufts of grass along the lawn, heaps of weed where the last
// high water ended, and small driftwood. Where each piece lies follows from its place alone, so it is there again when you come back.
// Source: own design, after photos of English Bay and Kitsilano Beach. How much there is of it is a guess.
// 3D made with: Claude Opus 5.6, GPT Astra 6.3
import * as THREE from 'three';
import { foot } from '../city/foot.js';
import { U, patch } from '../core/shared.js';
import { Shape, float } from './decks.js';
import { Rafts } from './heave.js';
import { kitMaterial } from './kit.js';
import { logMaterial, logModels } from './logs.js';
export { logMaterial };      // for soon.js
import { Pool } from './scatter.js';
import { SHORE } from './shore.js';
import { chair, flag, graniteMaterial, raft, rowboat, stones } from './shoreside.js';
import { slim } from './slim.js';
import { exposed } from './swell.js';

// The beaches as pipeline/18_beaches.py wrote them, ready for the graphics card. open(x, y) tells how open the water is, see
// exposed() in swell.js: in a narrow basin the waves on the beach stay small. It is asked 160 m around, once for every 32 m.
export function beaches({ meta: { w, h, cell, x, y }, beach, far, deep, lawn, line, wall }, open = exposed) {
  const px = new Uint8Array(w * h * 4), out = [], known = new Map(), free = (i, j) => { const k = (j >> 3) * w + (i >> 3); let v = known.get(k); if (v === undefined) { v = 0; for (let a = 0; a < 8; a++) v = Math.max(v, open(x + ((i >> 3) * 8 + 4) * cell + Math.cos(a * Math.PI / 4) * 160, y + ((j >> 3) * 8 + 4) * cell + Math.sin(a * Math.PI / 4) * 160)); known.set(k, v = .35 + .65 * THREE.MathUtils.smoothstep(v, .14, .3)); } return v; };
  for (let j = 0, k = 0; j < h; j++) for (let i = 0, a = 0, b = 0, c = 0; i < w; i++, k++) { px[k * 4] = beach[k] && beach[k] * free(i, j); px[k * 4 + 1] = a += far[k]; px[k * 4 + 2] = b += deep[k]; px[k * 4 + 3] = c += lawn[k]; }
  // beyond its edge the card repeats the outermost dots without end, so those must say: no beach here
  const none = (i, j) => px.set([0, 255, 255, 0], (j * w + i) * 4); for (let i = 0; i < w; i++) { none(i, 0); none(i, h - 1); } for (let j = 0; j < h; j++) { none(0, j); none(w - 1, j); }
  for (let i = 0; i < line.length; i += 3) out.push({ x: line[i], y: line[i + 1], s: line[i + 2] / 100 * free((line[i] - x) / cell | 0, (line[i + 1] - y) / cell | 0) }); return { w, h, cell, x, y, px, line: out, wall: wall?.slice() };      // a copy, or these few numbers keep the whole file of 7 MB in memory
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
const heap = () => many(26, (a, r) => ({ a: a + r(0) * 2, dir: r(7) * 6.3, len: .16 + r(1) * .30, wide: .004 + r(2) * .009, rise: .018 + r(3) * .03, sag: .018 + r(3) * .03, turn: (r(5) - .5) * 3.4, from: Math.sqrt(r(6)) * .34, segs: 5 }));

export const strandMaterial = (far) => patch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .8 }), {
  key: 'beach', uniforms: { uFar: far }, shadowAt: 'vW + vec3(0., .5, 0.)', vPars: 'attribute vec4 tone; uniform float uTime, uFar; varying float vB; varying vec3 vT;',
  vMain: 'vB = uv.x; vT = tone.rgb; vec3 ip_ = instanceMatrix[3].xyz; transformed *= 1. - smoothstep(uFar * .7, uFar, distance(ip_, cameraPosition)); transformed.x += sin(uTime * 1.9 + ip_.x + ip_.z * .7) * .05 * position.y * uv.x * tone.w;',      // towards the end of their range they sink into the sand
  fPars: 'varying float vB; varying vec3 vT;', fColor: 'diffuseColor.rgb = vT * mix(.55, 1.15, vB); rough_ = mix(.85, .45, uWet); occ = mix(.55, 1., vB) * ambient(skyOpen(vW)); occS = occ * .3;', fNormal: 'normal = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);',
});

export class Beach {
  constructor(scene, city, terrain, map, scatter, set = {}) {
    const wood = logMaterial(), logs = logModels(); for (const k in logs) { slim(logs[k]); scatter.add(k, logs[k], wood, 400); }
    this.city = city; this.t = terrain; this.map = map; this.at = [1e9, 1e9]; this.floors = -1; this.reach = this.more = 1; this.far = { value: REACH };
    const leaf = strandMaterial(this.far);
    const mat = kitMaterial({ key: 'prop', slim: true }); this.set = set; this.day = -1; this.things = [raft(), chair(), rowboat(), flag()].map((g, i) => new Pool(scene, slim(g), mat, [8, 24, 24, 48][i])); this.rafts = new Rafts(this.things[0], map); let planks; float({ near: (x, y, reach, see) => { for (const r of this.rafts.list) if (Math.hypot(r.x - x, r.y - y) < reach + r.l) see(r.solid, planks ||= new Shape(raft), `raft ${r.x}`); } });      // whoever swims out can climb onto a raft
    this.line = this.walls(map.wall || [], set.walls?.[0] || {}); this.stones = this.line.length && new Pool(scene, slim(stones()), graniteMaterial(), 260);
    this.pools = [new Pool(scene, tuft(), leaf, 1400, { cast: false }), new Pool(scene, heap(), leaf, 420, { cast: false }), new Pool(scene, logs.logShort, wood, 90, { cast: false })];
  }
  // metres to the lawn, positive on the sand; undefined away from the beaches and where something else than grass borders on the sand
  lawn(x, y) {
    const { w, h, cell, px } = this.map, u = (x - this.map.x) / cell, v = (y - this.map.y) / cell, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i > w - 2 || j > h - 2) return; const k = (j * w + i) * 4 + 3, a = px[k], b = px[k + 4], c = px[k + w * 4], d = px[k + w * 4 + 4]; if (Math.max(a, b, c, d) - Math.min(a, b, c, d) > 140) return;
    const s = u - i, t = v - j; return ((a * (1 - s) + b * s) * (1 - t) + (c * (1 - s) + d * s) * t) / 255 * 16 - 8;
  }
  // grass takes root in lawn and sand, not in paving; while the exact ground is not there yet, nobody can tell
  soil(x, y) { const m = foot(this.city.tiles, this.city.man, x, y); return m === undefined || ROOTS.has(m); }
  // The stones of the low walls: x, y, direction, length, height, and where they stand. The sand in front lies lower than the path behind, so a stone reaches from there to `top` above the path. `gaps`: every so many metres an opening
  walls(at, { top = .55, gaps = 0 }) {
    const out = [], hard = []; let run = 0, first = 0;
    // The rider's wall records the height at each centre. Interpolate between centres at the joint,
    // which need not be halfway. Pool.put adds the rise along the model's z axis, from -1 to 1.
    const finish = () => {
      let a = hard[first * 6 + 4];
      for (let i = first; i < out.length; i++) {
        const stone = out[i], half = stone[3], h = hard[i * 6 + 4];
        const b = i + 1 < out.length ? h + (hard[i * 6 + 10] - h) * half / (half + out[i + 1][3]) : h;
        stone[4] = (a + b) / 2 - stone[5]; stone[6] = (b - a) / 2; a = b;
      }
      first = out.length;
    };
    for (let i = 0; i + 3 < at.length; i += 2) {
      if (at[i] === -32768) { finish(); run = 0; continue; } if (at[i + 2] === -32768) continue; const [x0, y0, x1, y1] = [at[i] / 5, at[i + 1] / 5, at[i + 2] / 5, at[i + 3] / 5], l = Math.hypot(x1 - x0, y1 - y0); run += l; if (!l) continue;
      if (gaps && run % gaps < 3) { finish(); continue; }
      const x = (x0 + x1) / 2, y = (y0 + y1) / 2, near = [-1.5, 0, 1.5].map((o) => this.t.ground(x - (y1 - y0) / l * o, y + (x1 - x0) / l * o)), low = Math.min(...near) + .1, high = Math.max(...near) + .1 + top; out.push([x, y, Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, l / 2, high - low, low]); hard.push(x0, y0, x1, y1, high, low - 1);
    }
    finish();
    if (hard.length) this.city.addWalls(new Float32Array(hard), 'beach', 2); return out;
  }
  // the direction to the water, counter-clockwise from east
  sea(x, y) { const { w, h, cell, px } = this.map, at = (a, b) => px[(Math.min(h - 1, Math.max(0, Math.round((b - this.map.y) / cell))) * w + Math.min(w - 1, Math.max(0, Math.round((a - this.map.x) / cell)))) * 4 + 1]; return Math.atan2(at(x, y + 8) - at(x, y - 8), at(x + 8, y) - at(x - 8, y)); }
  // the lifeguards' things, from their first to their last day
  summer(x, y) {
    const { rafts = [], posts = [], from = [13, 1], to = [0, 0] } = this.set.summer || {}, days = ([m, d]) => (Date.UTC(2026, m - 1, d) - Date.UTC(2026, 0, 0)) / 864e5, on = this.day >= days(from) && this.day <= days(to), [floats, chairs, boats, flags] = this.things; for (const p of this.things) p.begin();
    const out = on ? rafts.map(({ at: [u, v], size: [l, w] }) => ({ x: u, y: v, a: this.sea(u, v) + Math.PI / 2, l, w, d: Math.hypot(u - x, v - y) })).filter((r) => r.d < 700) : []; for (const r of out) floats.put(r.x, r.y, SHORE.uSea.value, r.a, r.l / 13, 1, r.w / 6, undefined, 0, r.d < 90); this.rafts.set(out);
    if (on) for (const [u, v] of posts) {
      const d = Math.hypot(u - x, v - y); if (d > 420) continue; const a = this.sea(u, v), c = Math.cos(a), s = Math.sin(a), put = (p, out, side, turn, tilt = 0) => { const m = u + c * out - s * side, n = v + s * out + c * side; p.put(m, n, this.t.surface(m, n, 1e3) - .03, a + turn, 1, 1, 1, undefined, tilt, d < 90); };
      put(chairs, 0, 0, 0); put(boats, 3.5, 5, .15, -.06); put(flags, 3, -24, 1.4); put(flags, 3, 26, 1.7);
    }
    if (this.stones) { this.stones.begin(); for (const [u, v, a, l, high, z, rise] of this.line) { const d = Math.hypot(u - x, v - y); if (d < 320 * Math.min(1, this.reach)) this.stones.put(u, v, z, a, 1, high, l, undefined, 0, d < 70, rise); } this.stones.end(); }
    for (const p of this.things) p.end();
  }
  update(x, y, up = 0, day = 1) {
    this.rafts.update(U.uTime.value); if (Math.hypot(x - this.at[0], y - this.at[1], up - this.up) < 5 && this.floors === this.city.floors && day === this.day) return; this.day = day; this.summer(x, y); this.at = [x, y]; this.up = up; this.floors = this.city.floors;
    const R = REACH * Math.min(1, this.reach) * this.more, { t: T, pools: [tufts, heaps, sticks], map: { w, h, cell, px, x: X, y: Y } } = this, sea = SHORE.uSea.value; this.far.value = R; for (const p of this.pools) p.begin();
    if (up - T.ground(x, y) < R) for (let j = Math.max(0, Math.floor((y - R - Y) / cell)), j1 = Math.min(h, (y + R - Y) / cell); j < j1; j++) for (let i = Math.max(0, Math.floor((x - R - X) / cell)), i1 = Math.min(w, (x + R - X) / cell); i < i1; i++) {
      const k = (j * w + i) * 4, L = px[k + 3], x0 = X + i * cell, y0 = Y + j * cell; if (Math.hypot(x0 - x, y0 - y) > R + 3) continue;
      if (L > 70 && L < 190) for (let n = 0; n < 26; n++) {
        const u = x0 + chance(i, j, n) * cell, v = y0 + chance(i, j, n + 40) * cell, l = this.lawn(u, v), drift = Math.sin(u * .31 + Math.sin(v * .23) * 2) * Math.cos(v * .27 + u * .11); if (l === undefined || l < -1.4 || l > .6 + drift * 1.8 || chance(j, i, n) > .62 + drift * .55 || !this.soil(u, v)) continue;
        const big = .45 + chance(i, j, n + 80) * .75, dry = chance(i, j, n + 120); tufts.put(u, v, T.surface(u, v, 1e3) - .015, n * 1.7, big, big, big, [.115 + dry * .19, .165 + dry * .08, .040 + dry * .045, 1], 0, false);
      }
      if (px[k] < 20 || L < 200) continue;
      for (let n = 0; n < 7; n++) {
        const u = x0 + chance(i, j, n + 200) * cell, v = y0 + chance(i, j, n + 240) * cell, z = T.surface(u, v, 1e3), H = z - sea; if (H < .6 || H > 2.4) continue; const a = chance(i, j, n + 280), b = chance(i, j, n + 320), line = 1.30 + Math.sin(u * .09 + v * .05) * .14;
        if (Math.abs(H - line) < .13 && a < .8 || Math.abs(H - .75) < .05 && a < .3) heaps.put(u, v, z - .01, a * 40, .5 + b, .7 + b * .6, .5 + b, b > .35 ? [.075 + a * .06, .054 + a * .04, .022, 0] : [.070, .088, .026, 0], 0, false);
        else if (n < 2 && a < .16 && H > 1.1) { const l = .12 + b * b * .42, r = .10 + b * .16; sticks.put(u, v, z - .01, a * 97, r, r, l, undefined, 0, false); }
      }
    }
    for (const [u0, v0, r0] of this.set.dunes || []) if (Math.hypot(u0 - x, v0 - y) < R + r0 && up - T.ground(x, y) < R) for (let n = 0; n < r0 * r0 * .9; n++) {
      const a = chance(n, u0, 1) * 6.3, d = Math.sqrt(chance(n, v0, 2)) * r0, u = u0 + Math.cos(a) * d, v = v0 + Math.sin(a) * d, l = this.lawn(u, v), clump = Math.sin(u * .55 + Math.sin(v * .4) * 2) * Math.cos(v * .5 + u * .2); if (l === undefined || l < -1 || l > 5 || clump < .05 || Math.hypot(u - x, v - y) > R || !this.soil(u, v)) continue;
      const big = 1.5 + clump * 1.1 + chance(n, u0, 3) * .5, dry = chance(n, u0, 4); tufts.put(u, v, T.surface(u, v, 1e3) - .02, n * 1.7, big, big, big, [.115 + dry * .22, .150 + dry * .10, .045 + dry * .05, 1], 0, false);
    }
    for (const p of this.pools) p.end();
  }
}
