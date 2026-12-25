// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A new map can go online while somebody plays the one before. From then on the server only has files of the new one, which don't fit what is loaded: the ground would stay empty,
// or houses would stand beside their place. So when a file of the city doesn't come, can't be read, or is newer than the page itself, the page as it is online is asked which map
// it belongs to (tools/mark.mjs writes that into it). If it is another one, the game waits for a calm moment, says why and opens itself afresh, where you are: play/resume.js.
// The same is done once for a part of the program that never came (`lost` in core/patient.js): without it the streets could stay without people for the whole visit.
// It asks for the page and not for version.json, because the page is exactly what a reload brings: so it can't go round in circles, and code without a new map disturbs nobody.
const ASK = [0, 30, 120], REST = 300, LATE = 60000;      // s after a doubt at which it asks, and for which it is quiet afterwards; ms that files of one version may lie apart
const MORE = ' once more';
const GAP = 4, RIDE = 90, SAID = 4;                      // s of empty ground after which it doesn't wait for a calm moment, s it waits for one on a ride, s to read the line in

export const markOf = (html) => html.match(/<meta name="map" content="([^"]*)"/)?.[1] || '';
export class Newer {
  // news: of city/format.js. mark: the map this page belongs to. born: ms, when the page was made. look(): the page as it is online, as text. now(): 'open' when nothing is lost by opening it
  // at once, 'calm', 'busy', 'air', or 'never' while it can't be, and whether the ground here is empty: [how, empty]. tell(words, ms). go(mark): opens it, or gives false when that was tried before
  constructor({ news, mark, born, came, look, now, tell, go, lost = new Set() }) { Object.assign(this, { news, lost, mark, came, look, now, tell, go, t: 0, asked: ASK.length, next: 0, bare: 0, held: 0, left: null, to: null, over: !mark }); this.newest = born || Infinity; }
  doubt() { if (this.asked < ASK.length || this.t < this.next) return; this.asked = 0; this.from = this.t; }
  async ask() {
    this.asked++; this.next = this.t + REST; const m = await this.look().then(markOf, () => ''); if (m && m !== this.mark) { this.to = m; this.asked = ASK.length; }
  }
  // every second or so
  step(dt) {
    if (this.over) return; this.t += dt; const { news } = this; if (news.date > this.newest + LATE) { this.newest = news.date; this.next = 0; this.doubt(); } if (news.missed) { news.missed = 0; this.doubt(); }
    if (!this.to && this.lost.size) this.to = this.part = this.mark + MORE;
    if (!this.to) { if (this.asked < ASK.length && this.t - this.from >= ASK[this.asked]) return this.ask(); return; }
    const [how, empty] = this.now(); this.bare = empty ? this.bare + dt : 0; if (how === 'never') return; if (how === 'open') return this.open(); if (this.left !== null) { if ((this.left -= dt) <= 0) this.open(); return; }
    this.held += how !== 'air' ? dt : 0; if (how === 'calm' || this.bare >= GAP || this.held >= RIDE) { this.left = SAID; this.tell(this.part ? 'A part of the city did not arrive. It opens again in a moment, right where you are.' : 'A new version of the city is online. It opens in a moment, right where you are.', SAID * 1000 + 1500); }
  }
  open() { if (this.go(this.to) !== false) { this.over = true; return; } if (this.part) { this.lost.clear(); Object.assign(this, { to: null, part: null, left: null, held: 0 }); } else this.over = true; this.tell('Part of the city did not arrive. Opening the page again brings it.', 7000); }
}
// How a browser does it. Each map is opened only once by itself. came: whether this page was opened for a new map. note: writes down where you are
export function renew(note, { doc = document, at = location, keep = sessionStorage, get = fetch } = {}) {
  const read = (k) => { try { return keep.getItem(`tsc.${k}`); } catch { return null; } }, put = (k, v) => { try { keep.setItem(`tsc.${k}`, v); return true; } catch { return false; } }, came = read('came') === '1'; if (came) put('came', '');
  return {
    came, mark: doc.querySelector('meta[name="map"]')?.content || '', born: Date.parse(doc.lastModified) || 0, look: async () => { const r = await get(at.href.split('#')[0], { cache: 'no-store' }); return r.ok ? r.text() : ''; },
    go(m) { if (read('map') === m || !put('map', m)) return false; put('came', m.endsWith(MORE) ? '' : '1'); note(); at.reload(); },
  };
}
