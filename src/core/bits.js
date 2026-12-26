// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Work that takes longer than one picture may last, a building that is put together while somebody rides up to it for instance. Whatever
// does such work says `yield` where it can stop for a while.
import { U } from './shared.js';

// makes it at once
export const whole = (work) => { for (;;) { const r = work.next(); if (r.done) return r.value; } };

// Makes a little of it, and says when it is done. All who work in the same picture share its few milliseconds, or five of them would
// hold it up five times. Each gets one step at least, so that nothing waits for ever; `all`: to the end, whatever it takes.
// While the game runs, it waits until the picture is on its way, see `picture`.
export const LONG = 3;      // ms of one picture
let at = -1, spent = 0;
export function little(work, all = false, now = clock) {
  if (queue && !all) { if (ready.has(work)) return true; queue.add(work); return false; }
  if (U.uTime.value !== at) { at = U.uTime.value; spent = 0; } const t = now(), done = go(work, all ? Infinity : LONG - spent, now); spent += now() - t; return done;
}
// The same for work that ends in something: a little in each picture as soon as the game draws one after the other, and at once where a tool or a test moves it by
// hand, or nobody looks. Each has a wait of its own, for this is what many parts of the city are put together with in the first minute, at the same time.
let runs = false;
export async function gently(work) { let made; const all = (function* () { made = yield* work; })(); while (runs && !document.hidden ? !little(all) : whole(all)) await new Promise((r) => setTimeout(r, 16)); return made; }
const clock = () => performance.now();
function go(work, left, now) { const t = now(); let done; do ({ done } = work.next()); while (!done && now() - t < left); if (done) ready.add(work); return done; }

// One picture of the running game: `make` draws it, and what can wait has its turn right after, while the graphics card is busy with it. First
// `then`, for example looking round for what has come near, afterwards the work that was asked for meanwhile. That goes in a task of its own, for the
// browser shows a picture only when the task that drew it has ended. So a step of 8 ms, which a building needs now and then, no longer
// makes a picture late. Everybody who asked gets a step after every picture, however long the others take, and who needed least the last time goes first, so that small
// things don't stand in line behind a large building. How many pictures something takes is no promise: it depends on who else is busy and on how fast this computer is.
// So whoever brings something that has to be there in time looks at `soon`. Checks step by hand, without this, and there everything happens at once.
let queue = null, then_ = null, line = null; const ready = new WeakSet(), took = new WeakMap();
export const after = { ms: 0, running: () => !!queue };      // ms: how long the program was busy with it, for whoever judges how fast this computer is
export function picture(make, then) {
  runs = true; if (queue) rest(); queue = new Set(); then_ = then;      // the browser had no time in between: then now
  if (!line) { line = new MessageChannel(); line.port1.onmessage = rest; } try { make(); } finally { line.port2.postMessage(0); }
}
function rest() {
  if (!queue) return; const t = clock(), all = queue; try { then_?.(); } finally { queue = then_ = null; }
  const from = clock(); for (const work of [...all].sort((a, b) => (took.get(a) ?? 0) - (took.get(b) ?? 0))) { const a = clock(); try { go(work, LONG - (a - from), clock); } catch (e) { ready.add(work); console.error(e); } took.set(work, clock() - a); } after.ms = clock() - t;
}

// What somebody can run into must stand there before they do, also when a lot is waiting and they come fast. `soon.m`: how many metres somebody gets in the next
// three pictures, and some to spare. Whoever brings walls finishes at once what is closer than that, and before that the nearest first (parks.js, rough.js, gardens.js).
// No further than that: whatever is finished at once holds up the next picture.
const JUMP = 8;
export const soon = { m: 15, moved(m) { this.m = 15 + (m < JUMP ? m * 3 : 0); } };      // m: metres since the last picture. After a jump everything is there at once anyway
