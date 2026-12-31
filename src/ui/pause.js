// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The pause: the paper of the start page slides in beside the city, with the name of the city, what this is, and where you are.
// Loaded after the start, and its style comes with it. Sizes follow --w and --h, because on an upright phone it lies in the turned game.
const STYLE = `
body { --halt: clamp(320px, calc(var(--w) * .4), 560px); }
.halt { --pad: clamp(16px, calc(var(--h) * .046), 42px);
  --wide: 4; position: absolute; inset: 0 auto 0 0; width: calc(var(--halt) + var(--sl)); padding: max(var(--pad), var(--st)) var(--pad) max(var(--pad), var(--sb)) calc(var(--pad) + var(--sl)); display: flex; flex-direction: column; overflow: hidden; background: var(--paper); border-right: 1px solid var(--line); font-size: 16px; line-height: 1.35; pointer-events: auto; transition: translate .32s ease; }
.halt:not(.paused) { translate: -100% 0; pointer-events: none; } @starting-style { .halt { translate: -100% 0; } }
.halt > * { flex-shrink: 0; } .halt :is(p, h1) { margin: 0; } .halt .name { display: flex; justify-content: space-between; font: 600 clamp(20px, calc(var(--h) * .032), 24px)/1 var(--card); } .halt .name span { color: var(--soft); }
.halt .way { flex: 1 1 0; min-height: 0; } .halt h1 { font: 600 min(calc((var(--halt) - 2 * var(--pad)) / var(--wide)), calc(var(--h) * .24))/.8 var(--card); text-indent: -.03em; white-space: nowrap; }
.halt .what { margin: clamp(8px, calc(var(--h) * .022), 18px) 0 clamp(10px, calc(var(--h) * .03), 26px); font-size: clamp(13px, calc((var(--halt) - 2 * var(--pad)) * .0445), 19px); white-space: nowrap; }
.halt .go { width: 100%; min-height: 44px; padding: clamp(10px, calc(var(--h) * .02), 18px) 24px clamp(11px, calc(var(--h) * .022), 20px); font: 600 clamp(20px, calc(var(--h) * .032), 24px)/1 var(--card); }
.halt .spot { display: flex; justify-content: space-between; gap: 20px; margin-top: clamp(10px, calc(var(--h) * .025), 20px); } .halt .spot div { min-width: 0; } .halt .spot div + div { flex-shrink: 0; text-align: right; } .halt .spot :is(b, span) { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .halt .spot b { font-weight: 600; } .halt .spot span { font-size: 15px; color: var(--soft); }
.halt .foot { flex: .8 1 auto; display: flex; align-items: flex-end; padding: 8px 0 0; font-size: clamp(11.5px, calc(var(--halt) * .026), 14px); color: var(--soft); font-variant-numeric: tabular-nums; white-space: nowrap; }
.halt .way { container-type: size; } .halt .way svg { width: 100%; height: 100%; fill: none; stroke: var(--ink); stroke-width: 2.6; stroke-linecap: round; opacity: .26; } .halt .web { fill: var(--ink); stroke: none; opacity: .4; } @container (max-height: 120px) { .halt .way svg { display: none; } }
/* a quiet way to say what is wrong here, see report.js */
.halt .report { align-self: flex-start; min-height: 44px; margin-top: clamp(0px, calc(var(--h) * .02 - 6px), 12px); padding: 0; font: 600 clamp(17px, calc(var(--h) * .027), 20px)/1 var(--card); color: var(--ink); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 5px; } .halt .report:hover { color: var(--red); }
/* what you were looking at glides to the middle of the part beside the sheet, never faster than the sheet that hides its edge */
#ui:has(.paused) .hud:not(.tools, .noise) { opacity: 0; } #ui:has(.paused) .hud:not(.tools, .noise) * { pointer-events: none; }
body:has(.halt) #view { transition: translate .32s ease; } body:has(.paused) #view { translate: calc((var(--halt) + var(--sl)) / 2) 0; } body.turned:has(.paused) #view { translate: 0 calc((var(--halt) + var(--sl)) / 2); } body.turned.left:has(.paused) #view { translate: 0 calc((var(--halt) + var(--sl)) / -2); }
@media (prefers-reduced-motion: reduce) { body:has(.halt) #view { transition: none; } }`;
// Only builds with VITE_PAUSE=sheet show the sheet, all others show the small line.
const SHEET = import.meta.env?.VITE_PAUSE === 'sheet', LINE = `
.halt-line { position: absolute; left: 50%; bottom: calc(max(20px, var(--sb)) + 6px); transform: translateX(-50%); display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 8px 14px; max-width: calc(var(--w) * .56); padding: 9px 16px; border-radius: 12px; background: rgba(12, 24, 31, .82); font-size: 13.5px; font-variant-numeric: tabular-nums; pointer-events: auto; }
.halt-line:not(.paused) { display: none; } .halt-line .go { background: var(--go); color: #0c1f0a; font-weight: 700; padding: 7px 14px; border-radius: 9px; } .halt-line .report { padding: 7px 0; text-decoration: underline; text-underline-offset: 4px; } .halt-line p { display: contents; }
/* where it would reach the small map or the buttons beside the speed it lies above them, like the row of vehicles */
@media (max-width: 480px) and (min-height: 481px), (min-width: 721px) and (max-width: 1080px) and (min-height: 481px) { body:not(.is-touch) .halt-line { bottom: calc(max(20px, var(--sb)) + 172px); } }
/* on a phone one low row: where you are on the left, in two lines, and the buttons beside it */
.is-touch .halt-line { bottom: max(12px, var(--sb)); flex-wrap: nowrap; width: max-content; max-width: calc(var(--w) - 2 * max(14px, var(--sl), var(--sr))); padding: 6px 6px 6px 14px; } .is-touch .halt-line p { display: block; margin: 0; font-size: 12.5px; line-height: 1.4; } .is-touch .halt-line p span { margin-left: 8px; } .is-touch .halt-line p span:last-child { display: block; margin: 0; color: var(--soft); } .is-touch .halt-line button { flex: none; order: 1; min-height: 44px; } .is-touch .halt-line .go { order: 2; padding: 0 16px; font-size: 17px; }
@media (max-width: 600px) and (max-height: 340px), (max-height: 600px) and (max-width: 340px) { .is-touch .halt-line .report { width: min-content; } }`;
const LAST = 400, SKY = { clear: 'Clear', cloudy: 'Cloudy', fog: 'Fog', rain: 'Rain' };       // ms until the sheet has slid away
// the print of a webbed foot, its toes pointing up: the skin between the toes, then toes and heel. And a walk of eight across the paper
const FOOT = '<path class="web" d="M-12-9Q-5-8 0-15 5-8 12-9L0 7z"/><path d="M0 10V-17M0 7-13-10M0 7 13-10"/>';
const WALK = Array.from({ length: 8 }, (_, i) => { const t = i / 7, a = Math.atan2(200 * (.55 + .9 * t), 370), s = i % 2 ? 13 : -13; return [38 + 370 * t + Math.sin(a) * s, 252 - 200 * (.55 * t + .45 * t * t) + Math.cos(a) * s, 90 - a * 57.3]; });

