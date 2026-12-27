// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Measure the footprint, before wear and before cutting the pattern out of a symbol.
// Sample 16 equal areas of each triangle. At stacked streets use the closest floor.
// Only the part in this tile is counted here. check-paint checks the edge transfers.
import * as THREE from 'three';
import { groundMaterial } from '../src/core/materials.js';
import { rule } from '../tests/glsl.js';

const shader = { ...THREE.ShaderLib.standard, uniforms: {}, batching: true };
groundMaterial().onBeforeCompile(shader);
const street = rule(shader.fragmentShader.match(/float onStreet\([^]*?\n}/)[0] + 'return onStreet(m, deck, bike, dz);', 'm', 'deck', 'bike', 'dz');
const road = 'white dashes yellow zebra crossing yellow-dashes stop edge'.split(' '), bike = 'bike-edge bike-middle bike green squares shared blocks'.split(' ');
const material = 'road sidewalk grass path sand alley bike plaza gravel forest turf paved kerb granite concrete planks metal deck seawalk band brickwalk pebble brick fan slab boards setts blockroad brickroad stripe crossbrick shorerock shoresand'.split(' ');
const kind = (code) => (code & 32 ? bike : road)[code & 15] || 'arrow';
const point = (p, i) => [p[3 * i], -p[3 * i + 2], p[3 * i + 1]];
const cross = (x, y, u, v) => x * v - y * u;
const step = (x) => Math.floor(x / 4);
function floors({ pos, idx, mat, nor }) {
  const cells = [];
  for (let n = 0; n < idx.length; n += 3) {
    const k = idx[n];
    if (nor[k * 4 + 1] <= 0) continue;
    const [x, y, z] = point(pos, k), [a, b, c] = point(pos, idx[n + 1]), [u, v, w] = point(pos, idx[n + 2]);
    const area = cross(a - x, b - y, u - x, v - y);
    if (area <= 0) continue;
    const t = { x, y, z, a: a - x, b: b - y, c: c - z, u: u - x, v: v - y, w: w - z, area, m: mat[k * 4] };
    for (let j = step(Math.min(y, b, v)); j <= step(Math.max(y, b, v)); j++) {
      for (let i = step(Math.min(x, a, u)); i <= step(Math.max(x, a, u)); i++) (cells[100 * j + i] ||= []).push(t);
    }
  }
  return (x, y, z) => {
    let floor = null;
    for (const t of cells[100 * step(y) + step(x)] || []) {
      const a = cross(x - t.x, y - t.y, t.u, t.v) / t.area, b = cross(t.a, t.b, x - t.x, y - t.y) / t.area;
      if (a < 0 || b < 0 || a + b > 1) continue;
      const dz = z - (t.z + a * t.c + b * t.w);
      if (!floor || Math.abs(dz) < Math.abs(floor.dz)) floor = { m: t.m, dz };
    }
    return floor;
  };
}

function samples([x, y, z], [a, b, c], [u, v, w], visit) {
  const area = Math.abs(cross(a - x, b - y, u - x, v - y)) / 32;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4 - i; j++) for (let k = 1; k <= (i + j < 3 ? 2 : 1); k++) {
    const s = (i + k / 3) / 4, t = (j + k / 3) / 4;
    const X = x + s * (a - x) + t * (u - x), Y = y + s * (b - y) + t * (v - y);
    if (X >= 0 && Y >= 0 && X < 400 && Y < 400) visit(X, Y, z + s * (c - z) + t * (w - z), area);
  }
}

export function areas(d, ground, marks, before, rows, fail) {
  const floor = floors(ground);
  const row = (code, m) => {
    const name = kind(code) + ' / ' + (material[m] || 'gap');
    return rows[name] ||= { strips: 0, hidden: 0, strokes: 0, unpainted: 0, painted: 0 };
  };
  if (before) {
    const { starts, idx, pos } = before;
    if (!starts) throw new Error('The strip worker must return paint.starts, the first index of each mark');
    for (let k = 0; k < starts.length; k++) for (let n = starts[k]; n < (starts[k + 1] ?? idx.length); n += 3) {
      samples(point(pos, idx[n]), point(pos, idx[n + 1]), point(pos, idx[n + 2]), (x, y, z, size) => {
        const f = floor(x, y, z), r = row(d.markk[k], f?.m);
        r.strips += size; if (f?.dz < 0) r.hidden += size;
      });
    }
  }
  marks.forEach((list, k) => {
    for (const [x, y, u, v, a, b, flags, z] of list) {
      const deck = !!(flags & 16), bike = !!(flags & 32);
      const visit = (X, Y, Z, size) => {
        const f = floor(X, Y, Z), m = f?.m, r = row(d.markk[k], m);
        r.strokes += size;
        if (f && street(m, deck, bike, -f.dz)) { r.painted += size; return; }
        r.unpainted += size;
        // A symbol sometimes runs over the edge into a lawn. Only a missing
        // stroke on its own street, track or paved way is a paint failure.
        const paving = m === 0 || m >= 26 && m <= 30 || m === 5 || m === 6 || bike && (m === 18 || m === 19 || m === 24);
        if (paving && Math.abs(f.dz) < .4 || m === 17 && deck) fail(k, 'missing on ' + material[m]);
      };
      if ((flags & 15) === 8) samples([x, y, z], [u, v, z], [a, b, z], visit);
      else {
        const p = (s, t) => [x + s * u + t * v, y + s * v - t * u, z];
        const A = p(-a, b), B = p(a, b), C = p(a, -b), D = p(-a, -b);
        samples(A, B, C, visit); samples(A, C, D, visit);
      }
    }
  });
}
