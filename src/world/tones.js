// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The colours of the city as a mirror sees them: one small map with the colour of the walls and the height of the ground, a cell
// every 8 metres. Windows and wet streets look up there what stands across the street, see core/glass.js.
import * as THREE from 'three';
import { U } from '../core/shared.js';
import { CELL } from '../city/dabs.js';

export class Tones {
  constructor(terrain, [x0, y0, x1, y1]) {
    this.e = [x0, y0]; const w = this.w = Math.ceil((x1 - x0) / CELL), h = this.h = Math.ceil((y1 - y0) / CELL); this.kx = w / (x1 - x0); this.ky = h / (y1 - y0);
    const d = this.data = new Uint8Array(w * h * 4); for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 4) { d[k] = 158; d[k + 1] = 136; d[k + 2] = 80; d[k + 3] = Math.max(0, Math.min(255, Math.round(terrain.ground(x0 + (i + .5) / this.kx, y0 + (j + .5) / this.ky)))); }
    const t = this.map = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; U.uTone.value = t; this.wait = 0; this.new_ = false;
  }
  // the walls of one tile, as city/dabs.js lists them
  add({ dabs: b, x, y }) { for (let i = 0; i < b.length; i += 5) this.dab(x + b[i], y + b[i + 1], b[i + 2], b[i + 3], b[i + 4]); }
  dab(x, y, light, warm, glass) { const i = Math.floor((x - this.e[0]) * this.kx), j = Math.floor((y - this.e[1]) * this.ky); if (i < 0 || j < 0 || i >= this.w || j >= this.h) return; const k = (j * this.w + i) * 4, d = this.data; d[k] = Math.sqrt(Math.min(1, light)) * 255; d[k + 1] = 128 + Math.max(-1, Math.min(1, warm)) * 127; d[k + 2] = glass * 255; this.new_ = true; }
  // new tiles reach the graphics card a few at a time
  update(dt) { this.wait -= dt; if (this.new_ && this.wait <= 0) { this.new_ = false; this.wait = .8; this.map.needsUpdate = true; } }
}
