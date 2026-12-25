// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A browser that gives a page no full screen (an iPhone's) lays its bars across the top of a phone lying on its side, and the city gets
// what is left. With the phone's own rotation lock on, the page stays upright, the game turns itself (screen.js) and stays as it lay on
// the glass, and the bars sit at its two ends. A page cannot switch the lock, so it is said as soon as somebody starts, while the city
// loads, and in the right order: first the lock, then turn the phone. After nine seconds the card lies like the game, level on a turned phone. On a phone that lies on its side already, one line says it, for a shorter time, because it lies over the ride.
// A few visits long, until it is closed or followed. Nothing waits for it, see .sideways and .room in touch.css.
import { area, crossed } from './screen.js';
const VISITS = 3, STAY = 20000, SHORT = 9000, KEY = 'tsc.lock';                         // milliseconds
const LOCK = '<svg class="lock" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23"/><path d="M33.5 17.5A11.5 11.5 0 1 0 35.5 24M35.5 12v6.5H29"/><rect x="19" y="23" width="10" height="7.5" rx="1.6"/><path d="M21 23v-2.2a3 3 0 0 1 6 0V23"/></svg>';
const PHONE = '<svg class="phone" viewBox="0 0 48 48" aria-hidden="true"><rect x="14" y="6" width="20" height="36" rx="4"/><path d="M22 37h4"/></svg>', CLOSE = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg>';
const count = () => { try { return +localStorage.getItem(KEY) || 0; } catch { return 0; } }, keep = (n) => { try { localStorage.setItem(KEY, n); } catch { /* then it comes again */ } };

// plain: the word about turning the phone, for whoever knows about the lock by now
export function room(root, plain) {
  let e = null, told = false; const seen = count(), go = () => { e?.remove(); e = null; }, never = () => { keep(VISITS); go(); };
  const say = (html, name, ms = STAY) => { go(); if (!told) keep(seen + 1); told = true; e = document.createElement('div'); e.className = name; e.setAttribute('role', 'status'); e.innerHTML = html; root.append(e); const mine = e; setTimeout(() => { if (e === mine) go(); }, ms); };
  const line = () => { say(`${LOCK}<p><b>For a taller view, turn on rotation lock</b>Then keep holding your phone like this</p><button aria-label="Close">${CLOSE}</button>`, 'room', SHORT); e.lastElementChild.onclick = never; };
  if (seen >= VISITS) return area.turned ? plain() : undefined;
  if (area.turned) { say(`<ol><li>${LOCK}<p><b>Turn on rotation lock</b>It’s in Control Centre</p></li><li>${PHONE}<p><b>Then turn your phone sideways</b></p></li></ol><button>Got it</button>`, 'sideways steps'); e.lastElementChild.onclick = never; } else if (crossed()) line();
  // turned without the lock: the bars are across the top now. Upright again after that line: the lock is on
  let crossways = !area.turned; addEventListener('turning', () => { if (area.turned) { if (crossways) never(); } else if (crossed() && !crossways && count() < VISITS) { crossways = true; line(); } else if (!crossed()) go(); });
}
