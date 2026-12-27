// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The lie of the land where the detailed city has not arrived yet, so that no part of town looks drowned while it loads, or on
// a phone that keeps only the tiles around you. One coarse piece per tile, a little too low, which goes as soon as the tile is there.
import * as THREE from 'three';
import { reach } from './far.js';

const N = 16, LOW = 1.2, SHORE = .8, UNIT = .25, MOST = 65536 / (N + 1) ** 2 | 0;        // squares per side of a tile; metres below the real ground; height above the sea at which land begins; steps of a corner's place in m; tiles in one shape, so that its corners can be counted in 2 bytes

const inside = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };

// city: the tiles. terrain: heights. mat: the material of the land around the city, which knows from `reach` how built-up a corner is
export function standIn(man, city, terrain, mat) {
  const M = N + 1, S = man.tile / N, sea = man.seaLevel, low = sea + .1, size = N * N * 6, first = new Map(), group = new THREE.Group(), cx = man.extent[0] + man.extent[2] >> 1, cy = man.extent[1] + man.extent[3] >> 1;
  const parks = (man.parks || []).map((p) => ({ p, box: [0, 1].flatMap((k) => { const v = p.filter((_, i) => i % 2 === k); return [Math.min(...v), Math.max(...v)]; }) }));
  const park = (near, x, y) => near.some(({ p, box }) => x >= box[0] && x <= box[1] && y >= box[2] && y <= box[3] && inside(p, x, y));
  for (let from = 0; from < city.index.length; from += MOST) {
    const tiles = city.index.slice(from, from + MOST), n = tiles.length * M * M, pos = new Float32Array(n * 3), P = new Int16Array(n * 4), D = new Int8Array(n * 4), town = new Float32Array(n), all = new Uint16Array(tiles.length * size);
    const g = new THREE.BufferGeometry(), mesh = new THREE.Mesh(g, mat), part = { mesh, all, left: tiles.length };
    tiles.forEach((t, m) => {
      const x0 = t.cx - man.tile / 2, y0 = t.cy - man.tile / 2, v0 = m * M * M, near = parks.filter(({ box: [w, e, s, n] }) => w <= x0 + man.tile && e >= x0 && s <= y0 + man.tile && n >= y0); let k = m * size; first.set(t.id, { part, k });
      for (let j = 0, v = v0; j < M; j++) for (let i = 0; i < M; i++, v++) { const x = x0 + i * S, y = y0 + j * S, z = terrain.ground(x, y); pos.set([x - cx, z > sea + SHORE ? Math.max(0, z - LOW - low) : -3.1, cy - y], v * 3); town[v] = reach(park(near, x, y) ? 0 : .85); }
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = v0 + j * M + i, b = a + M; all.set([a, a + 1, b + 1, a, b + 1, b], k); k += 6; }
    });
    // slopes from the exact places, then 12 bytes a corner: the place in quarters of a metre from the middle of the city, and the direction, whose length says how built-up it is
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(all, 1)); g.computeVertexNormals(); const nor = g.attributes.normal.array;
    for (let v = 0; v < n; v++) for (let e = 0; e < 3; e++) { P[v * 4 + e] = Math.round(pos[v * 3 + e] / UNIT); D[v * 4 + e] = Math.round(nor[v * 3 + e] * town[v]); }
    g.setAttribute('position', new THREE.BufferAttribute(P, 4)); g.setAttribute('normal', new THREE.BufferAttribute(D, 4, true)); g.index = new THREE.BufferAttribute(all.slice(), 1); g.computeBoundingSphere();
    mesh.position.set(cx, low, -cy); mesh.scale.setScalar(UNIT); mesh.receiveShadow = false; group.add(mesh);
  }
  const shown = new Set(first.keys());
  // shows or hides the piece of one tile
  group.userData.show = (id, on) => {
    if (shown.has(id) === on || !first.has(id)) return; const { part, k } = first.get(id), drawn = part.mesh.geometry.index; on ? shown.add(id) : shown.delete(id); part.left += on ? 1 : -1;
    if (on) drawn.array.set(part.all.subarray(k, k + size), k); else drawn.array.fill(0, k, k + size);
    drawn.addUpdateRange(k, size); drawn.needsUpdate = true; part.mesh.visible = part.left > 0;
  };
  for (const id of city.tiles.keys()) group.userData.show(id, false); return group;
}
