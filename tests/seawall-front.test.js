// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Check the published lines together, across tile boundaries. The water is on the right of each run.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js';
import { Box3, Mesh, Raycaster, Triangle, Vector3 } from 'three';
import { runsOf, wallShape } from '../src/world/seawall.js';

const base = new URL('../public/data/vancouver/', import.meta.url);
const read = (name) => { const b = gunzipSync(readFileSync(new URL(name, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const { walls } = runsOf(read('seawall.bin')), man = JSON.parse(readFileSync(new URL('city.json', base)));

test('no automatic quay stands in the water in front of the seawall', () => {
  // The backing is inside the wall. Keep separate structures (a second mapped wall, a slope, a pier) out of this test.
  const cells = new Map(), key = (x, y) => Math.floor(x / 16) + 10000 * Math.floor(y / 16);
  const near = new Set(), [x0, y0] = man.grid;
  for (const wall of walls) for (const [x, y] of wall) for (const dx of [-16, 16]) for (const dy of [-16, 16])
    near.add(Math.floor((x - x0 + dx) / man.tile) + ',' + Math.floor((y - y0 + dy) / man.tile));
  for (const [i, j] of man.tiles) {
    if (!near.has(i + ',' + j)) continue;
    const d = read(`tiles/${i}_${j}.bin`);
    for (let k = 0, o = 0; k < d.shoren.length; o += d.shoren[k++] * 2) {
      if (d.shorek[k] !== 0) continue;
      for (let h = 0; h + 1 < d.shoren[k]; h++) {
        const [a, b, x, y] = [0, 1, 2, 3].map((t) => d.shore[o + h * 2 + t] / 50 + (t % 2 ? d.meta.y : d.meta.x));
        const u = x - a, v = y - b, l = Math.hypot(u, v);
        if (l < .01) continue;
        for (let rx = Math.floor(Math.min(a, x) / 16); rx <= Math.floor(Math.max(a, x) / 16); rx++)
          for (let ry = Math.floor(Math.min(b, y) / 16); ry <= Math.floor(Math.max(b, y) / 16); ry++) {
            const c = rx + 10000 * ry;
            if (!cells.has(c)) cells.set(c, []);
            cells.get(c).push({ a, b, u, v, l });
          }
      }
    }
  }
  // A half metre at a time, look along the outward normal for a parallel face beyond the cap and batter.
  const hits = [];
  for (const run of walls) {
    let length = 0, next = .25, count = 0;
    for (let k = 1; k < run.length; k++) {
      const [x, y] = run[k - 1], [X, Y] = run[k], l = Math.hypot(X - x, Y - y), tx = (X - x) / l, ty = (Y - y) / l;
      for (; next < length + l; next += .5) {
        const px = x + tx * (next - length), py = y + ty * (next - length), c = key(px, py);
        let hit = false;
        for (let j = -1; j <= 1 && !hit; j++) for (let i = -1; i <= 1 && !hit; i++) for (const { a, b, u, v, l } of cells.get(c + j * 10000 + i) || []) {
          const along = u * tx + v * ty;
          if (Math.abs(along) < .8 * l) continue;
          const t = ((px - a) * tx + (py - b) * ty) / along, out = (a + t * u - px) * ty - (b + t * v - py) * tx;
          if (t >= 0 && t <= 1 && out > .55 && out < 12) { hit = true; break; }
        }
        count = hit ? count + 1 : 0;
        if (count === 4) hits.push([Math.round(px), Math.round(py)]);      // at least 2 m, not a corner
      }
      length += l;
    }
  }
  assert.deepEqual(hits, []);
});

test('where the seawall steps the taller section closes both slits from the foot to the cap', () => {
  const run = [[0, 0, 1, -.5, 1], [2, 0, 3, -.5, 3], [4, 0, 3, -.5, 3], [6, 0, 1, -.5, 1]];
  // Draw only the high section, so both joints are also boundaries between meshes. Water is towards positive Z.
  const wall = new Mesh(wallShape(run, 1, 2, [0, 2, 4, 6]));
  for (const [x, dx] of [[-1, 1], [3, -1]]) for (const [height, out] of [[1, .48], [2.7, .1], [3.14, .25]]) {
    const ray = new Raycaster(new Vector3(x, height, out), new Vector3(dx, 0, 0), 0, 1.001);
    assert.ok(ray.intersectObject(wall).length, `open step from ${x} at height ${height}`);
  }
  wall.geometry.dispose(); wall.material.dispose();
});

test('the cap leaves the full width of each flight down to the shore open', () => {
  const { up } = JSON.parse(readFileSync(new URL('../cities/vancouver/models/outdoor-stairs.json', import.meta.url)));
  const blocked = [];
  for (const [, width, kind, , , x, y, X, Y] of up) {
    if (kind !== 3) continue;
    const l = Math.hypot(X - x, Y - y), u = (X - x) / l, v = (Y - y) / l;
    // In the frame of the steps, including the approach. The line can clear a slanting flight while the slab projects over it.
    const opening = new Box3(new Vector3(-width / 2, -.35, -100), new Vector3(width / 2, l, 100));
    for (const w of walls) for (let i = 1; i < w.length; i++) {
      const [a, b] = w[i - 1];
      if (Math.hypot(a - x, b - y) > l + width + 4) continue;
      const g = wallShape(w, i - 1, i, w.map((_, j) => j)), { position, stone } = g.attributes;
      const corner = (j) => {
        const dx = a + position.getX(j) - x, dy = b - position.getZ(j) - y;
        return new Vector3(dx * v - dy * u, dx * u + dy * v, position.getY(j));
      };
      for (let j = 0; j < g.index.count; j += 3) {
        const k = g.index.getX(j);
        if (stone.getZ(k) !== 0) continue;     // cap stone
        if (opening.intersectsTriangle(new Triangle(corner(k), corner(g.index.getX(j + 1)), corner(g.index.getX(j + 2))))) {
          blocked.push([x, y]); break;
        }
      }
    }
  }
  assert.deepEqual(blocked, []);
});
