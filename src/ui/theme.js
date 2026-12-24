// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Light or dark colours for the pages around the game: this start page and the page for contributors. Everybody begins with light,
// whatever the device is set to. A choice is kept on the device and counts for both pages. The panels inside the game lie over the
// city and stay as they are.
const html = document.documentElement, KEY = 'theme', BAR = { light: '#ffffff', dark: '#12171a' };
// the button shows what a tap brings: a moon while it is light, a sun while it is dark
const MOON = '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>', SUN = '<circle cx="12" cy="12" r="4"/><path d="M12 2.5V5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3 7 7M17 17l1.7 1.7M18.7 5.3 17 7M7 17l-1.7 1.7"/>';
let tell = () => {};
export const isLight = () => html.dataset.theme !== 'dark';

// playing: the city fills the screen, so the phone's own bars go back to dark
export function show(playing = false) {
  const light = isLight(); document.querySelector('meta[name=theme-color]')?.setAttribute('content', light && !playing ? BAR.light : BAR.dark);
  for (const b of document.querySelectorAll('.theme')) { b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${light ? MOON : SUN}</svg>`; b.title = light ? 'Dark colours' : 'Light colours'; b.setAttribute('aria-label', b.title); }
}
export function start(said) {
  tell = said; try { if (localStorage.getItem(KEY) === 'dark') html.dataset.theme = 'dark'; } catch { /* no storage: light */ }
  show(); document.addEventListener('click', (e) => {
    if (!e.target.closest?.('.theme')) return; const dark = isLight(); if (dark) html.dataset.theme = 'dark'; else delete html.dataset.theme;
    try { if (dark) localStorage.setItem(KEY, 'dark'); else localStorage.removeItem(KEY); } catch { /* then it lasts until the page is closed */ } show(); tell(!dark);
  });
}
