// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A ride on a slow computer, for the tests: from `at` on, `pace` metres in each picture, while `jobs` others are busy that take 3 ms for every step and never end.
// look(at): what looks round for what is near, as in main.js after the picture. seen(at): called before the next picture, false to stop. before(at): what the picture itself does before it is drawn
import { little, picture, soon } from '../src/core/bits.js'; import { U } from '../src/core/shared.js';
let t = 0; export const takes = (ms) => { t += ms; };      // for what the test itself lends to the program: so long would it take on a slow computer
const turns = []; class Line { constructor() { this.port1 = {}; this.port2 = { postMessage: () => turns.push(() => this.port1.onmessage({})) }; } }      // one clock and one line for all rides: the program keeps its line
export function rushed(at, pace, jobs, look, seen, before = () => {}) {
  const { now } = performance, own = globalThis.MessageChannel; performance.now = () => t; globalThis.MessageChannel = Line; const all = Array.from({ length: jobs }, () => (function* () { for (;;) { t += 3; yield; } })());
  try { do { at += pace; U.uTime.value += 1 / 60; picture(() => { before(at); all.forEach((w) => little(w)); }, () => { soon.moved(pace); look(at); }); for (const f of turns.splice(0)) f(); } while (seen(at)); } finally { performance.now = now; globalThis.MessageChannel = own; soon.moved(0); }
}
