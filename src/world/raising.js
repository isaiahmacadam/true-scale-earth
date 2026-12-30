// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The hand-made landmarks are put together one after the other, and this says in which order: first what stands around the player, because
// the ride can't begin without it, and then whatever looks largest from there. So a great bridge far away comes before a kiosk three streets on.
import { again } from '../core/patient.js';
import { little, whole } from '../core/bits.js';
export const NEAR = 700;                               // m from the edge of a landmark: these have to stand before anybody rides
const SOON = 600;                                      // m, somebody who rides on may be there in half a minute
// `at` is [east, north, radius]; a landmark without a place, such as the ferries, is everywhere
export const away = (at, x, y) => at ? Math.max(0, Math.hypot(at[0] - x, at[1] - y) - at[2]) : 0;
const rank = (at, x, y) => { const d = away(at, x, y); return d < SOON ? 2 - d / SOON : at[2] / (d + at[2]); };
export const order = (names, places, x, y) => names.map((n) => [rank(places[n], x, y), n]).sort((a, b) => b[0] - a[0]).map((r) => r[1]);

const SLICE = 20, AHEAD = 6;                           // ms of work before the page may breathe; how many programs are on their way at the same time
const pause = (ms) => new Promise((go) => setTimeout(go, ms)), breathe = () => document.hidden ? null : pause(0);      // a page in the background gets a turn only once a second
// names: all of them; code(n) fetches the program of one, raise(n, code) makes it and returns what puts it up, all at once or with pauses (see bits.js); you() is
// where the player is, and whether somebody rides already. Then every landmark gets a moment of its own, so that no picture has to wait for two, and is put up a few ms at a time.
// first: once the near ones stand, with the names of those that can't be had. It waits as long as something still comes, and gives up after `quiet` ms
// without a single file, a time that stands still while the phone sleeps. all: at the end, whatever happened.
// reach(): m, landmarks further off than this wait until somebody comes closer, for a device that is short of memory. `all` does not wait for them.
export function raising(names, places, { code, raise, you, reach = () => Infinity, quiet = 45000, step = 500, get = again, failed = (n, e) => console.error('landmark', n, e) }) {
  let left = [...names], must = new Set(), near = 0, due = names.length, known = false, stands, settle, wake = () => {}; const came = new Map(), asked = new Set(), lost = [], first = new Promise((go) => { stands = go; });
  const drop = (n) => { left = left.filter((m) => m !== n); if (must.delete(n) && !must.size) stands(lost); }, news = () => new Promise((go) => { wake = go; });
  const ask = (n) => { if (asked.has(n)) return; asked.add(n); get(() => code(n)).then((c) => came.set(n, c), (e) => { failed(n, e); if (must.has(n)) lost.push(n); drop(n); }).then(() => wake(true)); };
  const all = new Promise((go) => { settle = go; });
  (async () => {
    await null; const from = you(); must = new Set(order(left.filter((n) => away(places[n], from.x, from.y) < Math.min(NEAR, reach())), places, from.x, from.y)); near = must.size; known = true; if (!near) stands(lost);
    let idle = 0, began = performance.now();
    while (left.length) {
      const { x, y, rides } = you(), here = left.filter((n) => must.has(n) || away(places[n], x, y) < reach()); due = here.length; if (!due) { settle(); await pause(step * 4); continue; }
      const line = must.size ? [...must, ...here.filter((n) => !must.has(n))] : order(here, places, x, y), now = line.slice(0, must.size || AHEAD); now.forEach(ask);
      const n = now.find((m) => came.has(m)), t = performance.now();
      if (!n) { idle = await Promise.race([news(), pause(step)]) ? 0 : idle + step; if (idle >= quiet) { for (const m of now) { if (must.has(m)) lost.push(m); drop(m); } idle = 0; } began = performance.now(); continue; }
      let took = 0; try { const up = raise(n, came.get(n)); took = performance.now() - t; if (rides) await pause(16); const work = up(); if (work?.next) if (rides) while (!little(work)) await pause(16); else whole(work); } catch (e) { failed(n, e); } came.delete(n); idle = 0; drop(n);
      if (rides) await pause(Math.max(250, took * 4)); else if (performance.now() - began > SLICE) await breathe(); else continue; began = performance.now();
    }
    due = 0; settle();
  })();
  return { first, all, get around() { return [...must]; }, get near() { return near ? 1 - must.size / near : +known; }, get share() { return names.length ? 1 - due / names.length : 1; } };
}
