// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Holes in a closed model: looked at from all around, the nearest surface of any dot must show its front. Where it shows its back,
// the game draws nothing, and you look through the model at what lies behind it. Used by tests/marinas.test.js.
// Answers with the views that show a hole: [square metres, bearing and height of the view in degrees, where the hole is].
export function holes(shape, { dot = .03, around = 12, heights = [0, .15, .6], floor = .02 } = {}) {      // floor: what lies below it is under water
  const p = shape.toNonIndexed().attributes.position.array, n = p.length / 3, out = [], q = new Float32Array(n * 3);
  for (let a = 0; a < around; a++) for (const e of heights) {
    const A = (a + .13) / around * Math.PI * 2, c = Math.cos(A), s = Math.sin(A), D = [-c * Math.cos(e), -Math.sin(e), -s * Math.cos(e)], V = [-c * Math.sin(e), Math.cos(e), -s * Math.sin(e)]; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (let i = 0; i < n * 3; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2], u = -x * s + z * c, v = x * V[0] + y * V[1] + z * V[2]; q[i] = u; q[i + 1] = v; q[i + 2] = x * D[0] + y * D[1] + z * D[2]; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const W = Math.ceil((u1 - u0) / dot) + 3, H = Math.ceil((v1 - v0) / dot) + 3, near = new Float32Array(W * H).fill(1e9), back = new Int32Array(W * H).fill(-1);
    for (let o = 0; o < n * 3; o += 9) {
      const X = [q[o], q[o + 3], q[o + 6]].map((u) => (u - u0) / dot + 1), Y = [q[o + 1], q[o + 4], q[o + 7]].map((v) => (v - v0) / dot + 1), d = (X[1] - X[0]) * (Y[2] - Y[0]) - (Y[1] - Y[0]) * (X[2] - X[0]); if (Math.abs(d) < 1e-7) continue;
      const a1 = p[o + 3] - p[o], a2 = p[o + 4] - p[o + 1], a3 = p[o + 5] - p[o + 2], b1 = p[o + 6] - p[o], b2 = p[o + 7] - p[o + 1], b3 = p[o + 8] - p[o + 2], away = (a2 * b3 - a3 * b2) * D[0] + (a3 * b1 - a1 * b3) * D[1] + (a1 * b2 - a2 * b1) * D[2] > 0;
      for (let y = Math.ceil(Math.min(...Y)); y <= Math.max(...Y); y++) for (let x = Math.ceil(Math.min(...X)); x <= Math.max(...X); x++) {
        const s1 = ((x - X[0]) * (Y[2] - Y[0]) - (y - Y[0]) * (X[2] - X[0])) / d, s2 = ((X[1] - X[0]) * (y - Y[0]) - (Y[1] - Y[0]) * (x - X[0])) / d; if (s1 < 0 || s2 < 0 || s1 + s2 > 1 || p[o + 1] + s1 * a2 + s2 * b2 < floor) continue;
        const z = q[o + 2] + s1 * (q[o + 5] - q[o + 2]) + s2 * (q[o + 8] - q[o + 2]) + (away ? .002 : 0), k = y * W + x; if (z < near[k]) { near[k] = z; back[k] = away ? o : -1; }
      }
    }
    let size = 0, at = null; for (let k = W; k < W * H - W; k++) if (back[k] >= 0 && back[k - 1] >= 0 && back[k + 1] >= 0 && back[k - W] >= 0 && back[k + W] >= 0) { size += dot * dot; at ||= [...p.subarray(back[k], back[k] + 3)].map((v) => +v.toFixed(2)); }
    if (at) out.push([+size.toFixed(4), Math.round(A * 57.3), Math.round(e * 57.3), at]);
  }
  return out;
}
