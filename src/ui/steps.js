// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Menus and the map with a controller: the D-pad or the left stick steps from one button to the next, A presses, B goes back.
import { box } from './screen.js'; import { B } from '../play/pad.js';
const seen = (e) => !e.disabled && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
export class Steps {
  constructor(ui) { this.ui = ui; this.at = null; this.wait = 0; this.dir = null; }
  // what lies on top
  scope() { const q = (s) => this.ui.root.querySelector(s); if (this.telling) return document.querySelector('.tell'); return q('.panel') || q('.map') || q('.paused') || q('.tools.open') || (this.ui.root.matches('.title:not(.leaving)') ? q('.leaf') || q('.start') : null); }
  // a report is on its way or open: until it is there, no button does anything
  get telling() { return this.ui.root.matches('.telling'); }
  open() { return this.telling || !!this.scope(); }
  start() { this.ui.menu(true); this.go(null); }
  go(e) { this.at?.classList.remove('here'); this.at = e; if (!e) return; e.classList.add('here'); if (this.ui.open || e.closest('.tell')) e.scrollIntoView({ block: 'nearest' }); }
  all(s) { return [...s.querySelectorAll('button, input, textarea, summary, a[href]')].filter(seen); }
  // the nearest one in a direction, seen from where we are. What lies above or below is never to the left or the right, and the same line comes first
  next(all, [dx, dy]) {
    const [l, t, r, b] = box(this.at); let best = null, least = 1e9; for (const e of all) { if (e === this.at) continue; const [L, T, R, D] = box(e), along = dx ? dx * ((L + R) - (l + r)) / 2 : dy * ((T + D) - (t + b)) / 2, side = dx ? Math.max(0, T - b + 4, t - D + 4) : Math.max(0, L - r, l - R), off = dx ? Math.abs((T + D) - (t + b)) / 2 : Math.abs((L + R) - (l + r)) / 2; if (along < 4 || (dx && side && L < r && R > l)) continue; const far = along + side * (dx ? 40 : 4) + (dx && side ? 500 : 0) + off * .3; if (far < least) { least = far; best = e; } }
    return best;
  }
  back() { const ui = this.ui, s = this.scope(); this.go(null); if (s?.matches('.tell')) s.querySelector('.close').click(); else if (s?.matches('.map')) ui.on.map(false); else if (s?.matches('.panel')) ui.panel(null); else if (s?.matches('.leaf')) ui.leaf(null); else if (s?.matches('.paused')) ui.on.pause(false); else ui.shutAll(); }
  read(pad, dt) {
    const s = this.scope(), map = s?.matches('.map'), hit = pad.hit; if (!s) return; if (hit[B.B] || hit[B.MENU]) return s.matches('.start') ? undefined : this.back();
    if (map) return this.map(pad, dt, s); const all = this.all(s); if (!all.includes(this.at)) this.go(all.find((e) => e.matches('.go, [aria-checked=true]')) || all.find((e) => !e.matches('.shut, .menu')) || null); if (!this.at) return;
    const [, ry] = pad.right; if (ry) s.scrollTop += ry * 900 * dt; if (hit[B.A]) return this.press(this.at);
    // one step for each push, then more while it is held
    const [x, y, far] = pad.left, d = pad.held[B.UP] ? [0, -1] : pad.held[B.DOWN] ? [0, 1] : pad.held[B.LEFT] ? [-1, 0] : pad.held[B.RIGHT] ? [1, 0] : far > .5 ? Math.abs(x) > Math.abs(y) ? [Math.sign(x), 0] : [0, Math.sign(y)] : null;
    if (!d) { this.dir = null; return; } const same = this.dir && d[0] === this.dir[0] && d[1] === this.dir[1]; this.wait -= dt; if (same && this.wait > 0) return; this.wait = same ? .11 : .4; this.dir = d;
    if (d[0] && this.at.matches('input[type=range]')) return this.slide(d[0]); const n = this.next(all, d); if (n) this.go(n); else s.scrollTop += d[1] * 60;
  }
  press(e) { if (e.matches('input[type=range]')) return; e.click(); }
  slide(d) { const i = this.at, step = Math.max(+i.step || 1, (i.max - i.min) / 40); i.value = +i.value + d * step; i.dispatchEvent(new Event('input', { bubbles: true })); }
  // The map moves under a cross in the middle; A goes there. X opens the list of races, or hides the one that was picked, and Y goes to its start
  map(pad, dt, s) {
    const [x, y] = pad.left, [, ry] = pad.right, [slow, fast] = pad.down, zoom = Math.exp((fast - slow - ry) * 1.7 * dt), hit = pad.hit; if (x || y || zoom !== 1) this.ui.pan(x * 620 * dt, y * 620 * dt, zoom); if (hit[B.VIEW]) return this.back();
    const line = s.querySelector('.line'); if (hit[B.Y] && line) return line.click(); if (hit[B.X]) return s.querySelector(line ? '.hide' : '.flag')?.click(); if (hit[B.A]) this.ui.pan(0, 0, 1, true);
  }
}
