// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Notices when the page breaks off, so that the next start can say why, and can be lighter on a phone (see lighter() below). When the graphics card loses its memory, which phones do
// when they are short of it, the page starts again at the same place: `save` keeps that place. Everything stays on the device.
let run = {}, keep = () => {};
export function watch(canvas, store, save) {
  const was = store.get('run', null); run = {}; keep = () => store.set('run', run); keep();
  addEventListener('pagehide', () => { run.end = 1; keep(); }); addEventListener('pageshow', () => { run.end = 0; keep(); }); addEventListener('visibilitychange', () => { run.away = +document.hidden; keep(); });
  for (const e of ['error', 'unhandledrejection']) addEventListener(e, (v) => { run.error ||= String(v.message || v.reason?.message || v.reason || '').slice(0, 120); keep(); });
  let once = false; const again = () => { if (once || document.hidden) return; once = true; if (!globalThis.loading || loading.once('lost')) return location.reload(); loading.fail('The graphics card ran out of memory. Closing other tabs and programs helps, and so does a lighter city.', 2); };
  canvas.addEventListener('webglcontextlost', () => { run.why = 'the graphics card ran out of memory'; keep(); save(); setTimeout(again, 1500); addEventListener('visibilitychange', again); }); canvas.addEventListener('webglcontextrestored', again);
  return was;
}
// A live page can identify its own unfinished visit to another window.
export function identify(tab) { run.tab = tab; keep(); }
// the ride has begun: a page that breaks off from here on did not do so while it was loading
export const riding = () => { if (!run.rode) { run.rode = 1; keep(); } };
// what to say about the run before this one, or null when it simply ended
export function ending(was) { if (!was) return null; const why = was.why || (was.end || was.away ? '' : 'the browser closed the page'); return [why, was.error && `error: ${was.error}`].filter(Boolean).join(', ') || null; }
// Did the run before this one break off? A phone closes a page that takes too much memory without telling it, so all there is to see is that it never said goodbye.
export const cut = (was) => !!was && (!!was.why || !(was.end || was.away));
// How light this visit should be: 1 after a crash, until one visit has ended well, 2 for a month once it has happened twice, 0 for everybody else.
const MONTH = 30 * 864e5;
export function lighter(store, was, now = Date.now()) {
  const s = store.get('cuts', { n: 0, at: 0 }); if (now - s.at > MONTH) s.n = 0; if (cut(was)) Object.assign(s, { n: s.n + 1, at: now, well: 0 }); else if (was) s.well = 1; store.set('cuts', s); return s.n > 1 ? 2 : +(s.n === 1 && !s.well);
}
// The level and the resolution to begin with. On a phone each visit starts light, whatever was picked last time, and after a crash nothing heavy is left. main.js saves what
// this gives back: otherwise the level that broke the game would be there again after one good visit, and with it the next crash.
export const startLight = ({ quality, sharp }, phone, broke) => broke ? { quality: 'auto', sharp: 0 } : { quality: phone && quality !== 'low' ? 'auto' : quality, sharp };
