// The colours of the city as a mirror sees them: one small map with the colour of the walls and the height of the ground, a cell
// every 8 metres. Windows and wet streets look up there what stands across the street, see core/glass.js.
import * as THREE from 'three';
import { U } from '../core/shared.js';
import { STYLE } from '../city/styles.js';

const CELL = 8, IN = 1.6;                               // metres; a wall colours the cell this far behind it
// how much of a wall is glass, by its style
export const GLASS = Object.fromEntries(Object.entries({ condo: .75, glassoffice: .92, slab: .45, brick: .30, stucco: .28, house: .15, ribbon: .5, shed: .06, stone: .32 }).map(([k, v]) => [STYLE[k], v]));

export class Tones {
  constructor(terrain, [x0, y0, x1, y1]) {
    this.e = [x0, y0]; const w = this.w = Math.ceil((x1 - x0) / CELL), h = this.h = Math.ceil((y1 - y0) / CELL); this.kx = w / (x1 - x0); this.ky = h / (y1 - y0);
    const d = this.data = new Uint8Array(w * h * 4); for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 4) { d[k] = 158; d[k + 1] = 136; d[k + 2] = 80; d[k + 3] = Math.max(0, Math.min(255, Math.round(terrain.ground(x0 + (i + .5) / this.kx, y0 + (j + .5) / this.ky)))); }
    const t = this.map = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; U.uTone.value = t; this.wait = 0; this.new_ = false;
  }
  // The walls of one tile: brightness (as a square root), how warm the colour is (the middle is grey), share of glass.
  add({ build: b, x, y }) {
    const { pos, nor, sty, col, idx } = b; for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t], c = a * 4; if (Math.abs(nor[c + 1]) > 60 || col[c + 3] > 127) continue; let lo = a, hi = a, far = 0;      // roofs and floors are left out; the two corners that lie furthest apart are the run of the wall
      for (const [p, q] of [[a, idx[t + 1]], [idx[t + 1], idx[t + 2]], [idx[t + 2], a]]) { const l = Math.hypot(pos[p * 3] - pos[q * 3], pos[p * 3 + 2] - pos[q * 3 + 2]); if (l > far) { far = l; lo = p; hi = q; } }
      if (far < .5) continue; const [r, g, l] = [col[c] / 255, col[c + 1] / 255, col[c + 2] / 255], light = Math.sqrt(.3 * r * r + .5 * g * g + .2 * l * l), warm = (r * r - l * l) / Math.max(r * r + l * l, .02), n = Math.ceil(far / (CELL * .7));
      for (let s = 0; s <= n; s++) { const f = s / n, px = x + pos[lo * 3] + (pos[hi * 3] - pos[lo * 3]) * f - nor[c] / 127 * IN, py = y - pos[lo * 3 + 2] - (pos[hi * 3 + 2] - pos[lo * 3 + 2]) * f + nor[c + 2] / 127 * IN; this.dab(px, py, light, warm, GLASS[sty[c]] ?? .3); }
    }
  }
  dab(x, y, light, warm, glass) { const i = Math.floor((x - this.e[0]) * this.kx), j = Math.floor((y - this.e[1]) * this.ky); if (i < 0 || j < 0 || i >= this.w || j >= this.h) return; const k = (j * this.w + i) * 4, d = this.data; d[k] = Math.sqrt(Math.min(1, light)) * 255; d[k + 1] = 128 + Math.max(-1, Math.min(1, warm)) * 127; d[k + 2] = glass * 255; this.new_ = true; }
  // new tiles reach the graphics card a few at a time
  update(dt) { this.wait -= dt; if (this.new_ && this.wait <= 0) { this.new_ = false; this.wait = .8; this.map.needsUpdate = true; } }
}
