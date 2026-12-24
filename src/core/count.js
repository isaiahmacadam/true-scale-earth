// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Counts one visit, so that the project notices when the free hosting gets too small. It sends the address of this page's counter and
// nothing else: no cookie, no name, no place in the city, nothing kept on the device. Only on the project's own address, and never
// when the browser asks not to be tracked. tools/traffic.mjs reads the sum.
import { COUNTER, HOME } from '../settings.js';

export function visit({ code = COUNTER, home = HOME, at = location.href, nav = navigator, get = (u) => { new Image().src = u; } } = {}) {
  if (!code || new URL(at).host !== new URL(home).host || nav.globalPrivacyControl || nav.doNotTrack === '1') return false;
  get(`https://${code}.goatcounter.com/count?p=%2F&rnd=${Math.random().toString(36).slice(2, 8)}`); return true;
}
