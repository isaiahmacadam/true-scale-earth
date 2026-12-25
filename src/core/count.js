// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Counts one visit when the page opens, so that the project knows how many people come, once when somebody presses start,
// so that it knows how many visitors play, and once how smoothly the ride ran, in one coarse word, see smooth.js. When the page opens, another
// such word says whether the visit before broke off, see stops.js. It sends the address of this page's counter and that word, nothing else: no cookie, no name, no place in the city, nothing kept on the device. Only on the
// project's own address, and never when the browser asks not to be tracked. tools/traffic.mjs reads the sums.
import { COUNTER, HOME } from '../settings.js';

export const PATHS = { visit: '/', start: '/start', ride: '/ride/', open: '/open/' };
let started = false;
export const counts = ({ code = COUNTER, home = HOME, at = location.href, nav = navigator } = {}) => !(!code || new URL(at).host !== new URL(home).host || nav.globalPrivacyControl || nav.doNotTrack === '1');
function count(path, { code = COUNTER, get = (u) => { new Image().src = u; }, ...o } = {}) {
  if (!counts({ code, ...o })) return false;
  get(`https://${code}.goatcounter.com/count?p=${encodeURIComponent(path)}&rnd=${Math.random().toString(36).slice(2, 8)}`); return true;
}
export const visit = (o) => count(PATHS.visit, o);
// at most once for each opened page, however often somebody goes back to the start
export function play(o) { if (started) return false; started = true; return count(PATHS.start, o); }
// `word` is one of words() in smooth.js
export const ride = (word, o) => count(PATHS.ride + word, o);
// and here one of words() in stops.js
export const opened = (word, o) => count(PATHS.open + word, o);
