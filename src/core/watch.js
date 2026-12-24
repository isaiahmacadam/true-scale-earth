// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Notices when the page breaks off, so that the next start can say why. When the graphics card loses its memory, which phones do
// when they are short of it, the page starts again at the same place: `save` keeps that place. Everything stays on the device.
export function watch(canvas, store, save) {
  const was = store.get('run', null), run = {}, keep = () => store.set('run', run); keep();
  addEventListener('pagehide', () => { run.end = 1; keep(); }); addEventListener('pageshow', () => { run.end = 0; keep(); }); addEventListener('visibilitychange', () => { run.away = +document.hidden; keep(); });
  for (const e of ['error', 'unhandledrejection']) addEventListener(e, (v) => { run.error ||= String(v.message || v.reason?.message || v.reason || '').slice(0, 120); keep(); });
  let once = false; const again = () => { if (once || document.hidden) return; once = true; location.reload(); };
  canvas.addEventListener('webglcontextlost', () => { run.why = 'the graphics card ran out of memory'; keep(); save(); setTimeout(again, 1500); addEventListener('visibilitychange', again); }); canvas.addEventListener('webglcontextrestored', again);
  return ending(was);
}
// what to say about the run before this one, or null when it simply ended
export function ending(was) { if (!was) return null; const why = was.why || (was.end || was.away ? '' : 'the browser closed the page'); return [why, was.error && `error: ${was.error}`].filter(Boolean).join(', ') || null; }
