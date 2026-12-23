// The box for a part: turned like its longest wall, and as large as its floor. ring: corners in the tile's own metres.
export function blockOf(ring, z0, z1, front) {
  let L = 0, a = 0, A = 0; for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); A += p[0] * q[1] - q[0] * p[1]; if (l > L) { L = l; a = Math.atan2(q[1] - p[1], q[0] - p[0]); } }
  const c = Math.cos(a), s = Math.sin(a); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const [x, y] of ring) { const u = x * c + y * s, v = y * c - x * s; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  const w = Math.max(.5, u1 - u0), l = Math.max(.5, v1 - v0), k = Math.sqrt(Math.min(1, Math.max(.2, Math.abs(A) / 2 / (w * l)))), u = (u0 + u1) / 2, v = (v0 + v1) / 2;
  return { at: [u * c - v * s, z0, -(u * s + v * c), a], dim: [w * k, Math.max(.5, z1 - z0), l * k, front - z0] };
}
