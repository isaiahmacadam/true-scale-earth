// The lie of the land where the detailed city has not arrived yet, so that no part of town looks drowned while it loads, or on
// a phone that keeps only the tiles around you. One coarse piece per tile, a little too low, which goes as soon as the tile is there.
import * as THREE from 'three';

const N = 16, LOW = 1.2, SHORE = .8;        // squares per side of a tile; metres below the real ground; height above the sea at which land begins

const inside = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };

// city: the tiles. terrain: heights. mat: the material of the land around the city, whose `town` says how built-up a corner is
export function standIn(man, city, terrain, mat) {
  const M = N + 1, S = man.tile / N, count = city.index.length, pos = new Float32Array(count * M * M * 3), town = new Float32Array(count * M * M), all = new Uint32Array(count * N * N * 6), sea = man.seaLevel, first = new Map();
  const parks = (man.parks || []).map((p) => ({ p, box: [0, 1].flatMap((k) => { const v = p.filter((_, i) => i % 2 === k); return [Math.min(...v), Math.max(...v)]; }) }));
  const park = (x, y) => parks.some(({ p, box }) => x >= box[0] && x <= box[1] && y >= box[2] && y <= box[3] && inside(p, x, y));
  city.index.forEach((t, n) => {
    const x0 = t.cx - man.tile / 2, y0 = t.cy - man.tile / 2, v0 = n * M * M; let k = n * N * N * 6; first.set(t.id, k);
    for (let j = 0, v = v0; j < M; j++) for (let i = 0; i < M; i++, v++) { const x = x0 + i * S, y = y0 + j * S, z = terrain.ground(x, y); pos.set([x, z > sea + SHORE ? Math.max(sea + .1, z - LOW) : sea - 3, -y], v * 3); town[v] = park(x, y) ? 0 : .85; }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = v0 + j * M + i, b = a + M; all.set([a, a + 1, b + 1, a, b + 1, b], k); k += 6; }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('town', new THREE.BufferAttribute(town, 1)); g.setIndex(new THREE.BufferAttribute(all, 1)); g.computeVertexNormals();
  const drawn = g.index = new THREE.BufferAttribute(all.slice(), 1), mesh = new THREE.Mesh(g, mat), size = N * N * 6; mesh.frustumCulled = false; mesh.receiveShadow = false; let left = count;
  const shown = new Set(first.keys());
  // shows or hides the piece of one tile
  mesh.userData.show = (id, on) => {
    if (shown.has(id) === on || !first.has(id)) return; const k = first.get(id); on ? shown.add(id) : shown.delete(id); left += on ? 1 : -1;
    if (on) drawn.array.set(all.subarray(k, k + size), k); else drawn.array.fill(0, k, k + size);
    drawn.addUpdateRange(k, size); drawn.needsUpdate = true; mesh.visible = left > 0;
  };
  for (const id of city.tiles.keys()) mesh.userData.show(id, false); return mesh;
}
