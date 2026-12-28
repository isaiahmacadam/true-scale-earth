// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Draws a head or a whole person small and without a graphics card, to compare a simpler shape with the near one (levels.mjs, tests/person-faces.test.js).
const N = 512, SUN = [.4767, .6674, .5721];
export const YAWS = [0, .5, -.5, 1.3, -1.3];

// m: a shape, ix: its triangles, rgba: its picture. -> G x G dots of red, green, blue and whether somebody is there. span: metres from top to bottom
export function render(m, ix, normal, rgba, yaw, top, G = 128, span = .32) {
  const z = new Float32Array(G * G).fill(-9), o = new Float32Array(G * G * 4), c = Math.cos(yaw), s = Math.sin(yaw), cy = top - span / 2 + .02;
  for (let t = 0; t < ix.length; t += 3) {
    const [A, B, C] = [0, 1, 2].map((k) => { const v = ix[t + k], x = m.position[3 * v] / 16000, y = m.position[3 * v + 1] / 16000, w = m.position[3 * v + 2] / 16000; return [((x * c - w * s) / span + .5) * G, (.5 - (y - cy) / span) * G, x * s + w * c, m.uv[2 * v] / 125, m.uv[2 * v + 1] / 125, normal[3 * v], normal[3 * v + 1], normal[3 * v + 2]]; }), area = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (Math.abs(area) < 1e-5) continue;
    for (let y = Math.max(0, Math.ceil(Math.min(A[1], B[1], C[1]) - .5)); y <= Math.min(G - 1, Math.max(A[1], B[1], C[1]) - .5); y++) for (let x = Math.max(0, Math.ceil(Math.min(A[0], B[0], C[0]) - .5)); x <= Math.min(G - 1, Math.max(A[0], B[0], C[0]) - .5); x++) {
      const b = ((x + .5 - A[0]) * (C[1] - A[1]) - (y + .5 - A[1]) * (C[0] - A[0])) / area, d = ((B[0] - A[0]) * (y + .5 - A[1]) - (B[1] - A[1]) * (x + .5 - A[0])) / area, a = 1 - b - d; if (a < 0 || b < 0 || d < 0) continue;
      const h = a * A[2] + b * B[2] + d * C[2], k = y * G + x; if (h <= z[k]) continue; const at = (i) => a * A[i] + b * B[i] + d * C[i], e = 4 * (Math.min(N - 1, at(4) | 0) * N + Math.min(N - 1, at(3) | 0)); if (rgba[e + 3] < 112) continue; z[k] = h;
      const n = [at(5), at(6), at(7)], l = Math.hypot(...n) || 1, light = .55 + .5 * Math.max(0, (n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2]) / l) + .12 * n[1] / l; for (let i = 0; i < 3; i++) o[4 * k + i] = rgba[e + i] * light; o[4 * k + 3] = 255;
    }
  }
  return o;
}

export function blur(o, G = 128, r = 2) {
  const t = new Float32Array(o.length), u = new Float32Array(o.length);
  for (const [a, b, d, e] of [[o, t, 1, G], [t, u, G, 1]]) for (let i = 0; i < G; i++) for (let k = 0; k < 4; k++) for (let j = 0; j < G; j++) { let s = 0, n = 0; for (let q = -r; q <= r; q++) if (j + q >= 0 && j + q < G) { s += a[4 * (i * e + (j + q) * d) + k]; n++; } b[4 * (i * e + j * d) + k] = s / n; }
  return u;
}

// Where the face is in such a picture: the corners with 2 in zone
export function mask(m, zone, yaw, top) {
  const uv = new Uint16Array(2 * m.n), rgba = new Uint8Array(N * N * 4); for (let v = 0; v < m.n; v++) uv[2 * v] = zone[v] === 2 ? 60000 : 100;
  for (let k = 0; k < rgba.length; k += 4) { rgba[k] = k / 4 % N > 400 ? 200 : 0; rgba[k + 3] = 255; } return blur(render({ ...m, uv }, m.index, m.normal, rgba, yaw, top));
}

