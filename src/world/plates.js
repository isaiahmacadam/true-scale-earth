// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Sculptures of bent sheet metal: plates that taper, curl like a piece of a cone and end in horns, tubes, and round caps. Every plate is seen from both sides.
// 3D made with: Claude Opus 5.6
const sub = (a, b) => a.map((v, k) => v - b[k]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const { PI, cos, sin, min } = Math;

// pt turns a place of the sculpture, [x, y, z], into one of the city
export function plates(s, pt) {
  const skin = (rows, style, both = true) => { const pos = [], P = (p) => { const [x, y, z] = pt(p); return [x, z, -y]; }, Q = rows.map((r) => r.map(P)); for (let i = 0; i + 1 < Q.length; i++) for (let k = 0; k + 1 < Q[i].length; k++) { const [a, b, c, d] = [Q[i][k], Q[i][k + 1], Q[i + 1][k + 1], Q[i + 1][k]]; pos.push(...a, ...b, ...c, ...a, ...c, ...d); if (both) pos.push(...a, ...c, ...b, ...a, ...d, ...c); } s.raw(pos, style); };
  return {
    // a plate along `line` with a width at each of its points; it bulges towards `up` by `curl` radians to each side, `horn` metres of its corners stand out at the far end
    plate(line, wide, up, style, { curl = .9, horn = 0, m = 6 } = {}) {
      const n = line.length - 1; skin(line.map((p, i) => { const dir = unit(sub(line[min(n, i + 1)], line[Math.max(0, i - 1)])), side = unit(cross(dir, up)), out = cross(side, dir), h = wide[i] / 2; return Array.from({ length: m + 1 }, (_, k) => { const t = 2 * k / m - 1, a = t * curl, x = sin(a) / sin(min(curl, PI / 2)) * h, y = (cos(a) - cos(curl)) / sin(min(curl, PI / 2)) * h, e = i === n ? horn * (t * t - .5) : 0; return p.map((v, j) => v + side[j] * x + out[j] * y + dir[j] * e); }); }), style); return this;
    },
    tube(line, radius, style, { m = 10 } = {}) { let up = null; skin(line.map((p, i) => { const dir = unit(sub(line[min(line.length - 1, i + 1)], line[Math.max(0, i - 1)])); up = unit(up ? sub(up, dir.map((v) => v * dot(up, dir))) : cross(dir, Math.abs(dir[0]) < .8 ? [1, 0, 0] : [0, 1, 0])); const w = cross(dir, up); return Array.from({ length: m + 1 }, (_, k) => { const a = k / m * 2 * PI; return p.map((v, j) => v + (up[j] * cos(a) + w[j] * sin(a)) * radius[i]); }); }), style); return this; },
    cap(p, [a, b, c], style, { m = 12, n = 7 } = {}) { skin(Array.from({ length: n + 1 }, (_, i) => { const t = i / n * PI; return Array.from({ length: m + 1 }, (_, k) => { const q = -k / m * 2 * PI; return [p[0] + cos(q) * sin(t) * a, p[1] + sin(q) * sin(t) * b, p[2] - cos(t) * c]; }); }), style, false); return this; },
  };
}
