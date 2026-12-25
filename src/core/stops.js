// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// One word each time the page opens on how the visit before it ended on this device, so that the project knows how often the game breaks off, and
// on which phones. Phones close a page that takes too much memory without a word, so only the next opening can tell, see watch.js. count.js counts
// the word like a visit: a coarse kind of device, on iPhones and iPads a coarse version of Safari, and one of three endings. Nothing else.
import { machine } from './smooth.js';
import { cut } from './watch.js';

export const STEPS = {
  machine: ['iphone', 'tablet', 'android', 'computer'],
  safari: ['up-to-17', '18.0-18.3', '18.4-18.7', '26', '27-on', 'unknown'],        // unknown: an app that shows the page itself and names no version, and whatever is no iPhone or iPad
  before: ['fine', 'broke-loading', 'broke-riding'],                               // fine: it ended by itself, or there was none
};
// every word there can be: the counter only answers for words that it is asked for
export const words = () => STEPS.machine.flatMap((m) => STEPS.safari.filter((v) => m === 'iphone' || m === 'tablet' || v === 'unknown').flatMap((v) => STEPS.before.map((b) => [m, v, b].join('_'))));

// The number after "Version" is Safari's own. The one after "iPhone OS" stands still at 18_6 since Safari 26. Other browsers there name no version of Safari, or one of their own beside it
export function safari({ userAgent: ua = '' } = {}) {
  const [, a, b] = /Android/.test(ua) ? [] : /Version\/(\d+)\.(\d+)/.exec(ua) || []; if (!a) return 'unknown';
  return STEPS.safari[+a < 18 ? 0 : +a === 18 ? (+b < 4 ? 1 : 2) : +a < 27 ? 3 : 4];
}
export function word(was, nav = navigator) {
  const m = machine(nav), on = STEPS.machine.includes(m) ? m : 'computer';
  return [on, on === 'iphone' || on === 'tablet' ? safari(nav) : 'unknown', cut(was) ? was.rode ? 'broke-riding' : 'broke-loading' : 'fine'].join('_');
}
