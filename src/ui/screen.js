// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The area the game is drawn in. A phone or tablet always plays in landscape: where the browser cannot turn the page itself
// (an iPhone cannot), an upright phone gets the whole game turned by a quarter, fingers included. While somebody turns the device
// the game stays where it is on the glass: held upright after lying on its left or its right side, it is turned the one way or the other.
// The start page is the exception: it stands upright on an upright phone, and the quarter turn begins with the ride.
const coarse = matchMedia('(pointer: coarse)');
// lies: how the game lies on the glass, in degrees clockwise from the top of the device. left: turned the other way round
export const area = { w: innerWidth, h: innerHeight, turned: false, left: false, lies: 0 };
// How the page lies there. An iPad counts screen.orientation.angle from its long side and the other way round, `orientation` is right on every device.
const page = () => ((globalThis.orientation ?? globalThis.screen?.orientation?.angle ?? 0) + 360) % 360;
let front = true, kept = null, seen = '';                            // how the game lay when the device last came to rest, and what was measured last
const now = () => `${innerWidth} ${innerHeight} ${page()}`;

export function measure() {
  const w = innerWidth, h = innerHeight, turned = !front && coarse.matches && h > w * 1.05, p = page(), left = turned && kept === (p + 270) % 360; seen = now(); Object.assign(area, turned ? { w: h, h: w } : { w, h }, { turned, left, lies: (p + (left ? 270 : turned ? 90 : 0)) % 360 });
  document.body.classList.toggle('turned', turned); document.body.classList.toggle('left', left); const s = document.documentElement.style; s.setProperty('--w', `${area.w}px`); s.setProperty('--h', `${area.h}px`); return area;
}
// where a pointer is, seen from the top left corner of the game
export const at = (e) => area.left ? [innerHeight - e.clientY, e.clientX] : area.turned ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY];

// the place of a part of the controls, in the same terms: left, top, right, bottom
export const box = (e) => { const r = e.getBoundingClientRect(); return area.left ? [innerHeight - r.bottom, r.left, innerHeight - r.top, r.right] : area.turned ? [r.top, innerWidth - r.right, r.bottom, innerWidth - r.left] : [r.left, r.top, r.right, r.bottom]; };

// While the device turns, Safari tells the new size and the new direction in any order, sometimes late and in steps, and swings the
// picture round. So a curtain covers the turn, fingers let go, and until nothing has changed for a moment every picture looks again.
const REST = 420; let until = 0, was = '';
function follow() {
  if (now() !== seen) dispatchEvent(new Event('resize')); const s = `${area.lies} ${area.turned} ${page()}`; if (s !== was) { was = s; until = performance.now() + REST; document.body.classList.add('turning'); dispatchEvent(new Event('turning')); }
  if (performance.now() < until) return requestAnimationFrame(follow); until = 0; kept = area.lies; if (scrollX || scrollY) scrollTo(0, 0); document.body.classList.remove('turning');
}
const go = () => { const idle = !until; until = performance.now() + REST; if (idle) follow(); };
export function settle() {
  if (!coarse.matches) return; measure(); kept = area.lies; was = `${area.lies} ${area.turned} ${page()}`; for (const n of ['resize', 'orientationchange', 'pageshow']) addEventListener(n, (e) => { if (!e.isTrusted) return; if (n === 'resize') measure(); go(); });
}

// the start page is there, or the city takes the whole screen
export function title(on) { if (on === front) return; front = on; const { turned } = area; if (measure().turned !== turned) { dispatchEvent(new Event('resize')); go(); } }

// The finger on e belongs to the game alone. Otherwise the browser sees a fast swipe as a throw, and swallows the next tap to stop it.
export const own = (e, when = () => true) => { for (const n of ['touchstart', 'touchmove']) e.addEventListener(n, (t) => { if (when(t) && t.cancelable) t.preventDefault(); }, { passive: false }); };

// A phone's browser that keeps its bars on the screen: it gives a page no full screen, and the game was not opened from the home screen
const alone = () => matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
export const barred = () => coarse.matches && self === top && !document.documentElement.requestFullscreen && !alone();
// its bars lie across the top of a phone held on its side, and take at least this many points from it
const BARS = 64; export const crossed = () => barred() && innerWidth > innerHeight && Math.min(screen.width, screen.height) - innerHeight > BARS;

// Android turns the page itself once it fills the screen. This must follow a tap. Inside another page it is left alone.
export function landscape() {
  if (!coarse.matches || self !== top || alone()) return; const e = document.documentElement;
  Promise.resolve(e.requestFullscreen?.({ navigationUI: 'hide' })).then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
}
