// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Finds surfaces of different kinds that lie in the same place and face the same way. A graphics card can't tell which one is
// in front, so they take turns with every small move of the camera: that is what flickering roofs and walls are.
const CELL = 6, SAME = .012;                           // m: search squares, and the gap below which two surfaces count as one

// pos: nine numbers a triangle, y up. kind: one value a triangle; only different kinds are told apart by eye.
// Returns [area, x, y, z, triangle, other triangle] for every pair that can be seen, the largest first.
export function twins(pos, kind, { least = .02 } = {}) {
  const n = pos.length / 9, N = new Float64Array(n * 4), cells = new Map(), out = [], done = new Set();
  for (let t = 0, i = 0; t < n; t++, i += 9) {
    const ux = pos[i + 3] - pos[i], uy = pos[i + 4] - pos[i + 1], uz = pos[i + 5] - pos[i + 2], wx = pos[i + 6] - pos[i], wy = pos[i + 7] - pos[i + 1], wz = pos[i + 8] - pos[i + 2], x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx, l = Math.hypot(x, y, z); if (l < least * .1) continue;
    N.set([x / l, y / l, z / l, (x * pos[i] + y * pos[i + 1] + z * pos[i + 2]) / l], t * 4); const lo = [0, 1, 2].map((k) => Math.floor((Math.min(pos[i + k], pos[i + 3 + k], pos[i + 6 + k]) - .02) / CELL)), hi = [0, 1, 2].map((k) => Math.floor((Math.max(pos[i + k], pos[i + 3 + k], pos[i + 6 + k]) + .02) / CELL));
    for (let a = lo[0]; a <= hi[0]; a++) for (let b = lo[1]; b <= hi[1]; b++) for (let c = lo[2]; c <= hi[2]; c++) {
      // leave out the squares that a slanted triangle's box covers but its plane doesn't
      const d = N[t * 4] * (a + .5) * CELL + N[t * 4 + 1] * (b + .5) * CELL + N[t * 4 + 2] * (c + .5) * CELL - N[t * 4 + 3]; if (Math.abs(d) > CELL * .87 + .02) continue;
      const key = `${a},${b},${c}`, l = cells.get(key); l ? l.push(t) : cells.set(key, [t]);
    }
  }
  for (const l of cells.values()) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    const a = l[i], b = l[j], p = a * 4, q = b * 4; if (kind[a] === kind[b] || N[p] * N[q] + N[p + 1] * N[q + 1] + N[p + 2] * N[q + 2] < .9995) continue;
    const id = a * n + b; if (done.has(id)) continue; done.add(id);
    const s = shared(pos, N, a, b); if (!s || s[0] < least) continue; if (seen(pos, N, a, b, s)) out.push([...s, a, b]);
  }
  return out.sort((a, b) => b[0] - a[0]);
}

// the area that two triangles share, and its middle
function shared(pos, N, a, b) {
  const n = N.subarray(a * 4, a * 4 + 4), k = Math.abs(n[0]) > .7 ? 0 : Math.abs(n[1]) > .7 ? 1 : 2, U = k === 0 ? 1 : 0, W = k === 2 ? 1 : 2, tri = (t) => [0, 3, 6].map((i) => [pos[t * 9 + i + U], pos[t * 9 + i + W]]), size = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; s += p[i][0] * q[1] - q[0] * p[i][1]; } return s / 2; };
  let A = tri(a), B = tri(b); if (size(A) < 0) A.reverse(); if (size(B) < 0) B.reverse();
  for (let i = 0; i < 3 && B.length; i++) { const p = A[i], q = A[(i + 1) % 3], side = (v) => (q[0] - p[0]) * (v[1] - p[1]) - (q[1] - p[1]) * (v[0] - p[0]), o = []; B.forEach((v, j) => { const w = B[(j + 1) % B.length], s = side(v), t = side(w); if (s >= 0) o.push(v); if (s * t < 0) { const f = s / (s - t); o.push([v[0] + (w[0] - v[0]) * f, v[1] + (w[1] - v[1]) * f]); } }); B = o; }
  if (B.length < 3) return null; const area = size(B) / Math.abs(n[k]), u = B.reduce((s, v) => s + v[0], 0) / B.length, w = B.reduce((s, v) => s + v[1], 0) / B.length, on = (t) => (N[t * 4 + 3] - N[t * 4 + U] * u - N[t * 4 + W] * w) / N[t * 4 + k], ha = on(a), hb = on(b);
  if (Math.abs(ha - hb) * Math.abs(n[k]) > SAME) return null; const c = [0, 0, 0]; c[U] = u; c[W] = w; c[k] = ha; return [area, ...c];
}

// Something that lies inside a solid can't flicker: at least one way out of seven has to be open.
function seen(pos, N, a, b, [, x, y, z]) {
  const n = [N[a * 4], N[a * 4 + 1], N[a * 4 + 2]], e = Math.abs(n[1]) > .9 ? [1, 0, 0] : [0, 1, 0], r = [n[1] * e[2] - n[2] * e[1], n[2] * e[0] - n[0] * e[2], n[0] * e[1] - n[1] * e[0]], l = Math.hypot(...r), s = r.map((v) => v / l), t = [n[1] * s[2] - n[2] * s[1], n[2] * s[0] - n[0] * s[2], n[0] * s[1] - n[1] * s[0]], o = [x + n[0] * .02, y + n[1] * .02, z + n[2] * .02];
  for (let i = 0; i < 7; i++) { const g = i * 1.0472 + .3, f = i === 6 ? 0 : 1.1, d = [0, 1, 2].map((k) => n[k] + f * (s[k] * Math.cos(g) + t[k] * Math.sin(g))); if (d[1] > -.6 && !blocked(pos, o, d, a, b)) return true; } return false;
}
function blocked(pos, o, d, a, b) {
  for (let i = 0, t = 0; i < pos.length; i += 9, t++) {
    if (t === a || t === b) continue; const ux = pos[i + 3] - pos[i], uy = pos[i + 4] - pos[i + 1], uz = pos[i + 5] - pos[i + 2], wx = pos[i + 6] - pos[i], wy = pos[i + 7] - pos[i + 1], wz = pos[i + 8] - pos[i + 2], px = d[1] * wz - d[2] * wy, py = d[2] * wx - d[0] * wz, pz = d[0] * wy - d[1] * wx, det = ux * px + uy * py + uz * pz; if (Math.abs(det) < 1e-9) continue;
    const f = 1 / det, tx = o[0] - pos[i], ty = o[1] - pos[i + 1], tz = o[2] - pos[i + 2], u = (tx * px + ty * py + tz * pz) * f; if (u < 0 || u > 1) continue; const qx = ty * uz - tz * uy, qy = tz * ux - tx * uz, qz = tx * uy - ty * ux, v = (d[0] * qx + d[1] * qy + d[2] * qz) * f; if (v < 0 || u + v > 1) continue; const h = (wx * qx + wy * qy + wz * qz) * f; if (h > .001 && h < 60) return true;
  }
  return false;
}
