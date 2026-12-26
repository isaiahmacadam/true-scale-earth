// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Overhead wires for trolley buses. Which streets have them comes from the map data (pipeline/15_wires.py). That a pair hangs
// over the lane next to the curb, 5.6 m up and held from the lamp posts, is a guess. 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { U } from '../core/shared.js'; import { after, little } from '../core/bits.js';

export const HIGH = 5.6, APART = .3;                    // metres over the road, and from the middle of the pair to each wire
const REACH = 280, STEP = 9, SIDE = 22, POSTS = { 8: 6.9, 9: 7.2, 11: 6.9 }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));      // kinds of objects that hold wires, and at which height

// Marks the streets of the network that have wires: `wired` on every edge that runs along one of the lines. All of them at once in the last step: a trolley bus that met the first marks
// before the rest knew how high a wire hangs would have its poles nowhere
export function* wire(net, { lines, unit }) {
  const G = new Map(), beside = new Set(), cell = (i, j) => (i + 16384) * 32768 + j + 16384;      // squares of 8 m, as numbers: the places in each, and all that have one in or next to them
  let n = 0; for (const l of lines) for (let i = 0; i + 3 < l.length; i += 2) { if (!(++n % 200)) yield; const [x, y, u, v] = [l[i], l[i + 1], l[i + 2], l[i + 3]].map((q) => q * unit), L = Math.hypot(u - x, v - y), a = Math.atan2(v - y, u - x); for (let s = 0; s <= L; s += 3) { const p = [x + (u - x) * s / L, y + (v - y) * s / L, a, 0], i = Math.round(p[0] / 8), j = Math.round(p[1] / 8), k = cell(i, j), here = G.get(k); if (here) here.push(p); else { G.set(k, [p]); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) beside.add(cell(i + a, j + b)); } } }
  // the points of the lines that a street runs along; where a bridge and a street below it both do, the wires are on the bridge
  const q = {}, near = (deck) => { const i = Math.round(q.x / 8), j = Math.round(q.y / 8); let hit = false; if (!beside.has(cell(i, j))) return false; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const p of G.get(cell(i + a, j + b)) || []) if ((deck || !p[3]) && Math.hypot(p[0] - q.x, p[1] - q.y) < 6.5 && Math.abs(Math.sin(p[2] - q.a)) < .35) { if (!deck) return true; hit = true; p[3] = 1; } return hit; };
  const has = new Map(); for (const deck of [true, false]) for (const e of net.edges) if (!!e.deck === deck) { if (!(++n % 200)) yield; let all = 0, on = 0; for (let s = Math.min(4, e.L / 2); s <= e.L; s += deck ? 3 : 8) { e.line.at(s, 0, q); all++; if (near(deck)) on++; } has.set(e, on > all * .6); }
  for (const [e, on] of has) e.wired = on;
}
// the ways on under wires from the end of a street: straight on if there is one, or else around the corner
export const onward = (e) => { const all = e.next.filter((t) => t.e.wired), ahead = all.filter((t) => Math.abs(t.turn) < .6); return ahead.length ? ahead : all; };