// -> how far the colours of two pictures are apart: the worst hundredth, and the mean
export function apart(A, B, M) {
  const all = []; for (let i = 0; i < A.length; i += 4) if (A[i + 3] > 249 && M[i] > 70) all.push(Math.hypot(A[i] - B[i], A[i + 1] - B[i + 1], A[i + 2] - B[i + 2]));
  all.sort((a, b) => b - a); const k = Math.max(1, all.length * .01 | 0), sum = (l) => l.reduce((a, b) => a + b, 0); return [sum(all.slice(0, k)) / k, sum(all) / all.length];
}

// Where a simpler shape has a hole. An edge that lies under something in the near shape (skin under a collar, the scalp under the hair) may be pulled back until a gap opens,
// and then the inside of the head or of the clothes shows, black in the shade, or the dark hair of the layer below. sides: from where that is looked at, the head and the upper body
const H = 200, DEEP = .003, DARK = .6, ELSEWHERE = 36, AROUND = [...[0, .35, -.35, .8, -.8, 1.3, -1.3, 2.2, -2.2, 3.14].map((a) => [a, .08]), [0, .5], [3.14, .5], [.4, .4], [-.4, .4], [1.57, .3], [-1.57, .3]];
// wrong: what is seen there is shaded as if it faced away, as the game does it: both sides of a triangle are drawn, and the back of it takes the opposite shade
function layers(m, ix, rgba, [yaw, up], span, cy) {
  const c = Math.cos(yaw), s = Math.sin(yaw), d = Math.cos(up), e = Math.sin(up), P = new Float32Array(3 * m.n), z = new Float32Array(H * H).fill(-9), own = new Int32Array(H * H).fill(-1), wrong = new Uint8Array(H * H), shade = new Float32Array(H * H), spot = new Int32Array(H * H), Q = new Float32Array(m.n);
  for (let v = 0; v < m.n; v++) { const x = m.position[3 * v] / 16000, y = m.position[3 * v + 1] / 16000 - cy, w = m.position[3 * v + 2] / 16000, q = x * s + w * c; P[3 * v] = ((x * c - w * s) / span + .5) * H; P[3 * v + 1] = (.5 - (y * d - q * e) / span) * H; P[3 * v + 2] = q * d + y * e; Q[v] = (m.normal[3 * v] * s + m.normal[3 * v + 2] * c) * d + m.normal[3 * v + 1] * e; }
  for (let t = 0; t < ix.length; t += 3) {
    const u = ix[t], v = ix[t + 1], w = ix[t + 2], ax = P[3 * u], ay = P[3 * u + 1], bx = P[3 * v] - ax, by = P[3 * v + 1] - ay, cx = P[3 * w] - ax, cy = P[3 * w + 1] - ay, area = bx * cy - by * cx; if (Math.abs(area) < 1e-6) continue;
    for (let y = Math.max(0, Math.ceil(ay + Math.min(0, by, cy) - .5)); y <= Math.min(H - 1, ay + Math.max(0, by, cy) - .5); y++) for (let x = Math.max(0, Math.ceil(ax + Math.min(0, bx, cx) - .5)); x <= Math.min(H - 1, ax + Math.max(0, bx, cx) - .5); x++) {
      const px = x + .5 - ax, py = y + .5 - ay, b = (px * cy - py * cx) / area, g = (bx * py - by * px) / area, a = 1 - b - g; if (a < 0 || b < 0 || g < 0) continue;
      const k = y * H + x, h = a * P[3 * u + 2] + b * P[3 * v + 2] + g * P[3 * w + 2]; if (h <= z[k]) continue; const at = (j) => Math.min(N - 1, (a * m.uv[2 * u + j] + b * m.uv[2 * v + j] + g * m.uv[2 * w + j]) / 125 | 0), o = 4 * (at(1) * N + at(0)); if (rgba[o + 3] < 112) continue; z[k] = h; own[k] = t; wrong[k] = +((a * Q[u] + b * Q[v] + g * Q[w]) * (area > 0 ? -1 : 1) < -38); spot[k] = o / 4; shade[k] = (rgba[o] + rgba[o + 1] + rgba[o + 2]) / (wrong[k] ? 12 : 3);
    }
  }
  // over a little more than half a centimetre, so that a single dark hair is none
  const soft = new Float32Array(H * H).fill(-1), R = Math.round(.003 / span * H); for (let y = R; y < H - R; y++) for (let x = R; x < H - R; x++) { if (z[y * H + x] < -8) continue; let sum = 0, n = 0; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const k = (y + j) * H + x + i; if (z[k] > -8) { sum += shade[k]; n++; } } soft[y * H + x] = sum / n; }
  return { z, own, wrong, soft, spot };
}
export const sides = (m, rgba, top) => [[.36, top - .15], [.6, top - .45]].flatMap(([span, cy]) => AROUND.map((from) => ({ span, cy, from, near: layers(m, m.index, rgba, from, span, cy) })));
// Another layer shows, from elsewhere in the picture and much darker or lighter
const other = (a, b, k) => { const p = a.spot[k], q = b.spot[k], s = a.soft[k], t = b.soft[k]; return a.z[k] - b.z[k] > .001 && s >= 0 && t >= 0 && Math.max(s, t) > 6 && Math.min(s, t) < DARK * Math.max(s, t) && Math.hypot(p % N - q % N, (p / N | 0) - (q / N | 0)) > ELSEWHERE; };
// -> the biggest hole of the head and of the upper body in square centimetres, the biggest spot of both where another layer shows, and which triangles of the near shape would cover all that, with how much
export function holes(all, m, ix, rgba) {
  const worst = [0, 0, 0, 0], cover = new Map(); all.forEach(({ span, cy, from, near }, i) => {
    const o = layers(m, ix, rgba, from, span, cy), gap = new Uint8Array(H * H), dot = (span / H * 100) ** 2; for (let k = 0; k < H * H; k++) gap[k] = o.z[k] > -9 && o.wrong[k] && !near.wrong[k] && near.z[k] - o.z[k] > DEEP ? 1 : other(near, o, k) ? 3 : 0;
    for (let k = 0; k < H * H; k++) if (gap[k]) { const one = [k], kind = gap[k]; gap[k] = 0; for (let q = 0; q < one.length; q++) for (const j of [one[q] - 1, one[q] + 1, one[q] - H, one[q] + H]) if (gap[j] === kind) { gap[j] = 0; one.push(j); } const size = one.length * dot, part = (i < AROUND.length ? 0 : 1) + kind - 1; worst[part] = Math.max(worst[part], size); if (size > .25) for (const j of one) cover.set(near.own[j], (cover.get(near.own[j]) ?? 0) + dot); }
  }); return { worst, cover };
}

