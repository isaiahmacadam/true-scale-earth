// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// While a report is asked for or written, everything on the page behind its form is `inert`: neither the mouse, a finger nor the Tab key reaches it.
let deep = 0, seen = null, was = null; const shut = new Set();
const close = (nodes) => { for (const e of nodes) if (e.nodeType === 1 && !e.inert && !e.matches('.tell')) { e.inert = true; shut.add(e); } };

// root: the page. Returns what gives it back, which counts once. The game asks first and the form again, so the last of them opens the page
export function claim(root) {
  if (!deep++) { was = document.activeElement; root.classList.add('telling'); close(root.children); seen = new MutationObserver((all) => { for (const m of all) close(m.addedNodes); }); seen.observe(root, { childList: true }); }      // what comes later is closed too
  let mine = true; return () => { if (!mine) return; mine = false; if (--deep) return; seen.disconnect(); root.classList.remove('telling'); for (const e of shut) e.inert = false; shut.clear(); was?.focus?.({ preventScroll: true }); was = null; };
}
