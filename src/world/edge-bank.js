// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// 3D made with: GPT Astra 6.3
// Close the exposed side of the city. The coarser land outside is deliberately lower:
// raising its corners would move the ground under the houses for hundreds of metres.
import * as THREE from 'three';
import { patch } from '../core/shared.js';

const KERB = .15, UNDER = .5, ERROR = .04, LIP = .01;      // metres above the bare ground, below the outer land, allowed in a straight run, and tucked behind the fine triangles

// Read both outlines from the meshes themselves. The stand-in has its own scale and
// rounding, and the outer land has moved some of its corners onto the city boundary.
function outline(root, [x0, y0, x1, y1], sea) {
  const lines = [x1 - x0, y1 - y0, x1 - x0, y1 - y0].map((n) => new Float32Array(n + 1).fill(NaN));
  root.traverse((m) => {
    if (!m.isMesh) return;
    const p = m.geometry.attributes.position, s = m.scale, o = m.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) * s.x + o.x, y = -(p.getZ(i) * s.z + o.z);
      if (x !== x0 && x !== x1 && y !== y0 && y !== y1 || x < x0 || x > x1 || y < y0 || y > y1) continue;
      const z = p.getY(i) * s.y + o.y;
      if (y === y0) lines[0][x - x0] = z;
      if (x === x1) lines[1][y - y0] = z;
      if (y === y1) lines[2][x1 - x] = z;
      if (x === x0) lines[3][y1 - y] = z;
    }
  });
  for (const line of lines) {
    let a = -1;
    for (let b = 0; b < line.length; b++) if (!Number.isNaN(line[b])) {
      if (a >= 0) for (let i = a + 1; i < b; i++) line[i] = line[a] + (line[b] - line[a]) * (i - a) / (b - a);
      a = b;
    }
    for (let i = 0; i < line.length; i++) if (!(line[i] > sea)) line[i] = sea;
  }
  return lines;
}

// Keep the bends in either outline. The small overlap at the top is on the
// outward face only, so the bank can never stand up in front of a road.
function strip(top, low, a, b, add) {
  let error = ERROR, at;
  for (let i = a + 1; i < b; i++) {
    const t = (i - a) / (b - a), d = Math.max(Math.abs(top[i] - top[a] - (top[b] - top[a]) * t), Math.abs(low[i] - low[a] - (low[b] - low[a]) * t));
    if (d > error) { at = i; error = d; }
  }
  if (at === undefined) add(b);
  else { strip(top, low, a, at, add); strip(top, low, at, b, add); }
}

export function edgeBank(man, terrain, early, land, across) {
  const { extent, seaLevel: sea } = man, [x0, y0, x1, y1] = extent, pos = [], nor = [], idx = [];
  const upper = outline(early, extent, sea), lower = outline(land, extent, sea);
  // The detailed shore has its own edge. Never put a second wall in front of it.
  const covered = (x, y) => across && x >= across[0] && y >= across[1] && x <= across[2] && y <= across[3];
  const within = (x, a, b) => Math.max(a + .005, Math.min(b - .005, x));
  const sides = [[x0, y0, 1, 0], [x1, y0, 0, 1], [x1, y1, -1, 0], [x0, y1, 0, -1]];
  sides.forEach(([ox, oy, dx, dy], k) => {
    const top = upper[k], low = lower[k];
    const pair = (i) => {
      const x = ox + dx * i, y = oy + dy * i;
      pos.push(x, low[i] - UNDER, -y, x, top[i] + ERROR + LIP, -y);
      nor.push(dy, 0, dx, dy, 0, dx);
    };
    const more = (i) => { const a = pos.length / 3 - 2; pair(i); idx.push(a, a + 2, a + 3, a, a + 3, a + 1); };
    // The water mask describes square metres. Ask on the dry side of both ends
    // of a run, including its very last metre. A deck isn't the ground beneath it.
    const height = (i) => terrain.ground(within(ox + dx * i, x0, x1), within(oy + dy * i, y0, y1));
    let start = -1;
    for (let i = 0; i < top.length; i++) {
      const h = i + 1 < top.length && !covered(ox + dx * (i + .5), oy + dy * (i + .5)) ? height(i + .005) : -Infinity;
      // A sea-level entry in the Float32 outline can round down below sea.
      if (h > sea && h > low[i]) {
        top[i] = Math.max(top[i], h + KERB);
        if (start < 0) start = i;
      } else if (start >= 0) {
        top[i] = Math.max(top[i], height(i - .005) + KERB);
        pair(start); strip(top, low, start, i, more); start = -1;
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Int8BufferAttribute(nor, 3)); g.setIndex(idx);
  // Give a house wall flush with the cut the nearer depth. Sample the two
  // colours of the far land along the bank and up it.
  const mat = patch(new THREE.MeshStandardMaterial({ roughness: 1, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), {
    key: 'edgeBank', noCityShadow: true, fColor: `
      vec2 bank_ = vec2(vW.x + vW.z, vW.y);
      diffuseColor.rgb = mix(vec3(.055, .078, .038), vec3(.135, .13, .12), fbm(bank_ * .08)) * mix(1., .75, uWet);`,
  });
  g.computeBoundingSphere();
  const bank = new THREE.Mesh(g, mat); bank.updateMatrixWorld(); bank.matrixAutoUpdate = false;
  return bank;
}
