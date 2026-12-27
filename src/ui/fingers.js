// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Every finger by itself, however many there are. Touch events carry a list of all fingers on the screen, so one that the browser
// forgot (Safari does, when it turns a touch into a gesture of its own) is noticed and let go. A mouse or a pen counts as a finger too.
const down = new Map();                                // finger: how to let go of it
const sweep = (e) => { const there = new Set([...e.touches, ...e.changedTouches].map((t) => t.identifier)); for (const [id, end] of [...down]) if (!there.has(id)) end(id); };
for (const n of ['touchstart', 'touchend', 'touchcancel']) globalThis.addEventListener?.(n, sweep, { capture: true, passive: true });
for (const n of ['blur', 'pagehide', 'turning']) globalThis.addEventListener?.(n, () => { for (const [id, end] of [...down]) end(id); });

// The fingers that land on el: { down, move, up }, each with { id, clientX, clientY, type }. The browser gets nothing of them.
export function fingers(el, on) {
  const mine = new Set(), point = (t) => ({ id: t.identifier, clientX: t.clientX, clientY: t.clientY, type: 'touch' }), end = (id) => { if (mine.delete(id)) { down.delete(id); on.up?.({ id }); } };
  const each = (n, f) => el.addEventListener(n, (e) => { if (e.cancelable) e.preventDefault(); for (const t of e.changedTouches) f(point(t)); }, { passive: false });
  each('touchstart', (p) => { end(p.id); mine.add(p.id); down.set(p.id, end); on.down?.(p); }); each('touchmove', (p) => { if (mine.has(p.id)) on.move?.(p); }); each('touchend', (p) => end(p.id)); each('touchcancel', (p) => end(p.id));
  const other = (n, f) => el.addEventListener(n, (e) => { if (e.pointerType !== 'touch') f({ id: `p${e.pointerId}`, clientX: e.clientX, clientY: e.clientY, type: e.pointerType, button: e.button, buttons: e.buttons }, e); });
  other('pointerdown', (p, e) => { try { el.setPointerCapture(e.pointerId); } catch { /* already gone */ } mine.add(p.id); on.down?.(p); }); other('pointermove', (p) => { if (mine.has(p.id)) on.move?.(p); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) other(n, (p) => end(p.id));
}

// A tap on a button counts while other fingers are on the screen as well. Browsers only make a click out of a finger that is alone.
export function taps(root, slop = 12) {
  const at = new Map();
  root.addEventListener('touchstart', (e) => { if (!e.defaultPrevented) for (const t of e.changedTouches) { const b = t.target.closest?.('button'); if (b) at.set(t.identifier, [b, t.clientX, t.clientY]); } }, { passive: true });
  root.addEventListener('touchmove', (e) => { for (const t of e.changedTouches) { const a = at.get(t.identifier); if (a && Math.hypot(t.clientX - a[1], t.clientY - a[2]) > slop) at.delete(t.identifier); } }, { passive: true });
  root.addEventListener('touchend', (e) => { for (const t of e.changedTouches) { const [b] = at.get(t.identifier) || []; at.delete(t.identifier); if (!b?.isConnected || b.disabled || !e.cancelable) continue; e.preventDefault(); b.click(); } }, { passive: false });
  root.addEventListener('touchcancel', (e) => { for (const t of e.changedTouches) at.delete(t.identifier); }, { passive: true });
}
