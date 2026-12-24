// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Which boats leave a wake, and where it is. The wake itself is drawn by the water: WAKE in swell.js. Loads with the first boats.
import { WAKES, wakes } from './swell.js';

// Boats that leave a wake: whoever moves them hands them over once and keeps x, y, a (heading) and v (m/s, less than 0 backwards) up to
// date. top: how fast they go when under way, wide: of the hull at the waterline, m. The water draws the wakes of those nearest to the viewer.
const FADE = 200, REACH = 1800, boats = [], clamp = (v, a, b) => Math.min(b, Math.max(a, v)), turned = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export const moving = boats;
export const trail = (list, top, wide) => { for (const b of list) boats.push({ b, top, wide, a: null, bend: 0, much: 0, far: 0 }); wakes.lay = lay; };
// The length of the waves belongs to `top`, so a wake fades where a boat slows down and doesn't shrink. bend: how the way behind it curves, 1/m
export function lay(out, x, y, dt) {
  for (const w of boats) {
    const { b, top } = w, v = Math.abs(b.v), a = b.a + (b.v < 0 ? Math.PI : 0), k = Math.min(1, dt * .4); w.far = Math.hypot(b.x - x, b.y - y);
    if (dt > 0) { w.bend += ((w.a !== null && v > top * .3 ? clamp(turned(a, w.a) / dt / v, -.03, .03) : 0) - w.bend) * k; w.much += (Math.min(1, v / top) ** 2 - w.much) * k; } if (v > .1 || w.a === null) w.a = a;
  }
  const near = boats.filter((w) => w.much > .02 && w.far < REACH).sort((p, q) => p.far - q.far), end = near[WAKES]?.far ?? REACH;       // the last one fades before another takes its place
  for (let i = 0; i < WAKES; i++) { const w = near[i], o = out[i * 2 + 1]; o.w = 0; if (w) { out[i * 2].set(w.b.x, -w.b.y, Math.cos(w.a), -Math.sin(w.a)); o.set(w.top, w.wide, w.bend, w.much * Math.min(1, (end - w.far) / FADE)); } }
}
