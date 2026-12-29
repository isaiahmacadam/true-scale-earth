// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A file that fails, or a slow connection, must not open the city before its landmarks stand: without the plaza you would start in the air
// over open water. See world/raising.js for who waits for what.
// Parts of the program that did not come. Safari never asks for such a part again while the page is open, so core/newer.js opens the page afresh for it at a calm moment
export const lost = new Set(), away = (e) => /dynamically imported module|module script failed/i.test(e?.message), losing = (e) => { if (away(e)) lost.add(e); };
const pause = (ms) => new Promise((go) => setTimeout(go, ms));
// Before that it is asked for again after 1 and 3 seconds, the second time by another address, which is news to Safari. tools/again.mjs puts this behind each import() of the finished game
export const part = (name, get = (f) => import(/* @vite-ignore */ new URL(f, import.meta.url).href), waits = [1000, 3000]) => async (e) => { for (const [i, ms] of waits.entries()) { if (!away(e)) break; await pause(ms); try { return await get(`./${name}${i ? '?again' : ''}`); } catch (f) { e = f; } } throw e; };
if (globalThis.document) globalThis.part = part;

// Fetches it again after 1, 2 and 4 seconds, as the way to a phone breaks off now and then. What fails for good is marked as `missing`, and so is at once what the
// server says it doesn't have (`gone`). public/guard.js is told that something is on its way, so that it can say what the page waits for.
export async function again(get, waits = [1000, 2000, 4000]) {
  globalThis.loading?.open(1); try { return await tries(get, waits); } finally { globalThis.loading?.open(-1); }
}
// The same without a word to the page, for what nobody waits for
export async function tries(get, waits) { for (let n = 0; ; n++) try { return await get(); } catch (e) { if (n >= waits.length || e?.gone || e?.missing) throw Object.assign(new Error(e?.message || String(e)), { missing: true }); lost.delete(e); await pause(waits[n]); } }