// Where somebody can look right through: an opening in the simpler shape that the near one fills, enclosed by the person all around. What lies open to the outside is the outline, and that may be plainer.
// So is the air between an arm and the body: an arm neither makes nor closes an opening's edge. Seen level from all around, the head and the chest, one dot for every dot metres
const TALL = .8, WIDE = .56, arm = (j) => j > 7 && j < 17 || j > 21 && j < 31;
function filled(m, ix, rgba, yaw, top, dot, own) {      // -> 1: somebody, 2: only an arm. own: takes down which triangle
  const W = Math.round(WIDE / dot), T = Math.round(TALL / dot), o = new Uint8Array(W * T), c = Math.cos(yaw) / 16000 / dot, s = Math.sin(yaw) / 16000 / dot, X = new Float32Array(m.n), Y = new Float32Array(m.n), limb = new Uint8Array(m.n);
  for (let v = 0; v < m.n; v++) { X[v] = m.position[3 * v] * c - m.position[3 * v + 2] * s + W / 2; Y[v] = (top + .02 - m.position[3 * v + 1] / 16000) / dot; let w = 0; for (let k = 0; k < 4; k++) if (arm(m.joint[4 * v + k])) w += m.weight[4 * v + k]; limb[v] = +(w > 32767); }
  for (let t = 0; t < ix.length; t += 3) {
    const u = ix[t], v = ix[t + 1], w = ix[t + 2], ax = X[u], ay = Y[u], bx = X[v] - ax, by = Y[v] - ay, cx = X[w] - ax, cy = Y[w] - ay, area = bx * cy - by * cx, kind = limb[u] && limb[v] && limb[w] ? 2 : 1; if (Math.abs(area) < 1e-6) continue;
    const low = Math.max(0, Math.ceil(ay + Math.min(0, by, cy) - .5)), high = Math.min(T - 1, ay + Math.max(0, by, cy) - .5), db = cy / area, dg = -by / area, start = ax + Math.min(0, bx, cx) - .5, end = ax + Math.max(0, bx, cx) - .5;
    const u0 = m.uv?.[2 * u], u1 = m.uv?.[2 * u + 1], v0 = m.uv?.[2 * v] - u0, v1 = m.uv?.[2 * v + 1] - u1, w0 = m.uv?.[2 * w] - u0, w1 = m.uv?.[2 * w + 1] - u1, thin = rgba && m.uv;
    for (let y = low; y <= high; y++) {      // from the first to the last dot of this row that lies inside
      const py = y + .5 - ay, b0 = ((.5 - ax) * cy - py * cx) / area, g0 = (bx * py - by * (.5 - ax)) / area; let left = start, right = end;
      if (db > 0) left = Math.max(left, -b0 / db); else if (db < 0) right = Math.min(right, -b0 / db); else if (b0 < 0) continue;
      if (dg > 0) left = Math.max(left, -g0 / dg); else if (dg < 0) right = Math.min(right, -g0 / dg); else if (g0 < 0) continue;
      const da = db + dg, a0 = 1 - b0 - g0; if (da > 0) right = Math.min(right, a0 / da); else if (da < 0) left = Math.max(left, a0 / da); else if (a0 < 0) continue;
      right = Math.min(W - 1, right); for (let x = Math.max(0, Math.ceil(left)), at = y * W + x; x <= right; x++, at++) {
        if (o[at] === 1 || o[at] === kind) continue; if (thin) { const b = b0 + x * db, g = g0 + x * dg, i = Math.min(N - 1, (u0 + b * v0 + g * w0) / 125 | 0), j = Math.min(N - 1, (u1 + b * v1 + g * w1) / 125 | 0); if (rgba[4 * (j * N + i) + 3] < 112) continue; }
        o[at] = kind; if (own) own[at] = t;
      }
    }
  } return { o, W, T };
}
// from: how many directions in half a circle, more than that show the same mirrored. rgba: the picture, or nothing if it shall not matter where hair is thin
export function around(near, rgba, top, from = 36, dot = .001) { return Array.from({ length: from }, (_, i) => { const yaw = i * Math.PI / from; const { o, W, T } = filled(near, near.index, rgba, yaw, top, dot); let own; return { yaw, top, dot, near: o, by: () => { if (!own) filled(near, near.index, rgba, yaw, top, dot, own = new Int32Array(W * T)); return own; } }; }); }
// -> the biggest opening in square centimetres, where it is narrower than three dots it doesn't count. where: the direction in degrees, to the right and how high, in metres. cover: which triangles of the near shape would close all that, with how much
export function openings(all, m, ix, rgba) {
  let worst = 0, sum = 0, where, line; const cover = new Map(); for (const { yaw, top, dot, near, by } of all) {
    const { o, W, T } = filled(m, ix, rgba, yaw, top, dot), n = W * T, out = line ??= new Int32Array(n), empty = (k) => { if (o[k] !== 1 && o[k] < 3) { o[k] += 3; out[q++] = k; } }; let q = 0;      // from 3 on: outside
    for (let x = 0; x < W; x++) { empty(x); empty(n - W + x); } for (let y = 0; y < T; y++) { empty(y * W); empty(y * W + W - 1); }
    for (let i = 0; i < q; i++) { const k = out[i]; if (k >= W) empty(k - W); if (k < n - W) empty(k + W); if (k % W) empty(k - 1); if (k % W < W - 1) empty(k + 1); }
    const gap = new Uint8Array(n), wide = (k) => { for (const r of [k - W, k, k + W]) if (!gap[r - 1] || !gap[r] || !gap[r + 1]) return false; return true; }, found = []; for (let k = 0; k < n; k++) if (!o[k] && near[k] === 1) { gap[k] = 1; found.push(k); }
    const core = found.filter(wide); for (const k of core) if (gap[k]) { const one = [k]; gap[k] = 0; for (let i = 0; i < one.length; i++) for (const j of [one[i] - 1, one[i] + 1, one[i] - W, one[i] + W]) if (gap[j]) { gap[j] = 0; one.push(j); } const size = one.length * dot * dot * 1e4; sum += size; for (const j of one) { const t = by()[j]; cover.set(t, (cover.get(t) ?? 0) + dot * dot * 1e4); } if (size > worst) { worst = size; where = [Math.round(yaw * 180 / Math.PI), +((k % W + .5 - W / 2) * dot).toFixed(3), +(top + .02 - (k / W | 0) * dot).toFixed(3)]; } }
  } return { worst, sum, where, cover };
}
