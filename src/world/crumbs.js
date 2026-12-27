// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The small loose things that lie on the ground right in front of you, on Ultra only (ultra.js): curled dry leaves and twigs under trees, pebbles beside a path
// and in the sand, shells near the line of the last tide, and weeds that come up where a sidewalk meets a wall. Where each one lies follows from the place alone.
// Source: own design. How many there are is a guess.
// 3D made with: Claude Opus 5.6
import { underRoof } from './litter.js';
import * as THREE from 'three';
import { foot } from '../city/foot.js';
import { ballOf } from './edges.js';
import { Kit, kitMaterial } from './kit.js';
import { Pool, TONES } from './scatter.js';
import { slim } from './slim.js';

const CELL = 3, REACH = 24, STEP = 1.5, ROOM = 30;      // m: squares that are filled at once, how far they reach, how far one goes before they are picked anew, and how many are filled for one picture
const WALK = new Set([1, 3, 6, 7, 11, 12, 13, 14, 15, 18, 19, 20, 22, 23, 24, 25, 27, 28, 29, 30]), LOOSE = new Set([5, 8, 31, 33]), SAND = new Set([4, 32]), LAWN = new Set([2, 10]);      // numbers as in core/materials.js
const chance = (x, y, k) => { const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };

const sheet = (k, pos, idx, look) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); k.add(g, look); };
// a leaf one metre long that dried: folded along its middle, its tip and edges curled up
function leaf() {
  const k = new Kit(), pos = [], idx = [], n = 5; for (let i = 0; i <= n; i++) { const t = i / n, w = .30 * Math.sin(Math.PI * Math.min(.97, t * .92 + .06)) ** .8, y = .05 + .42 * (t - .45) ** 2; pos.push(t - .5, y + .16 * w * 2 + .03 * (i % 2), -w, t - .5, y - .02, 0, t - .5, y + .22 * w * 2, w); if (i) for (const e of [0, 1]) { const a = (i - 1) * 3 + e, b = i * 3 + e; idx.push(a, a + 1, b, b, a + 1, b + 1); } }
  sheet(k, pos, idx, { c: '#ffffff', r: .85, paint: 1 }); k.rod([-.5, .13, 0], [-.78, .05, .05], .012, { c: '#5b4430', r: .9 }, 3, true); return slim(k.build());
}
// a twig one metre long, crooked, with two side shoots
function twig() { const k = new Kit(), bark = { c: '#6b5b49', r: .95, paint: 1 }, p = [[-.5, .03, 0], [-.2, .06, .05], [.12, .05, -.02], [.5, .09, .04]]; for (let i = 0; i < 3; i++) k.rod(p[i], p[i + 1], .017 - i * .004, bark, 4, true); k.rod(p[1], [.12, .14, .27], .009, bark, 3, true); k.rod(p[2], [.36, .10, -.22], .008, bark, 3, true); return slim(k.build()); }
function pebble() { const b = ballOf(0), p = b.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 2, y = p.getY(i) / 2, z = p.getZ(i) / 2, d = 1 + .18 * Math.sin(x * 7 + 1) * Math.cos(z * 6 + y * 3); p.setXYZ(i, x * d, y * d * .58, z * d * .8); } b.computeVertexNormals(); const k = new Kit(); k.add(b, { c: '#8b857a', r: .85, paint: 1 }); return slim(k.build()); }
// half a clam, lying on its rim
function shell() { const k = new Kit(), pos = [0, .05, -.42], idx = [], n = 9; for (const [r, h] of [[.5, .30], [.95, .06]]) for (let i = 0; i <= n; i++) { const a = (i / n - .5) * 2.5; pos.push(Math.sin(a) * r * .56, h * (1 - .12 * (i % 2)), -.42 + Math.cos(a) * r * .9); } for (let i = 0; i < n; i++) idx.push(0, 1 + i, 2 + i, 1 + i, n + 2 + i, 2 + i, 2 + i, n + 2 + i, n + 3 + i); sheet(k, pos, idx, { c: '#ffffff', r: .55, paint: 1 }); return slim(k.build()); }
// a small weed: a rosette of toothed leaves close to the ground and a few thin stalks
function weed() {
  const k = new Kit(), pos = [], idx = []; for (let i = 0; i < 11; i++) { const a = i * 2.4, up = i > 6, l = up ? .30 : .5 + .12 * (i % 3), h = up ? .75 + .1 * (i % 2) : .16, w = up ? .022 : .075, c = Math.cos(a), s = Math.sin(a), b = pos.length / 3; pos.push(0, 0, 0, c * l * .55 - s * w, h * .8, s * l * .55 + c * w, c * l * .55 + s * w, h * .8, s * l * .55 - c * w, c * l, up ? h : h * .55, s * l); idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
  sheet(k, pos, idx, { c: '#ffffff', r: .75, paint: 1 }); return slim(k.build());
}
const DRY = [[.23, .12, .05, 1], [.30, .17, .07, 1], [.17, .10, .055, 1], [.33, .22, .10, 1]], SHELLS = [[.70, .66, .60, 1], [.60, .52, .46, 1], [.42, .43, .47, 1], [.72, .60, .54, 1]], WEEDS = [[.060, .105, .024, 1], [.085, .125, .030, 1], [.050, .085, .028, 1]], BARKS = [[1, 1, 1, 1], [.7, .68, .66, 1], [1.3, 1.25, 1.2, 1]];

export class Crumbs {
  constructor(scene, city, terrain, trees, sea) {
    this.scene = scene; this.city = city; this.t = terrain; this.trees = trees; this.sea = sea; this.cells = new Map(); this.at = [1e9, 1e9, 0]; const mat = this.mat = kitMaterial({ key: 'small', slim: true, std: { side: THREE.DoubleSide } });
    this.pools = [[leaf, 2600], [twig, 900], [pebble, 3600], [shell, 500], [weed, 700]].map(([make, cap]) => new Pool(scene, make(), mat, cap, { cast: false }));
  }
  // everything in the square i, j: [which pool, x, y, z, turn, size, height, tone, tilt]
  fill(i, j, trunks) {
    const { city, t: T, trees: { litter } } = this, { tiles, man } = city, out = [], X = i * CELL, Y = j * CELL, at = (x, y) => foot(tiles, man, x, y), low = this.sea;
    const lay = (k, x, y, a, s, h, tone, tilt = 0, sink = 0) => { if (T.land?.at(x, y) != null || k < 2 && underRoof(city, x, y)) return; const z = T.surface(x, y, T.ground(x, y) + 1.2); if (z < low + .1) return; const lean = Math.atan2(T.surface(x + Math.cos(a) * .3, y + Math.sin(a) * .3, z + .5) - z, .3); out.push([k, x, y, z - sink, a, s, h, tone, Math.abs(lean) < .8 ? lean + tilt : tilt]); };
    for (let n = 0; n < 64; n++) {
      const x = X + chance(i, j, n) * CELL, y = Y + chance(i, j, n + 50) * CELL, m = at(x, y), q = chance(i, j, n + 100), a = chance(i, j, n + 150) * 6.283, v = chance(i, j, n + 200); if (m === undefined || m === 255) continue;
      if (SAND.has(m)) { const h = T.surface(x, y, 1e3) - low; if (q < .30 && h > .5 && h < 1.9) lay(3, x, y, a, .022 + v * v * .035, 1, SHELLS[q * 977 % 4 | 0], (v - .5) * .5, .003); else if (q < .62) lay(2, x, y, a, .012 + v ** 4 * .07, 1, TONES[q * 977 % 6 | 0], 0, .004); else if (q > .955 && h > 1) lay(1, x, y, a, .10 + v * .28, 1, BARKS[2], 0, 0); continue; }
      if (LOOSE.has(m)) { if (q < .7) lay(2, x, y, a, .012 + v ** 3 * .05, 1, TONES[q * 977 % 6 | 0], 0, .004); continue; }
      if (m === 0) {      // the gutter, where rain and brooms leave everything
        if (q > .5) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (WALK.has(at(x + dx * .5, y + dy * .5))) { if (q > .82) lay(0, x, y, a, .05 + v * .05, .6 + v, DRY[q * 977 % 4 | 0]); else if (q > .79) lay(1, x, y, a, .07 + v * v * .2, 1, BARKS[1]); else lay(2, x, y, a, .010 + v ** 3 * .022, 1, TONES[q * 977 % 6 | 0], 0, .003); break; }
        continue;
      }
      if (LAWN.has(m)) continue; const park = m === 3 || m === 6 || m === 24;
      let edge = false; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) edge ||= LAWN.has(at(x + dx * .55, y + dy * .55));
      if (park && edge && q < .75) lay(2, x, y, a, .012 + v ** 3 * .040, 1, TONES[q * 977 % 6 | 0], 0, .003); else if (q > .93 && edge) lay(0, x, y, a, .05 + v * .04, .6 + v, DRY[q * 977 % 4 | 0]);
    }
    // along the foot of walls: weeds, dry leaves and grit, in some places and not in others
    const seen = new Set(); for (const s of city.wallsNear(X + CELL / 2, Y + CELL / 2)) {
      const dx = s.bx - s.ax, dy = s.by - s.ay, l = Math.hypot(dx, dy); if (l < .5 || l > 200 || s.top - s.bot < 1.5) continue; const name = s.ax * 7 + s.ay * 13 + s.bx; if (seen.has(name)) continue; seen.add(name);
      for (let n = 0, e = l / .32 | 0; n < e; n++) { const f = (n + .5) / e, side = n & 1 ? 1 : -1, off = .05 + chance(n, s.ax, 3) ** 2 * .22, x = s.ax + dx * f - dy / l * side * off, y = s.ay + dy * f + dx / l * side * off; if (Math.floor(x / CELL) !== i || Math.floor(y / CELL) !== j || !WALK.has(at(x, y))) continue;
        const z = T.surface(x, y, T.ground(x, y) + 1.2); if (s.bot > z + .15 || s.top < z + 1) continue; const q = chance(n, s.ay, 1), v = chance(n, s.bx, 2), here = Math.sin(x * .31 + y * .17) * Math.sin(y * .23 - x * .11) * .5 + .5; if (q < .34 * here) lay(4, x, y, v * 97, .09 + v * .15, .6 + v * .8, WEEDS[q * 9770 % 3 | 0], 0, .004); else if (q > 1 - .3 * here) lay(0, x, y, v * 97, .045 + v * .05, .6 + v, DRY[q * 9770 % 4 | 0]); else if (q > .55) lay(2, x, y, v * 97, .009 + v ** 3 * .02, 1, TONES[q * 9770 % 6 | 0], 0, .003); }
    }
    // under trees: what the season let fall, and the dry leaves and twigs that lie there all year
    const u = Math.floor((X + CELL / 2 - litter.x) / 1.5) + 128, w = Math.floor((Y + CELL / 2 - litter.y) / 1.5) + 128; if (litter.full && u > 0 && w > 0 && u < 255 && w < 255) { const o = (w * 256 + u) * 4, d = litter.map.image.data, much = d[o + 3] / 255, c = [0, 1, 2].map((q) => d[o + q] / Math.max(d[o + 3], 13)); for (let n = 0; n < much * 26; n++) { const x = X + chance(i, j, n + 300) * CELL, y = Y + chance(i, j, n + 340) * CELL, m = at(x, y), v = chance(i, j, n + 380), k = .7 + chance(i, j, n + 420) * .65; if (m === undefined || m === 255 || LAWN.has(m) && v > .35) continue; lay(0, x, y, v * 97, .06 + v * .05, .5 + 1.1 * k, [c[0] * k, c[1] * k * (v > .7 ? .8 : 1), c[2] * k, 1], 0, LAWN.has(m) ? -.035 : 0); } }
    for (const [tx, ty, r] of trunks) for (let n = 0; n < 34; n++) { const a = chance(tx, ty, n) * 6.283, d = .5 + Math.sqrt(chance(tx, ty, n + 40)) * r * 1.2, x = tx + Math.cos(a) * d, y = ty + Math.sin(a) * d; if (Math.floor(x / CELL) !== i || Math.floor(y / CELL) !== j) continue; const m = at(x, y), v = chance(tx, ty, n + 80); if (m === undefined || m === 255 || m === 0) continue; const up = LAWN.has(m) ? -.03 : 0; if (n % 3) lay(0, x, y, v * 97, .045 + v * .05, .6 + v, DRY[n % 4], 0, up); else lay(1, x, y, v * 97, .08 + v * v * .35, 1, BARKS[n % 2], 0, up); }
    return out;
  }
  update(x, y, up, day) {
    const { city, cells, pools, at, t: T } = this; const now = (city.version || 0) + (city.floors || 0) + (city.roofVersion || 0); if (this.now !== now || this.day !== day || cells.size > 2500) { cells.clear(); this.now = now; this.day = day; at[0] = 1e9; }
    if (Math.hypot(x - at[0], y - at[1], up - at[2]) < STEP) return; at[0] = x; at[1] = y; at[2] = up; for (const p of pools) p.begin(); let room = this.rush ? 1e9 : ROOM, trunks = null;
    if (up - T.ground(x, y) < REACH) for (let i = Math.floor((x - REACH) / CELL); i <= (x + REACH) / CELL; i++) for (let j = Math.floor((y - REACH) / CELL); j <= (y + REACH) / CELL; j++) {
      if (Math.hypot((i + .5) * CELL - x, (j + .5) * CELL - y) > REACH) continue; const k = i * 65536 + j; let c = cells.get(k);
      if (!c) { if (--room < 0) continue; if (!trunks) { trunks = []; for (const t of city.near(x, y, REACH + 12)) for (let q = 0, o = t.trees; q < o.length; q += 6) if (Math.hypot(o[q] - x, o[q + 1] - y) < REACH + 12 && (this.trees.every || !(o[q + 5] & 64))) trunks.push([o[q], o[q + 1], Math.min(6, o[q + 4])]); } cells.set(k, c = this.fill(i, j, trunks.filter(([a, b, r]) => Math.hypot(a - (i + .5) * CELL, b - (j + .5) * CELL) < r * 1.2 + 3))); }
      for (const [p, u, v, z, a, s, h, tone, tilt] of c) { const g = Math.min(1, (REACH - Math.hypot(u - x, v - y)) / 5) * s; if (g > 0) pools[p].put(u, v, z, a, g, g * h, g, tone, tilt, false); }
    }
    for (const p of pools) p.end(); if (room < 0) at[0] = 1e9;
  }
}
