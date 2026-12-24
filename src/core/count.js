// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Counts one visit when the page opens, so that the project notices when the free hosting gets too small, and once when somebody presses
// start, so that it knows how many visitors play. It sends the address of this page's counter and one of the two words, nothing else: no
// cookie, no name, no place in the city, nothing kept on the device. Only on the project's own address, and never when the browser asks
// not to be tracked. tools/traffic.mjs reads the sums.
import { COUNTER, HOME } from '../settings.js';

export const PATHS = { visit: '/', start: '/start' };
let started = false;
function count(path, { code = COUNTER, home = HOME, at = location.href, nav = navigator, get = (u) => { new Image().src = u; } } = {}) {
  if (!code || new URL(at).host !== new URL(home).host || nav.globalPrivacyControl || nav.doNotTrack === '1') return false;
  get(`https://${code}.goatcounter.com/count?p=${encodeURIComponent(path)}&rnd=${Math.random().toString(36).slice(2, 8)}`); return true;
}
export const visit = (o) => count(PATHS.visit, o);
// at most once for each opened page, however often somebody goes back to the start
export function play(o) { if (started) return false; started = true; return count(PATHS.start, o); }
