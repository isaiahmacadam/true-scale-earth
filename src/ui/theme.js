// Light or dark colours for the pages around the game: this start page and the page for contributors. Everybody begins with light,
// whatever the device is set to. A choice is kept on the device and counts for both pages. The panels inside the game lie over the
// city and stay as they are.
const html = document.documentElement, KEY = 'theme', BAR = { light: '#ffffff', dark: '#12171a' };
let tell = () => {};
export const isLight = () => html.dataset.theme !== 'dark';

// playing: the city fills the screen, so the phone's own bars go back to dark
export function show(playing = false) {
  const light = isLight(); document.querySelector('meta[name=theme-color]')?.setAttribute('content', light && !playing ? BAR.light : BAR.dark);
  for (const b of document.querySelectorAll('.theme')) b.textContent = light ? 'Dark colours' : 'Light colours';
}
export function start(said) {
  tell = said; try { if (localStorage.getItem(KEY) === 'dark') html.dataset.theme = 'dark'; } catch { /* no storage: light */ }
  show(); document.addEventListener('click', (e) => {
    if (!e.target.closest?.('.theme')) return; const dark = isLight(); if (dark) html.dataset.theme = 'dark'; else delete html.dataset.theme;
    try { if (dark) localStorage.setItem(KEY, 'dark'); else localStorage.removeItem(KEY); } catch { /* then it lasts until the page is closed */ } show(); tell(!dark);
  });
}
