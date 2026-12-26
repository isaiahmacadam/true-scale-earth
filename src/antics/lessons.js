// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What the gull can do, said clearly as soon as somebody is one: a card with its name, and each line gets its tick when it has been
// tried. The first time the card stays until the important ones are done, later it only comes by for a moment. The other things there
// are to find out are nobody's business here: they are never explained anywhere.
export const FIRST = ['up', 'fly', 'dive', 'land', 'call'];       // the rows of the card in this order, see KEYS in seagull.js; the last row has no tick
const STYLE = `
.is-gull .card .name { grid-column: 1 / -1; font: 600 21px 'Barlow Condensed', sans-serif; letter-spacing: .02em; } .is-gull .card span { position: relative; padding-right: 22px; } .is-gull .card .did { opacity: .62; } .is-gull .card .did::after { content: ''; position: absolute; right: 3px; top: calc(50% - 7px); width: 5px; height: 10px; border: solid var(--go); border-width: 0 2.5px 2.5px 0; transform: rotate(42deg); }
.touch .caw { display: none; } .is-gull .touch .caw { display: block; right: 72px; bottom: 89px; width: 58px; height: 58px; font-size: 13px; } .is-gull .touch .kind { bottom: 96px; }
.is-gull :is(.gull, .prey) { transition: opacity .8s; } .is-own :is(.gull, .prey, .card) { opacity: 0; transition: opacity 2.5s; }
.is-touch .is-gull .card { gap: 2px 10px; padding: 4px 10px 5px 12px; } .is-touch .is-gull .card .name { font-size: 16px; } .is-gull .thumbs { visibility: hidden; }
/* for thumbs it is the line at the top, with one thing at a time: the first that hasn't been tried */
.is-touch:not(.is-pad) .is-gull .card { padding: 6px 14px; } .is-touch:not(.is-pad) .is-gull .card :is(.name, .did, b:has(+ .did), span:not(.did) ~ *) { display: none; } .is-touch:not(.is-pad) .is-gull .card span { padding: 0; margin: 0; }`;

export class Lessons {
  constructor({ ui, name, store, call }) {
    Object.assign(this, { ui, name, store }); this.done = new Set(store.get('gull.done', [])); document.head.append(Object.assign(document.createElement('style'), { textContent: STYLE })); const T = ui.q('.touch');
    if (T) { const b = document.createElement('button'); b.className = 'caw'; b.textContent = 'Squawk'; b.addEventListener('pointerdown', (e) => { e.preventDefault(); call(); }); b.addEventListener('click', (e) => { if (!e.detail) call(); }); T.append(b); }
  }
  get new() { return FIRST.some((k) => !this.done.has(k)); }
  // the card has just been put up with plain rows: give it the name and the ticks, and the time a first flight takes
  dress() {
    const c = this.ui.q('.card'); if (c.classList.contains('off') || c.querySelector('.name')) return; const b = document.createElement('div'); b.className = 'name'; b.textContent = this.name; c.prepend(b); this.rows = [...c.querySelectorAll('span')]; this.mark(); clearTimeout(this.ui.ct); this.ui.ct = setTimeout(() => c.classList.add('off'), this.new ? 75000 : 9000);
  }
  mark() { this.rows?.forEach((e, i) => e.classList.toggle('did', this.done.has(FIRST[i]))); }
  did(k) { if (this.done.has(k)) return; this.done.add(k); this.store.set('gull.done', [...this.done]); this.mark(); if (!this.new) { clearTimeout(this.ui.ct); this.ui.ct = setTimeout(() => this.ui.q('.card').classList.add('off'), 1800); } }
  // what the player does with it
  watch(r, inp, was) { const f = r.fl; if (f.up && (inp.go > 0 || inp.turn)) this.did('fly'); if (f.up && f.since > .5 && f.vz > 1 && inp.hop) this.did('up'); if (f.up && inp.fast && (f.dive || f.vz < -2)) this.did('dive'); if (was && !f.up && inp.go < 0) this.did('land'); }
}
