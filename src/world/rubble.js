// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What lies between the boulders of a shore: stones from the size of a head to half a metre, round from the sea or broken, heaped
// against the big ones, and long grass where a lawn meets them. The map only knows the big ones, one by one in a row. Which stones lie where follows from the place alone.
// Source: own design, after photos of the shore at English Bay. How many there are is a guess.
// 3D made with: Claude Opus 5.6
import { height, range, steady, waiting } from './approach.js';
import { foot } from '../city/foot.js';
import { ballOf } from './edges.js';
import { kitMaterial, Kit } from './kit.js';
import { KINDS } from './props.js';
import { Pool, TONES } from './scatter.js';
import { slim } from './slim.js';
import { TURF_AT } from './turf.js';
import { leafMaterial, tuft } from './undergrowth.js';

const REACH = 62, BIG = { rockSmall: .5, rock: .9, rockBig: 1.4, riprap: .8 }, KEEP = new Set([0, 1, 3, 5, 6, 7, 11, 17, 24]);      // none on paving, numbers as in core/materials.js
const chance = (x, y, k) => { const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };

// a stone one metre across: a ball, pressed and dented, with one side a little flat
function stone(seed) {
  const ball = ballOf(1), p = ball.attributes.position, n = (x, y, z) => Math.sin(x * 5.1 + seed) * Math.cos(y * 4.3 + seed * 2) * Math.sin(z * 4.7 + seed * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 2, y = p.getY(i) / 2, z = p.getZ(i) / 2, k = 1 + n(x, y, z) * .24; p.setXYZ(i, Math.min(x * k, .43), y * k * .74, z * k * .86); }
  ball.computeVertexNormals(); const k = new Kit(); k.add(ball, { c: '#7b7974', r: .97, paint: 1 }); return slim(k.build());
}

export class Rubble {
  constructor(scene, city, terrain) { this.city = city; this.terrain = terrain; this.at = [1e9, 1e9, 0]; this.more = 1; const mat = kitMaterial({ key: 'prop', slim: true }); this.pools = [3, 8].map((seed) => new Pool(scene, stone(seed), mat, 900, { cast: false })); this.far = { value: REACH }; this.tufts = new Pool(scene, tuft(), leafMaterial(this.far), 900, { cast: false }); }
  // the stones around one boulder, r metres wide: [x, y, size, turn, which]
  static around(x, y, r, min = 0) {
    const n = 8 + Math.floor(chance(x, y, 1) * 7), out = [];
    for (let i = 0; i < n; i++) {
      const q = chance(x, y, i + 50), s = r * (.16 + q * q * .62); if (s < min) continue;
      const a = chance(x, y, i + 10) * 6.283, d = r * (1 + chance(x, y, i + 30) * 1.4);
      out.push([x + Math.cos(a) * d, y + Math.sin(a) * d, s, chance(x, y, i + 70) * 6.283, i & 1]);
    }
    return out;
  }
  update(x, y, up, reach = 1) {
    const { city, terrain: T, at, pools } = this, dz = up - at[2];
    const moved = Math.hypot(x - at[0], y - at[1], dz);
    if (moved < 5 && this.floors === city.floors && waiting(this, moved)) {
      // Between 5 and 20 m a two-metre climb can bring another five metres of shore into reach.
      if (!city.high || Math.abs(dz) < 2 || this.above + Math.max(0, dz) <= 5 || this.above + Math.min(0, dz) >= 20) return;
    }
    this.at = [x, y, up]; this.floors = city.floors; this.nextRange = 0;
    const R = REACH * Math.min(1, reach) * this.more; for (const p of pools) p.begin(); this.tufts.begin();
    // In flight give the extra reach in proportion to the stone's area, up to one square metre.
    // A stone can lie 3.36 m from its boulder and 2.5 m higher or lower. Skip whole groups before making any positions.
    this.above = city.high ? height(T, x, y, up) : 0;
    const far = this.limit = steady(this, R === this.far.value ? this.limit : 0, range(city, R, this.above), moved);
    const extra = far - R, margin = extra ? 5 : 0;
    this.far.value = R;
    for (const t of city.near(x, y, far + margin)) for (let i = 0, o = t.objs; i < o.length; i += 5) {
      const r = BIG[KINDS[o[i + 4]]?.[0]]; if (!r) continue;
      const from = Math.hypot(o[i] - x, o[i + 1] - y, o[i + 2] - up); if (from > far + margin) continue;
      const min = from > R + margin ? Math.sqrt((from - R - margin) / extra) : 0; if (min > r * .78) continue;
      for (const [u, v, s, a, k] of Rubble.around(o[i], o[i + 1], r, min)) {
        const m = foot(city.tiles, city.man, u, v); if (KEEP.has(m)) continue;
        if (m === 2 || m === 10) { if (from <= R && Math.hypot(u - x, v - y) < R) this.tuft(u, v, a, k); continue; }
        const z = city.shore(u, v) ?? T.ground(u, v); if (z < -1.2 || Math.abs(z - o[i + 2]) > 2.5) continue;
        const limit = R + extra * Math.min(1, s * s), d = Math.hypot(u - x, v - y, extra ? z - up : 0);
        const g = extra ? Math.min(1, (limit - d) / Math.max(6, limit * .25)) : Math.min(1, (R - d) / 6 + .1); if (g <= 0) continue;
        const c = TONES[Math.floor(chance(u, v, 5) * 6)];
        pools[k].put(u, v, z + s * (.12 + chance(u, v, 6) * .14) * g, a, s * g * (1.1 + .5 * chance(u, v, 7)), s * g, s * g, c, (chance(u, v, 8) - .5) * .5, false);
      }
    }
    for (const p of pools) p.end(); this.tufts.end();
  }
  // where a lawn runs up to a boulder no mower gets close: long grass stands there, green in spring and straw in August
  tuft(u, v, a, k) {
    const T = this.terrain, dry = TURF_AT.uDry.value * 1.5; for (let i = 0; i < 2; i++) { const x = u + (chance(u, v, 11 + i) - .5) * .9, y = v + (chance(u, v, 13 + i) - .5) * .9, m = foot(this.city.tiles, this.city.man, x, y); if (m !== 2 && m !== 10) continue; const h = chance(x, y, 3), s = .45 + .55 * h, mix = (p, q) => p + (q - p) * Math.min(1, dry * (.6 + .6 * chance(x, y, 4)) + (h > .8 ? .35 : 0)); this.tufts.put(x, y, T.ground(x, y) + .13, a + i, s, s * (.7 + .5 * chance(x, y, 5)), s, [mix(.115, .30), mix(.165, .25), mix(.050, .125), 1], 0, false); }
  }
}
