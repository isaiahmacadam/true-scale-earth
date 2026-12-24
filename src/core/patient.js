// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A file that fails, or a slow connection, must not open the city before its landmarks stand: without the plaza you would start in the air
// over open water. See world/raising.js for who waits for what.
const pause = (ms) => new Promise((go) => setTimeout(go, ms));

// Fetches it again after 1, 2 and 4 seconds, as the way to a phone breaks off now and then. What fails for good is marked as `missing`, and so is at once what the
// server says it doesn't have (`gone`). public/guard.js is told that something is on its way, so that it can say what the page waits for.
export async function again(get, waits = [1000, 2000, 4000]) {
  globalThis.loading?.open(1); try { return await tries(get, waits); } finally { globalThis.loading?.open(-1); }
}
async function tries(get, waits) { for (let n = 0; ; n++) try { return await get(); } catch (e) { if (n >= waits.length || e?.gone || e?.missing) throw Object.assign(new Error(e?.message || String(e)), { missing: true }); await pause(waits[n]); } }
