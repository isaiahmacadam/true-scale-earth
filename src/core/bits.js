// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Work that takes longer than one picture may last, a building that is put together while somebody rides up to it for instance. Whatever
// does such work says `yield` where it can stop for a while.
import { U } from './shared.js';

// makes it at once
export const whole = (work) => { for (;;) { const r = work.next(); if (r.done) return r.value; } };

// Makes a little of it, and says when it is done. All who work in the same picture share its few milliseconds, or five of them would
// hold it up five times. Each gets one step at least, so that nothing waits for ever; `all`: to the end, whatever it takes.
export const LONG = 3;      // ms of one picture
let picture = -1, spent = 0;
export function little(work, all = false, now = () => performance.now()) {
  if (U.uTime.value !== picture) { picture = U.uTime.value; spent = 0; } const t = now(), left = LONG - spent; let done; do ({ done } = work.next()); while (!done && (all || now() - t < left)); spent += now() - t; return done;
}