export class Wires {
  constructor(scene, net, terrain, city) {
    this.net = net; this.terrain = terrain; this.city = city; this.at = [1e9, 0]; this.version = -1;
    this.geo = new THREE.BufferGeometry(); const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uNight: U.uNight },
      // a wire is thinner than a pixel from a few metres on, so it gets fainter with distance instead of staying as wide as a pixel
      vertexShader: 'varying float vD; void main(){ vec4 p = viewMatrix * vec4(position, 1.); vD = -p.z; gl_Position = projectionMatrix * p; }',
      fragmentShader: `uniform float uNight; varying float vD; void main(){ gl_FragColor = vec4(mix(vec3(.035, .04, .045), vec3(.02), uNight), clamp(16. / vD, .16, .85) * (1. - smoothstep(${REACH * .7}., ${REACH}., vD)));\n#include <colorspace_fragment>\n }` });
    this.m = new THREE.LineSegments(this.geo, mat); this.m.frustumCulled = false; this.m.renderOrder = 3; scene.add(this.m);
  }
  height(x, y, deck) { return this.terrain.surface(x, y, deck ? 999 : this.terrain.ground(x, y) + .5) + HIGH; }
  update(x, y) {
    const far = Math.hypot(x - this.at[0], y - this.at[1]); if (!this.work) { if (far < 50 && this.version === this.city.version) return; this.at = [x, y]; this.version = this.city.version; this.work = this.hang(x, y); }
    if (little(this.work, far > 200 && !after.running())) this.work = null;      // the old ones stay until the new ones hang; somebody who steps the game by hand has them at once after a jump
  }
  *hang(x, y) {
    const P = [], A = {}, net = this.net, run = (line, right, from, to, road) => {              // a pair of wires along a line, from a street at this height on; gives back the height at its end
      let last = null; const n = Math.max(1, Math.ceil((to - from) / STEP)); for (let i = 0; i <= n; i++) { line.at(from + (to - from) * i / n, right, A); const f = this.terrain.surface(A.x, A.y, road + 2); if (f > road - 2) road = f;      // a street never falls that much from step to step: this is the edge of a bridge
        const z = road + HIGH, c = Math.cos(A.a) * APART, s = Math.sin(A.a) * APART, now = [A.x + s, A.y - c, A.x - s, A.y + c, z]; if (last) for (const k of [0, 2]) P.push(last[k], last[4], -last[k + 1], now[k], z, -now[k + 1]); last = now; } return road;
    };
    const edges = net.around(net.grid, x, y, REACH).filter((e) => e.wired && !e.inner); if (!edges.length) { this.m.visible = false; return; }
    for (const e of edges) { const k = e.lanes - 1; e.line.at(e.t0, 0, A); const road = run(e.line, net.lane(e, k), e.t0, e.L - e.t1, this.height(A.x, A.y, e.deck) - HIGH); for (const t of onward(e)) { const c = net.turn(e, k, t.e, t.e.lanes - 1); run(c.line, 0, 0, c.L, road); } yield; }
    // a cable from each lamp post, unless it stands below the bridge or on the one above, over the pair on its side, on to the pair of the other direction, and to a post across the street
    const posts = []; for (const t of this.city.near(x, y, REACH)) for (let i = 0, o = t.objs; i < o.length; i += 5) if (POSTS[o[i + 4]]) posts.push([o[i], o[i + 1], o[i + 2] + POSTS[o[i + 4]]]);
    const B = Float32Array.from(edges.flatMap((e) => around(e.line))), N = edges.length; yield;
    for (const [n, p] of posts.entries()) { if (n % 16 === 15) yield; const [X, Y] = p; let best = null, d = 5.5; for (let i = 0, b = 0; i < N; i++, b += 4) { if (X < B[b] || X > B[b + 1] || Y < B[b + 2] || Y > B[b + 3]) continue; const e = edges[i], s = along(e.line, p); if (s < e.t0 || s > e.L - e.t1) continue; e.line.at(s, 0, A); const r = (p[0] - A.x) * Math.sin(A.a) - (p[1] - A.y) * Math.cos(A.a); if (r > 0 && r - e.w > -1 && r - e.w < d) { d = r - e.w; best = [e, s]; } }
      if (!best) continue; const [e, s] = best, hung = (f, at) => { f.line.at(at, 0, A); const mid = this.height(A.x, A.y, f.deck); f.line.at(at, net.lane(f, f.lanes - 1), A); const h = this.height(A.x, A.y, f.deck); return [A.x, A.y, (h < mid - 2 ? mid : h) + .12]; }, C = [p, hung(e, s)]; if (Math.abs(C[1][2] - p[2]) > 3) continue; if (e.rev?.wired) { C.push(hung(e.rev, e.L - s)); } const a = C.at(-1), over = posts.find((q) => q !== p && Math.abs(q[0] - a[0]) < 13 && Math.abs(q[2] - a[2]) < 3 && Math.hypot(q[0] - a[0], q[1] - a[1]) < 13 && ((q[0] - p[0]) * (a[0] - p[0]) + (q[1] - p[1]) * (a[1] - p[1])) / Math.hypot(a[0] - p[0], a[1] - p[1]) > Math.hypot(a[0] - p[0], a[1] - p[1]) + 1.5); if (over) C.push(over);
      for (let i = 0; i < C.length - 1; i++) P.push(C[i][0], C[i][2], -C[i][1], C[i + 1][0], C[i + 1][2], -C[i + 1][1]); }
    yield; this.geo.dispose(); this.geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); this.m.visible = true;
  }
}
// the box around a line, with as much room as along() looks: a post outside of it doesn't belong to that street, and most posts are outside of most streets
function around({ p, n }) { let w = 1e9, o = -1e9, l = 1e9, h = -1e9; for (let i = 0; i < n * 2; i += 2) { w = Math.min(w, p[i]); o = Math.max(o, p[i]); l = Math.min(l, p[i + 1]); h = Math.max(h, p[i + 1]); } return [w - SIDE, o + SIDE, l - SIDE, h + SIDE]; }
// how far along a line the nearest point to p lies
function along(line, p) { let best = 1e9, at = -1; const q = line.p; for (let i = 0; i < line.n - 1; i++) { const x = q[i * 2], y = q[i * 2 + 1], u = q[i * 2 + 2] - x, v = q[i * 2 + 3] - y, l = u * u + v * v || 1, t = Math.max(0, Math.min(1, ((p[0] - x) * u + (p[1] - y) * v) / l)), d = Math.hypot(x + u * t - p[0], y + v * t - p[1]); if (d < best) { best = d; at = line.c[i] + t * Math.sqrt(l); } } return best < SIDE ? at : -1; }
