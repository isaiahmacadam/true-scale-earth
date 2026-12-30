// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Lists and sliders on an upright phone. The game is drawn turned by a quarter there, and browsers don't turn the fingers with
// it: a list would not scroll and a slider would not slide. So here both are moved by hand. On its side a phone does it itself.
import { area, at, box, own } from './screen.js';
const SLOP = 8;                                        // points before a touch counts as a movement

export function slides(root) {
  let g = null, glide = 0; const range = (e) => e.target.closest?.('input[type=range]');
  const put = (i, x) => { const [l, , r] = box(i), f = Math.min(1, Math.max(0, (x - l - 8) / (r - l - 16))), v = i.value; i.value = +i.min + f * (i.max - i.min); if (i.value !== v) i.dispatchEvent(new Event('input', { bubbles: true })); };
  own(root, (e) => area.turned && (e.type === 'touchmove' ? !!g : !!range(e)));
  root.addEventListener('pointerdown', (e) => {
    const roll = e.target.closest?.('.panel:not(.tell), .photobar'); if (e.pointerType === 'mouse' || !roll) return; cancelAnimationFrame(glide); const [x, y] = at(e), slider = range(e);
    g = { id: e.pointerId, x, y, roll, slider, was: slider?.value, top: roll.scrollTop, last: y, t: e.timeStamp, v: 0, way: null };
  });
  root.addEventListener('pointermove', (e) => {
    if (!g || e.pointerId !== g.id || !area.turned) return; const [x, y] = at(e), dx = x - g.x, dy = y - g.y;
    if (!g.way) { if (Math.max(Math.abs(dx), Math.abs(dy)) < SLOP) return; g.way = g.slider && Math.abs(dx) > Math.abs(dy) ? 'slide' : 'roll'; }
    if (g.way === 'slide') return put(g.slider, x); const dt = Math.max(1, e.timeStamp - g.t); g.v += ((y - g.last) / dt - g.v) * .5; g.last = y; g.t = e.timeStamp; g.roll.scrollTop = g.top - dy;
  });
  root.addEventListener('pointerup', (e) => {
    if (!g || e.pointerId !== g.id) return; const { roll, slider, way } = g; let v = e.timeStamp - g.t > 60 ? 0 : g.v * 16; g = null; if (!area.turned) return; if (!way && slider) put(slider, at(e)[0]);
    const on = () => { v *= .95; if (Math.abs(v) < .3) return; roll.scrollTop -= v; glide = requestAnimationFrame(on); }; if (way === 'roll') on();
  });
  for (const n of ['turning', 'letgo']) addEventListener(n, () => { g = null; });
  // the browser took the touch for scrolling: a slider under the finger keeps the value it had
  root.addEventListener('pointercancel', (e) => { if (g?.slider && e.pointerId === g.id && g.slider.value !== g.was) { g.slider.value = g.was; g.slider.dispatchEvent(new Event('input', { bubbles: true })); } if (e.pointerId === g?.id) g = null; });
}
