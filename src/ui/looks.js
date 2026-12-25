// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The first look around shows what does it: a mouse and the four arrow keys, if they are switched on. What you press lights up.
// It goes by itself and comes back only once, when the camera gets locked to the mouse in the settings. Loaded only for that moment, and its style comes with it.
const STYLE = `
.looks { position: absolute; left: 50%; bottom: calc(max(20px, var(--sb)) + 12%); translate: -50% 0; padding: 18px 30px 16px; border-radius: 18px; background: var(--glass); font-weight: 600; font-size: 17px; text-align: center; pointer-events: none; animation: looks 7s both; }
.looks div { display: flex; justify-content: center; align-items: center; gap: 24px; } .looks p { margin: 12px 0 0; white-space: nowrap; } .looks small { display: block; margin-top: 2px; font-size: 14px; font-weight: 500; opacity: .85; }
.looks svg { height: 74px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; } .looks .key { stroke-width: 1.8; } .looks :is(.key, .press) { fill: rgba(12, 24, 31, .45); transition: fill .12s; } .looks .lit { fill: var(--go); } .looks .lit + path { stroke: #0c1f0a; } .looks i { width: 1px; height: 52px; background: currentColor; opacity: .3; }
.busy .looks, .quiet .looks, #ui:has(.paused, .map, .photobars, .note:not(.off)) .looks { visibility: hidden; }
@keyframes looks { 0% { opacity: 0; } 5%, 92% { opacity: 1; } 100% { opacity: 0; } }`;
const KEYS = [['ArrowUp', 41, 3, 'M54 20v-9M50 15l4-4 4 4'], ['ArrowLeft', 11, 33, 'M29 46h-10M23 42l-4 4 4 4'], ['ArrowDown', 41, 33, 'M54 41v10M50 47l4 4 4-4'], ['ArrowRight', 71, 33, 'M79 46h10M85 42l4 4-4 4']];
const MOUSE = '<svg viewBox="0 0 100 62"><path class="press" data-c="mouse" d="M36 25V19a14 14 0 0 1 14-14v20z"/><path d="M50 5a14 14 0 0 1 14 14v24a14 14 0 0 1-28 0V19A14 14 0 0 1 50 5zM36 25h28M50 5v20"/><path d="M22 24l-7 7 7 7M78 24l7 7-7 7"/></svg>';

// lock: the camera follows the mouse without a button. arrows: the keys look around. held: the keys that are down already
export function looks(root, { lock, arrows }, held = []) {
  if (!document.getElementById('looks')) document.head.append(Object.assign(document.createElement('style'), { id: 'looks', textContent: STYLE }));
  const e = document.createElement('div'); e.className = 'looks'; e.setAttribute('role', 'status'); const keys = `<svg viewBox="0 0 108 62">${KEYS.map(([c, x, y, d]) => `<rect class="key" data-c="${c}" x="${x}" y="${y}" width="26" height="26" rx="6"/><path d="${d}"/>`).join('')}</svg>`;
  e.innerHTML = `<div>${MOUSE}${arrows ? `<i></i>${keys}` : ''}</div><p>Look around<small>${lock ? 'Just move the mouse' : 'Drag, or lock the camera to the mouse in the settings'}</small></p>`; e.setAttribute('aria-label', `Look around with the mouse${arrows ? ' or the arrow keys' : ''}`); root.append(e);
  const lit = (c, on) => e.querySelector(`[data-c=${c}]`)?.classList.toggle('lit', on), all = { keydown: (k) => /^Arrow/.test(k.code) && lit(k.code, true), keyup: (k) => /^Arrow/.test(k.code) && lit(k.code, false), pointerdown: (p) => p.pointerType === 'mouse' && lit('mouse', true), pointerup: () => lit('mouse', false) };
  for (const c of held) if (/^Arrow/.test(c)) lit(c, true); for (const n in all) addEventListener(n, all[n], { capture: true, passive: true }); e.onanimationend = () => { for (const n in all) removeEventListener(n, all[n], { capture: true }); e.remove(); }; return e;
}
