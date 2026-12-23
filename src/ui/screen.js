// The area the game is drawn in. A phone or tablet always plays in landscape: where the browser cannot turn the page itself
// (an iPhone cannot), an upright phone gets the whole game turned by a quarter, fingers included.
const coarse = matchMedia('(pointer: coarse)');
export const area = { w: innerWidth, h: innerHeight, turned: false };

export function measure() {
  const w = innerWidth, h = innerHeight, turned = coarse.matches && h > w * 1.05; Object.assign(area, turned ? { w: h, h: w, turned } : { w, h, turned });
  document.body.classList.toggle('turned', turned); const s = document.documentElement.style; s.setProperty('--w', `${area.w}px`); s.setProperty('--h', `${area.h}px`); return area;
}
// where a pointer is, seen from the top left corner of the game
export const at = (e) => area.turned ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY];

// the place of a part of the controls, in the same terms: left, top, right, bottom
export const box = (e) => { const r = e.getBoundingClientRect(); return area.turned ? [r.top, innerWidth - r.right, r.bottom, innerWidth - r.left] : [r.left, r.top, r.right, r.bottom]; };

// The finger on e belongs to the game alone. Otherwise the browser sees a fast swipe as a throw, and swallows the next tap to stop it.
export const own = (e, when = () => true) => { for (const n of ['touchstart', 'touchmove']) e.addEventListener(n, (t) => { if (when(t) && t.cancelable) t.preventDefault(); }, { passive: false }); };

// Android turns the page itself once it fills the screen. This must follow a tap. Inside another page it is left alone.
export function landscape() {
  if (!coarse.matches || self !== top || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches) return; const e = document.documentElement;
  Promise.resolve(e.requestFullscreen?.({ navigationUI: 'hide' })).then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
}
