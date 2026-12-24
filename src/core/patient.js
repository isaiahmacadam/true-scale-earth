// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Loads many things at the same time. One that fails, or a slow connection, must not open the city before they stand: without the
// plaza you would start in the air over open water.
const pause = (ms) => new Promise((go) => setTimeout(go, ms));

// Fetches it again after 1, 2 and 4 seconds, as the way to a phone breaks off now and then. What fails for good is marked as `missing`, and so is at once what the
// server says it doesn't have (`gone`). public/guard.js is told that something is on its way, so that it can say what the page waits for.
export async function again(get, waits = [1000, 2000, 4000]) {
  globalThis.loading?.open(1); try { return await tries(get, waits); } finally { globalThis.loading?.open(-1); }
}
async function tries(get, waits) { for (let n = 0; ; n++) try { return await get(); } catch (e) { if (n >= waits.length || e?.gone) throw Object.assign(new Error(e?.message || String(e)), { missing: true }); await pause(waits[n]); } }

// get(name) fetches and build(what, name) makes something of it, for all of them. all: once each has come or has failed. share(): 0 to 1, how much of it is done. enough: the names that are
// missing, as soon as all is settled, or when no file at all has come for `quiet` ms. That time stands still while the phone sleeps.
export function gather(names, get, build, { quiet = 45000, step = 500, failed = (name, e) => console.error('landmark', name, e) } = {}) {
  const open = new Set(names), lost = []; let idle = 0;
  const all = Promise.all(names.map((name) => Promise.resolve(name).then(get).then((what) => { idle = 0; return build(what, name); }).catch((e) => { if (e?.missing) lost.push(name); failed(name, e); }).then(() => { open.delete(name); idle = 0; }))).then(() => {});
  const still = async () => { while (open.size && idle < quiet) { await pause(step); idle += step; } };
  return { all, share: () => names.length ? 1 - open.size / names.length : 1, enough: Promise.race([all, still()]).then(() => [...lost, ...open]) };
}
