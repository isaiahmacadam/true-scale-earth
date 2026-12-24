// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The boats to take that lie at the docks, all of them at the same time. The one nearest to you is the real one, play/motorboat.js, and its
// place is taken over by the next as you walk on; the others are drawn here from one simple shape, and ride on the waves like it. Beside
// each stands a post with the boat sign of the map, seen from everywhere on the dock. 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { Kit, kitMaterial } from '../world/kit.js';
import { Pool } from '../world/scatter.js';
import { slim } from '../world/slim.js';
import { ride, stand } from '../world/fleet.js';
import { Shape, float } from '../world/decks.js';
import { lid, plain } from '../world/motorboat.js';

const { cos, hypot, sin } = Math, ALIVE = 130, SHADE = 80, SIGN = 420, SEEN = 1600, WHITE = [1, 1, 1, 1];      // m: how far they move, cast a shadow, and are drawn
const POST = { c: '#e9e9e4', r: .5 }, FOOT = { c: '#6b6a66', r: .6, m: .4 }, CORAL = { c: '#ff8a6b', r: .5, glow: .35 }, INK = { c: '#10212a', r: .6 };

// a slim post with a cube on top, the sign on all four sides: 2.4 m high
export function sign() {
  const k = new Kit().cyl(.09, .07, .05, 12, FOOT, 0, .025, 0).cyl(.032, .032, 1.92, 10, POST, 0, .97, 0).box(.46, .46, .46, CORAL, 0, 2.15, 0).box(.5, .035, .5, POST, 0, 2.395, 0).box(.5, .035, .5, POST, 0, 1.905, 0);
  const shape = (p) => new THREE.ShapeGeometry(new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x * .024, -y * .024)))), hull = shape([[-7, 1], [-4.8, 5.5], [4.5, 5.5], [7, 1]]), house = shape([[-2.5, 0], [3.5, 0], [1.5, -5], [-2.5, -5]]);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, x = sin(a) * .234, z = cos(a) * .234; k.add(hull, INK, x, 2.15, z, 0, a).add(house, INK, x, 2.15, z, 0, a); } return k.build();
}

export class Berthed {
  // boats: [{ x, y, a, left }], left: where it was left if it is not at its dock
  constructor(scene, boats, sky) {
    this.boats = boats; this.sky = sky; this.at = [1e9, 0]; this.t = 0; this.live = []; for (const [i, b] of boats.entries()) { b.bob = new Float32Array(6); b.seed = i * .618 % 1; }
    const n = boats.length, mat = kitMaterial({ key: 'boat', slim: true }), pool = (geo, m, o) => { const p = new Pool(scene, geo, m, n, o); p.m.renderOrder = -2; return p; };
    this.hulls = pool(slim(plain()), mat); this.lids = pool(lid(), new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }), { cast: false }); this.lids.m.renderOrder = -1; this.lids.m.receiveShadow = false; this.signs = pool(slim(sign()), mat);
    const shape = this.shape = new Shape(plain); float({ near: (x, y, reach, see) => { for (const b of boats) { const p = b.left || b; if (b !== this.own && hypot(p.x - x, p.y - y) < 4 + reach) see(this.pose(b), shape, b); } } });
  }
  pose(b) { const p = b.left || b, o = b.pose ||= { x: 0, y: 0, z: 0, a: 0, p: 0, q: 0 }; o.x = p.x; o.y = p.y; o.a = p.a; o.z = p.dry ? p.z : this.sky.sea + b.bob[0]; o.p = p.dry ? p.pitch || 0 : b.bob[2]; o.q = p.dry ? p.lean || 0 : b.bob[4]; return o; }
  // own: the one that is drawn by itself, or that somebody is out with
  list(x, y, own) {
    this.at = [x, y]; this.own = own; this.live.length = 0; const { hulls, lids, signs, sky } = this, far = (p) => hypot(p.x - x, p.y - y), all = this.boats.map((b) => [far(b.left || b), b]).sort((p, q) => p[0] - q[0]); for (const p of [hulls, lids, signs]) p.begin();
    for (const [d, b] of all) { if (b === own || d > SEEN) continue; const p = b.left || b; if (d < ALIVE && !p.dry) this.live.push([b, hulls.n]); const z = p.dry ? p.z : sky.sea; hulls.put(p.x, p.y, z, p.a, 1, 1, 1, WHITE, 0, d < SHADE); if (d < SIGN) lids.put(p.x, p.y, z, p.a, 1, 1, 1, null, 0, false); }
    for (const b of this.boats) { const d = far(b); if (d < SIGN) signs.put(b.x - cos(b.a) * 2.3 - sin(b.a) * 1.4, b.y - sin(b.a) * 2.3 + cos(b.a) * 1.4, sky.sea + .6, b.a, 1, 1, 1, WHITE, 0, d < SHADE); } for (const p of [hulls, lids, signs]) p.end();
  }
  update(dt, x, y, own) {
    if (own !== this.own || hypot(x - this.at[0], y - this.at[1]) > 12) this.list(x, y, own); this.t += dt; if (!this.live.length) return; const { sky } = this;
    for (const [b, i] of this.live) { const p = b.left || b, c = cos(p.a), s = sin(p.a), wave = (u, o) => sky.wave(p.x + c * u + s * o, p.y + s * u - c * o); ride(b.bob, 0, dt, wave(1.9, 0), wave(-2, 0), wave(0, -.9), wave(0, .9), 5.5, 2.1, this.t, b.seed); for (const q of [this.hulls, this.lids]) stand(q.m.instanceMatrix.array, i * 16, p.x, p.y, sky.sea + b.bob[0], p.a, b.bob[2], b.bob[4], 1, 1, 1); }
    for (const q of [this.hulls, this.lids]) { const m = q.m.instanceMatrix; if (!m.updateRanges.length) m.addUpdateRange(0, this.live.length * 16); m.needsUpdate = true; }
  }
}
