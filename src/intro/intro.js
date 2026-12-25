// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What stands on the screen while the city loads. The game tells it how far things are and where its camera is, and says when
// the real city may show. If anything goes wrong here it steps aside, and the game goes on without it.
import DrawingWorker from './drawing.worker.js?worker';
import { measure } from '../ui/screen.js';
import { isLight } from '../ui/theme.js';
import { onPage } from './where.js';

const ask = new URLSearchParams(location.search), CITY = ask.get('city')?.replace(/[^a-z0-9-]/g, '') || 'vancouver', SOFT = 1100;
export const intro = {
  on: false,
  start() {
    if (this.on || (ask.has('hold') && !ask.has('intro'))) return; const c = this.canvas = document.createElement('canvas'); c.id = 'intro'; c.setAttribute('aria-hidden', 'true'); document.getElementById('view').after(c); this.on = true;
    const size = () => { const k = Math.min(2, devicePixelRatio || 1); const { w, h } = measure(); return [Math.round(w * k), Math.round(h * k)]; }, still = matchMedia('(prefers-reduced-motion: reduce)').matches, first = { url: new URL(`./data/${CITY}/sketch.json`, location.href).href, size: size(), still, light: isLight() }, failed = (m) => { if (m.error) { console.warn('loading picture', m.error); this.reveal(0); } };
    const here = () => import('./drawing.js').then(({ run }) => { if (!this.on) return; this.say = run(failed); this.say({ ...first, canvas: c }); }).catch((e) => failed({ error: String(e) }));
    if (!c.transferControlToOffscreen || onPage(navigator)) here(); else try { const off = c.transferControlToOffscreen(), w = new DrawingWorker(); w.onmessage = ({ data }) => failed(data); w.onerror = () => failed({ error: 'worker' }); w.postMessage({ ...first, canvas: off }, [off]); this.say = (m) => w.postMessage(m); this.stop = () => w.terminate(); } catch (e) { failed({ error: String(e) }); }
    this.sized = () => this.say?.({ size: size() }); addEventListener('resize', this.sized);
  },
  light(light) { if (this.on) this.say?.({ light }); },
  progress(p) { if (this.on) this.say?.({ p }); },
  get covers() { return this.on && !this.going; },                     // nothing behind it can be seen
  // the game's camera, x east, y north, z up
  look(camera) { if (!this.on) return; const e = camera.matrixWorld.elements, l = Math.hypot(e[8], e[9], e[10]); this.say?.({ eye: [e[12], -e[14], e[13]], dir: [-e[8] / l, e[10] / l, -e[9] / l], fov: camera.fov }); },
  // the real city comes through
  reveal(ms = SOFT) { if (!this.on || this.going) return; this.going = true; const c = this.canvas, end = () => { this.on = false; this.say?.({ end: true }); setTimeout(() => this.stop?.(), 200); removeEventListener('resize', this.sized); c.remove(); }; if (!ms) return end(); c.style.transition = `opacity ${ms}ms ease-in-out, translate .9s ease`; c.style.opacity = 0; setTimeout(end, ms + 60); },
};
