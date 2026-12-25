// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The fine round net of water around the viewer, whose corners really go up and down. It is cut like a cake: only the slices that are
// in view and have water in them are drawn, so in a street far from the shore it costs nothing at all. In the other slices lies the flat sea.
import * as THREE from 'three';
import { FINE } from './swell.js';
const ROUND = 160, FIRST = 1.2, TAU = Math.PI * 2;
export const SLICES = 32; const WIDE = ROUND / SLICES;
const CELL = 20, LOOK = 4, STEP = 8;                   // m: a cell that has water in it or not, how close the looks into it are, and how far the viewer goes before the slices are looked at again
const HIGH = 1.6, REACH = CELL * .71 + STEP + 2;       // m: land lower than this above the sea may get wet from waves; what a cell and the way since the last look add
const WAVE = 6;                                        // m, no wave, splash or wake goes higher or lower than this

// Rings that grow with the distance, so that every wave is drawn with enough corners wherever it can be told apart. The triangles stand
// slice by slice and twice over: any run of slices, also one across the start of the circle, is one piece of the list.
export function disc() {
  // the middle stands a hand beside the eyes: a corner exactly below a level view has no distance at all, and the triangles around it lose everything they carry
  const pos = [.05, 0, .03], idx = [], grow = 1 + TAU / ROUND; let rings = 0; for (let r = FIRST; ; r = Math.min(FINE, r * grow)) { for (let k = 0; k < ROUND; k++) { const a = (k + rings % 2 / 2) / ROUND * TAU; pos.push(Math.cos(a) * r, 0, -Math.sin(a) * r); } rings++; if (r >= FINE) break; }
  for (let q = 0; q < SLICES * 2; q++) for (let j = -1; j < rings - 1; j++) for (let i = 0; i < WIDE; i++) { const k = (q * WIDE + i) % ROUND, n = (k + 1) % ROUND, a = 1 + j * ROUND, b = a + ROUND; if (j < 0) idx.push(0, 1 + k, 1 + n); else if (j % 2) idx.push(a + k, b + n, a + n, a + k, b + k, b + n); else idx.push(a + k, b + k, a + n, a + n, b + k, b + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
}

// the shortest run of slices that holds all the marked ones: [first, how many]
export function run(on) {
  let gap = 0, from = 0, some = false; for (let i = 0; i < SLICES; i++) some ||= !!on[i]; if (!some) return [0, 0];
  for (let i = 0; i < SLICES; i++) { if (!on[i]) continue; let n = 0; while (n < SLICES - 1 && !on[(i + 1 + n) % SLICES]) n++; if (n > gap || !n && !gap) { gap = n; from = (i + 1 + n) % SLICES; } } return gap ? [from, SLICES - gap] : [0, SLICES];
}

// where there is water around a place, for a sky (see skyline.js) that knows the ground
export class Shores {
  constructor(sky) { this.sky = sky; this.cells = new Map(); this.wet = new Uint8Array(SLICES); this.mask = 0; this.x = this.y = 1e9; }
  low(x, y) { const s = this.sky; return (s.inCity(x, y) ? s.t.ground(x, y) : s.farGround(x, y)) < s.sea + HIGH; }
  cell(i, j) { const k = i * 65536 + j; let w = this.cells.get(k); if (w === undefined) { w = false; for (let a = LOOK / 2; a < CELL && !w; a += LOOK) for (let b = LOOK / 2; b < CELL && !w; b += LOOK) w = this.low(i * CELL + a, j * CELL + b); if (this.cells.size > 40000) this.cells.clear(); this.cells.set(k, w); } return w; }
  // which slices have water in them, seen from x, y; mask says the same with one bit for each
  around(x, y) {
    if (Math.hypot(x - this.x, y - this.y) < STEP) return this.wet; this.look(x, y); this.mask = this.wet.reduce((m, v, q) => (v ? m | 1 << q : m), 0) >>> 0; return this.wet;
  }
  look(x, y) {
    this.x = x; this.y = y; const w = this.wet.fill(0), far = FINE + REACH, n = Math.ceil(far / CELL), ci = Math.floor(x / CELL), cj = Math.floor(y / CELL);
    for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) {
      const dx = (i + .5) * CELL - x, dy = (j + .5) * CELL - y, d = Math.hypot(dx, dy); if (d > far || !this.cell(i, j)) continue; if (d < REACH * 1.5) { w.fill(1); return; }
      const a = Math.atan2(dy, dx) / TAU * SLICES, half = Math.asin(REACH / d) / TAU * SLICES + .2; for (let q = Math.floor(a - half); q <= Math.floor(a + half); q++) w[(q + SLICES) % SLICES] = 1;
    }
  }
}

// one box around each slice, against what the camera sees
const box = new THREE.Box3(), cone = new THREE.Frustum(), both = new THREE.Matrix4(), on = new Uint8Array(SLICES);
const edges = Array.from({ length: SLICES }, (_, q) => { const b = new THREE.Box3().makeEmpty(), p = new THREE.Vector3(); for (let i = 0; i <= 4; i++) { const a = (q - .1 + i * .3) / SLICES * TAU; b.expandByPoint(p.set(Math.cos(a) * FINE * 1.01, 0, -Math.sin(a) * FINE * 1.01)); } b.expandByPoint(p.set(0, 0, 0)); b.min.y = -WAVE; b.max.y = WAVE; return b; });
export function slices(camera, at, wet) { cone.setFromProjectionMatrix(both.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem); for (let q = 0; q < SLICES; q++) on[q] = (!wet || wet[q]) && cone.intersectsBox(box.copy(edges[q]).translate(at)) ? 1 : 0; return run(on); }

export function net(material, shores) {
  const g = disc(), m = new THREE.Mesh(g, material), one = g.index.count / 2 / SLICES, at = new THREE.Vector3(); m.frustumCulled = false; g.setDrawRange(0, one * SLICES);
  m.onBeforeRender = (r, s, camera) => { const land = shores(), [from, n] = slices(camera, at.setFromMatrixPosition(m.matrixWorld), land && land.around(at.x, -at.z)); g.setDrawRange(from * one, n * one); }; return m;
}
