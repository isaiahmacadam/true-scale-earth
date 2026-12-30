// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// How far the city has come. Whoever does the work says so here, with a share of 0 to 1 that only counts upwards, and everything that shows the
// progress follows: the start button, the line below the drawing of the city, and the drawing itself. Nothing in it is made up: if the
// work stands still, so does the bar. The page only glides from one true number to the next, see --p in style.css.
// Each part: how much of the whole wait it is on an ordinary phone connection, and what is being done, in the words of a player.
export const PARTS = { map: [.42, 'Unrolling the map'], streets: [.32, 'Building the streets around you'], light: [.26, 'Adding light and colour'] };
const done = {}, PATIENCE = 9000;                        // ms without any news, and the page says that it knows
let late = 0; const slow = () => { late = 0; if (!way.ready && !globalThis.loading?.failed) say(navigator.onLine === false ? 'Waiting for the connection' : 'A little longer, still loading'); };
const say = (t) => { for (const e of document.querySelectorAll('.doing')) if (e.textContent !== t) e.textContent = t; };
export const way = {
  took: {},                                            // seconds after the page was opened at which a part was done, shown with the frame rate
  tell: null,                                          // hears every new number, for the drawing of the city
  get p() { let p = 0; for (const k in PARTS) p += PARTS[k][0] * (done[k] || 0); return p; },
  share: (k) => done[k] || 0,
  get now() { return Object.keys(PARTS).find((k) => !(done[k] >= 1)) || null; },
  get ready() { return !this.now; },
  set(k, v) { if (!(v > (done[k] || 0))) return; const was = Math.floor(this.p * 100); done[k] = Math.min(1, v); if (v >= 1) this.took[k] = +(performance.now() / 1000).toFixed(1); globalThis.loading?.beat(Math.floor(this.p * 100) > was); this.show(); },
  // also for a page that was drawn anew. Every text that names the work has the class `doing`
  show() {
    if (!globalThis.document) return; const s = document.documentElement.style; clearTimeout(late); if (this.now) { late = setTimeout(slow, PATIENCE); say(PARTS[this.now][1]); } this.tell?.(this.p); s.setProperty('--p', this.p.toFixed(3)); for (const k in PARTS) s.setProperty(`--${k}`, (done[k] || 0).toFixed(3));
    document.querySelector('.go')?.classList.toggle('ready', this.ready);
  },
};