// What stands on it. d: { street, hood, time, weather, spot }, gull: play/seagull.js, only while you are it. Everything about the gull
// comes from cities/<city>/gull.json: its name, and under "pause" what this game is called while you play it.
export function words(city, d, gull) {
  const sky = SKY[d.weather] || d.weather; if (!gull) return { game: 'True Scale Earth', title: city, what: 'The real city, at true scale. Yours to explore.', go: 'Keep going', here: d.street ? [d.street, d.hood || city] : [d.hood || city, ''], now: [d.time, sky], spot: d.spot };
  const { name = 'The seagull', pause: p = {} } = gull.place, n = gull.lunch.score, best = Math.max(n, gull.best || 0); return { game: p.game || 'Seagull Simulator', title: p.title || `${name}’s World`, what: p.what || 'A true-scale simulation of being a gull.', go: p.go || 'Keep going', here: [d.hood || city, [d.hood && city, d.time].filter(Boolean).join(', ')], now: [`${n} ${n === 1 ? 'point' : 'points'}`, best ? `Best: ${best}` : sky], spot: d.spot, prints: true };
}

const line = (d, esc) => [d.street, d.hood, d.time, d.weather, d.spot].filter(Boolean).map((t) => `<span>${esc(t)}</span>`).join(''), pair = (w, esc) => [w.here, w.now].map(([a, b]) => `<div><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join('');
// the hour or the weather was changed during the pause: the sheet stays and says so
export function renew(ui, e, d, { esc }) { const s = e.querySelector('.spot'); if (s) return void (s.innerHTML = pair(words(ui.man.name, d, d.gull), esc)); for (const o of e.querySelectorAll('span')) o.remove(); e.querySelector('b').insertAdjacentHTML('afterend', ` ${line(d, esc)}`); }

export function halt(ui, d, { el, esc }) {
  if (!document.getElementById('halt')) document.head.append(Object.assign(document.createElement('style'), { id: 'halt', textContent: SHEET ? STYLE : LINE }));
  if (d.trial) {
    const e = el(`<section class="${SHEET ? 'halt' : 'halt-line'} paused" role="dialog" aria-label="Paused"><p><b>Paused</b> ${esc(d.title)}</p><button class="go">Resume</button><div class="actions"></div></section>`);
    const go = e.querySelector('.go');
    go.onclick = () => ui.on.pause(false);
    for (const [label, run] of d.trial) {
      const b = el(`<button>${esc(label)}</button>`); b.onclick = run; e.querySelector('.actions').append(b);
    }
    ui.root.append(e); go.focus(); return e;
  }
  if (!SHEET) { const e = el(`<div class="halt-line paused" role="dialog" aria-label="Paused"><p><b>Paused</b> ${line(d, esc)}</p><button class="go">Keep going</button><button class="report">Report something</button></div>`); e.querySelector('.go').onclick = () => ui.on.pause(false); e.querySelector('.report').onclick = () => ui.on.report(); ui.root.append(e); return e; }
  const w = words(ui.man.name, d, d.gull), prints = w.prints ? `<svg viewBox="0 0 450 290" aria-hidden="true">${WALK.map(([x, y, a]) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(1)}) scale(1.25)">${FOOT}</g>`).join('')}</svg>` : '';
  const e = el(`<section class="halt paused" role="dialog" aria-label="Paused"><p class="name">${esc(w.game)}<span>Paused</span></p><div class="way">${prints}</div><h1><span>${esc(w.title)}</span></h1><p class="what">${esc(w.what)}</p><button class="go">${esc(w.go)}</button><div class="spot">${pair(w, esc)}</div><button class="report">Report something</button><p class="foot">${esc(w.spot)}</p></section>`);
  e.querySelector('.go').onclick = () => ui.on.pause(false); e.querySelector('.report').onclick = () => ui.on.report(); ui.root.append(e);
  // the name is as wide as the button, whatever the city is called: its width for each point of its size
  const h = e.querySelector('h1'); h.style.fontSize = '100px'; h.style.setProperty('--wide', Math.max(1, h.firstElementChild.getClientRects().length ? h.firstElementChild.offsetWidth / 100 : 4)); h.style.fontSize = ''; return e;
}
// It is no pause any more at once, and the sheet follows
export function leave(e) { e.classList.remove('paused'); setTimeout(() => e.remove(), LAST); }
