// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A browser that gives a page no full screen (an iPhone's) lays its bars across the top of a phone lying on its side, and the city gets
// what is left. With the phone's own rotation lock on, the page stays upright, the game turns itself (screen.js) and stays as it lay on
// the glass, and the bars sit at its two ends. A page cannot switch the lock, so one line says so: a few rides long, until it is
// closed or followed. It never stands in the way of anything else, see .room in touch.css.
import { area, crossed } from './screen.js';
const RIDES = 3, WAIT = 7000, STAY = 14000;                      // milliseconds
let asked = false;

export function room(root, store) {
  let seen = store.get('room', 0), e = null, told = false; if (asked || seen >= RIDES) return; asked = true; const never = () => { store.set('room', seen = RIDES); go(); }, go = () => { e?.remove(); e = null; };
  addEventListener('turning', () => { if (area.turned && told) never(); else if (!crossed()) go(); });
  setTimeout(() => {
    if (!crossed()) return; told = true; store.set('room', ++seen); e = document.createElement('div'); e.className = 'room'; e.setAttribute('role', 'status');
    e.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M25.5 11.5A10.5 10.5 0 1 0 26.5 16M26.5 5.5v6.5h-6.5"/><rect x="11.5" y="15" width="9" height="7" rx="1.5"/><path d="M13.2 15v-2a2.8 2.8 0 0 1 5.6 0v2"/></svg><p><b>Want a taller view?</b>Turn on your phone’s rotation lock</p><button aria-label="Close"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg></button>';
    e.lastElementChild.onclick = never; root.append(e); setTimeout(go, STAY);
  }, WAIT);
}
