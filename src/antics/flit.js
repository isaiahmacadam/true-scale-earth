// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// How a bird that isn't steered by anybody gets from here to there: the crow (crow.js) and the young one (home.js). Metres, seconds.
const { cos, sin, hypot, min, max, abs } = Math, clamp = (v, a, b) => min(b, max(a, v)), wrap = (a) => Math.atan2(sin(a), cos(a));

// b: { x, y, z, a, v, vz, bank }. Towards a point at up to `top` m/s, over what stands in between; writes the new place and says how far it still is
export function flit(b, x, y, z, dt, { top = 10, turn = 2.6, sky, slow = false } = {}) {
  const X = x - b.x, Y = y - b.y, d = hypot(X, Y), off = d > .05 ? wrap(Math.atan2(Y, X) - b.a) : 0, w = clamp(off * 2.6, -turn, turn), v = slow ? min(top, max(.6, d * 1.3)) : top; b.a = wrap(b.a + w * dt); b.v += clamp(v * (abs(off) > 1.2 ? .6 : 1) - b.v, -7 * dt, 5 * dt);
  const s = min(b.v * dt, slow ? d : 1e9), k = slow ? clamp((3 - d) / 2, 0, 1) : 0, floor = sky && d > 7 ? max(sky.top(b.x, b.y), sky.top(b.x + cos(b.a) * 9, b.y + sin(b.a) * 9), sky.top(b.x + cos(b.a) * 18, b.y + sin(b.a) * 18)) + 1.2 : -1e9, up = max(z, floor) + (slow ? min(2.4, max(0, d - .4) * .4) : 0);
  b.x += (cos(b.a) * (1 - k) + X / (d || 1) * k) * s; b.y += (sin(b.a) * (1 - k) + Y / (d || 1) * k) * s; b.vz += (clamp((up - b.z) * 2, -5, 5) - b.vz) * min(1, dt * 5); b.z += b.vz * dt; if (slow && d < 1 && b.z < z) { b.z = z; b.vz = 0; } b.bank += (clamp(-w * .3, -.7, .7) - b.bank) * min(1, dt * 5); return hypot(X, Y, z - b.z);
}
