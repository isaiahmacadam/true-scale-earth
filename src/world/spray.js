// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Waves that hit something hard in strong wind: now and then one leaps up the stones of the seawall, or the rocks before it, and is
// blown inland as spray. Drops fly off the waves that fall over at the beaches too. Only where the wind has open water before it. Loaded when it blows for the first time. How high and how
// often is a guess.
import { exposed } from './swell.js'; import { PACE, SHORE, later } from './shore.js';
import { Wake } from './wake.js'; import { splatter } from './splash.js';

const FROM = 7.5, STRONG = 14, REACH = 70, TRIES = 14;      // m/s where it begins and where it is at its most; m around the viewer; places looked at in one step
const some = (a, b) => a + (b - a) * Math.random();

// Where the wind drives the water against a wall or rocks: null, or { x, y, z, side, high } just before them, with the way along them
// in radians and how far up it goes. On sand it only runs out, see shore.js. sky knows the heights (see skyline.js), a is the way the
// wind goes, x and y a place on the water before it, sand(x, y) tells where sand lies.
export function wall(sky, x, y, a, sand = () => false) {
  const c = Math.cos(a), s = Math.sin(a), z = sky.water(x, y); if (z === null || sky.lake?.(x, y) != null || exposed(x - c * 260, y - s * 260) < .4) return null;
  for (let d = 1; d < 13; d++) {
    const u = x + c * d, v = y + s * d; if (sky.water(u, v) !== null) continue; const rocks = sky.t.shore?.(u, v) != null, top = rocks ? 1 : sky.t.ground(u + c * 1.5, v + s * 1.5) - z; if (rocks ? sand(u, v) || sand(u + c * 3, v + s * 3) : top < .9 || top > 6) return null;
    let n = 0, m = 0; for (let k = 0; k < 16; k++) { const q = k * Math.PI / 8; if (sky.water(u + Math.cos(q) * 5, v + Math.sin(q) * 5) === null) { n += Math.cos(q); m += Math.sin(q); } }      // the land lies that way
    return n * c + m * s > 1.5 ? { x: u - c * .7, y: v - s * .7, z, side: Math.atan2(m, n) + Math.PI / 2, high: rocks ? .6 : 1 } : null;
  } return null;
}

// The crest of a wave falling over at a beach: how big it is there, 0 where none does. Read from the same map and the same clock as what is
// drawn, see COMING in shore.js. way: receives the direction to the shore.
export function breaking(x, y, way = [0, 0]) {
  const { image: { data, width: w, height: h } } = SHORE.uBeach.value, at = SHORE.uBeachAt.value, i = Math.round((x - at.x) * at.z * w - .5), j = Math.round((y - at.y) * at.w * h - .5); if (i < 1 || j < 1 || i > w - 2 || j > h - 2) return 0;
  const k = (j * w + i) * 4, wear = data[k] / 255, d = data[k + 1] / 255 * 80 - 16, deep = data[k + 2] / 51; if (wear < .5 || d < 2.5 || d > 30) return 0; const r = Math.sqrt(d + .05), off = later(x, y);
  for (const s of SHORE.uSwash.value) { if (s.y < 1.4) continue; const q = s.x - off + PACE * r; if (q < -.25 || q > .15 || s.y * .4 * wear < .55 * (deep + .12)) continue; const u = data[k - 3] - data[k + 5], v = data[k + 1 - w * 4] - data[k + 1 + w * 4], l = Math.hypot(u, v) || 1; way[0] = u / l; way[1] = v / l; return s.y * wear; } return 0;
}

// Most of it are small drops, some are puffs of mist that you only just see. Right before your eyes a drop is gone: there it would be a ball.
function fine(m) {
  Object.assign(m, { size: .3, opacity: .9 }); m.onBeforeCompile = (s) => {
    s.vertexShader = 'varying float vThin;\n' + s.vertexShader.replace('#include <logdepthbuf_vertex>', `float h = fract(float(gl_VertexID) * .618034); bool mist = h > .78; gl_PointSize *= mist ? 3.4 : .18 + .42 * h; vThin = (mist ? .17 : 1.) * smoothstep(.8, 3., -mvPosition.z); vThin *= min(1., gl_PointSize); gl_PointSize = max(1., gl_PointSize);\n#include <logdepthbuf_vertex>`);
    s.fragmentShader = 'varying float vThin;\n' + s.fragmentShader.replace('#include <map_particle_fragment>', '#include <map_particle_fragment>\ndiffuseColor.a *= vThin;');
  };
}

export class Spray {
  constructor(scene, sky, wind, sand) { this.sky = sky; this.wind = wind; this.sand = sand; this.wake = new Wake(scene, [], 1100); fine(this.wake.spray.material); this.rest = 1; this.late = []; this.way = [0, 0]; this.still = { a: 0, v: 0, fl: null }; }
  // x, y: where the viewer is
  update(dt, x, y) {
    const { wind, sky, late } = this, force = Math.min(1, (wind.mean - FROM) / (STRONG - FROM)); this.rest -= dt;
    if (force > 0 && this.rest <= 0) for (let i = 0; i < TRIES; i++) { const t = Math.random() * 6.283, r = REACH * Math.sqrt(Math.random()), w = wall(sky, x + Math.cos(t) * r, y + Math.sin(t) * r, wind.toward, this.sand); if (w) { this.hit(w, w.high * force * some(.55, 1)); this.rest = some(1.2, 5) / (.5 + force); break; } this.rest = .25; }
    // drops torn off the crests that fall over near the viewer
    if (force > 0) for (let i = Math.min(60, dt * 3000); i > 0; i--) {
      const t = Math.random() * 6.283, r = 45 * Math.sqrt(Math.random()), u = x + Math.cos(t) * r, v = y + Math.sin(t) * r, high = breaking(u, v, this.way); if (!high) continue; const [c, s] = this.way, z = sky.sea + .3 * high; splatter(u, v, z + .4, .2 * high);
      for (let n = 0; n < 8; n++) { const l = some(-1.6, 1.6), on = some(1.5, 4); this.wake.drop(u - s * l, v + c * l, z, c * on + Math.cos(wind.toward) * 1.5, s * on + Math.sin(wind.toward) * 1.5, some(.8, 3.4) * high * .6); }
    }
    for (let i = late.length; i--;) if ((late[i][0] -= dt) <= 0) { this.wake.drop(...late[i].slice(1)); late.splice(i, 1); }
    this.wake.update(this.still, dt);
  }
  // It runs along the wall for some metres: up first, then the wind takes it.
  hit({ x, y, z, side }, k) {
    splatter(x, y, z + 1 + k, k);
    const c = Math.cos(side), s = Math.sin(side), a = this.wind.toward, long = 2 + 4 * k, way = Math.random() < .5 ? 1 : -1; for (let i = 0, n = Math.round(200 + 500 * k); i < n; i++) { const l = some(-1, 1) * long, mid = 1 - Math.abs(l / long) ** 2 * .7, on = this.wind.mean * some(.12, .45); this.late.push([(l * way / long + 1) * .35 + Math.random() * .12, x + c * l, y + s * l, z + .1, Math.cos(a) * on + c * some(-.6, .6), Math.sin(a) * on + s * some(-.6, .6), (4 + 6 * k) * mid * (.3 + .7 * Math.random())]); }
  }
}
