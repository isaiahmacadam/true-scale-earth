// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The sheets behind the menu: settings, sound, time and weather. One line for each thing, its name on the left and what to choose on the right.
// The first page of the settings holds what people change most and fits every phone without scrolling, the rest waits behind the quiet links at its foot.
import { FOOT } from '../settings.js'; import { clock, stillLight } from '../life/calendar.js'; import { MUTED, apple } from '../sound/unlock.js';

const MANY = [['none', 'None'], ['light', 'Light'], ['heavy', 'Busy']], PAGES = { ride: 'Controls', sound: 'Sound', more: 'More' }, TITLE = { set: 'Settings', sky: 'Time and weather', races: 'Walks and races', ...PAGES };

// k: the sheet, or a page of the settings with `from`, the sheet that it goes back to
export function sheet(p, ui, k, { el, esc, MONTH }, from) {
  const { on } = ui, s = on.state, touch = document.body.classList.contains('is-touch'), list = el('<div class="lines"></div>'), add = (h) => { const e = el(h); list.append(e); return e; };
  // a few words, one of them chosen
  const pick = (label, key, options, set = (v) => on.set(key, v), name = label) => { const w = add(`<div class="one">${label ? `<span>${label}</span>` : ''}<div class="seg" role="radiogroup" aria-label="${name}"></div></div>`), all = options.map(([v, t]) => { const b = el(`<button role="radio" data-v="${v}">${esc(t)}</button>`); b.onclick = () => { set(v); show(); ui.tick?.(); }; return b; }), show = () => all.forEach((b, i) => b.setAttribute('aria-checked', s[key] === options[i][0] && !(key === 'wind' && s.windSpeed != null))); w.lastElementChild.append(...all); show(); return show; };
  // on or off. The device may refuse, then it goes back
  const turn = (label, key, { at = s[key], set = (v) => on.set(key, v) } = {}) => { const i = add(`<label class="one"><span>${label}</span><input type="checkbox" role="switch" data-k="${key}" ${at ? 'checked' : ''}></label>`).lastElementChild; i.onchange = async () => { if (await set(i.checked) === false) i.checked = false; }; return i; };
  const slide = (label, key, { at = s[key] ?? .8, min = 0, max = 1, step = .05, set = (v) => on.set(key, v) } = {}) => { const w = add(`<label class="one"><span>${label}<b></b></span><input type="range" data-k="${key}" min="${min}" max="${max}" step="${step}" value="${at}"></label>`), i = w.lastElementChild; i.oninput = () => { set(+i.value); ui.tick?.(); }; return [i, w.querySelector('b')]; };
  const words = (t) => add(`<p>${t}</p>`), volume = () => slide('Volume', 'volAll', { at: s.sound ? s.volAll ?? .8 : 0, set: (v) => { if (v) on.set('volAll', v); if (s.sound !== v > 0) on.set('sound', v > 0); } });      // at nothing the sound is off

  const drawn = () => { const p = words(''); (ui.tick = () => { p.hidden = s.quality !== 'auto'; const t = `Auto draws ${{ phone: 'the lightest level', low: 'Low', medium: 'Medium', high: 'High', ultra: 'Ultra' }[on.level()]} here.`; if (p.textContent !== t) p.textContent = t; })(); };      // what Auto stands for on this device
  const rate = () => { pick('Frame rate', 'rate', on.rates()); const p = words(''), before = ui.tick; (ui.tick = () => { before?.(); const t = s.rate === 'auto' ? '60 where your device can hold it, otherwise an even 30.' : s.rate === 120 || s.rate === 'max' ? 'Your screen sets the limit, on most it is 60.' : ''; p.hidden = !t; if (p.textContent !== t) p.textContent = t; })(); turn('Show the frame rate', 'fps'); };

  // the choices that the experimental settings add, as far as this device has them. Without the switch there are none
  const more = s.experimental && on.extra, most = more && !more.phone, many = most ? [...MANY, ['chaotic', 'Chaotic']] : MANY;

  if (k === 'set') {
    pick('Graphics', 'quality', [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra'], ...(most ? [['xultra', 'XUltra']] : [])]); if (!touch) drawn(); pick('Resolution', 'sharp', on.resolutions()); if (!touch) rate();
    const mouse = !touch || matchMedia('(any-pointer: fine)').matches; pick('Traffic', 'traffic', many); if (s.people !== undefined) pick('People', 'people', many);
    if (more) { const [i, far] = slide('Draw distance', 'distance', { at: s.distance || 0, max: more.max, step: 1, set: (v) => { on.set('distance', v); say(); } }), say = () => { i.ariaValueText = far.textContent = ['1×', '1.25×', '1.5×', 'XUltra'][s.distance || 0]; }; say(); }
    volume(); if (mouse) { let p; turn('Lock camera to mouse', 'lock', { set: (v) => { on.set('lock', v); p.hidden = !v; } }); p = words('Esc pauses and brings the cursor back.'); p.hidden = !s.lock; }
    turn('Steady camera', 'motion', { at: s.motion === 'off', set: (v) => on.set('motion', v ? 'off' : 'gentle') });
    if (on.photo && !ui.root.classList.contains('photo')) add('<div class="one"><span>Photo mode</span><button data-do="photo">Open</button></div>').lastElementChild.onclick = () => { ui.panel(null); on.photo(); };
    if (matchMedia('(pointer: coarse)').matches) { const p = words('This level lasts until you close the game. Next time it starts on Low again.'); (ui.tick = () => { p.hidden = s.quality === 'auto' || s.quality === 'low'; })(); }      // see startLight in core/watch.js
  }
  if (k === 'ride') {
    pick('Top speed', 'mode', [[30, '30 km/h'], [45, '45 km/h']]); pick('On foot', 'foot', Object.entries(FOOT).map(([id, f]) => [id, f.label]));
    if (!touch || matchMedia('(any-pointer: fine)').matches) turn('Look with the arrow keys', 'arrows');
    turn('Invert flight controls', 'stick', { at: s.stick === 'down', set: (v) => on.set('stick', v ? 'down' : 'up') }); words('When on, down climbs and up dives, as in a real plane.');
    turn('Ride on alone after a while', 'auto'); if (touch) { turn('Look around with the right thumb', 'thumb'); turn('Steer by tilting', 'tilt'); }
    if (on.pad) { const c = words(''); ui.status = () => { const t = `Controller: ${on.pad()}`; if (c.textContent !== t) c.textContent = t; }; ui.status(); }
  }
  if (k === 'sound') { volume(); for (const [key, label] of [['volRide', 'Your ride and steps'], ['volCity', 'City and people'], ['volNature', 'Water and weather']]) slide(label, key); turn('Music now and then', 'music'); turn('Show what people say', 'words'); if (apple()) words(MUTED); }
  if (k === 'more') { if (touch) rate(); turn('Planes overhead', 'planes'); if (ui.man.own?.trial) turn('Race starts', 'starts'); turn('Show every tree', 'trees'); if (s.drops !== undefined) turn('Water drops on the view', 'drops'); if (s.blur !== undefined) turn('Slight motion blur', 'blur'); for (const [name, label] of on.extras?.() || []) turn(esc(label), name, { at: s.away !== name, set: (v) => on.set('away', v ? '' : name) });
    // the switch stays off until the question is answered, also while what it needs is on its way
    const load = () => on.experiments().catch(() => null); let waits = false, line = null; const tell = (t) => { (line ||= add('<p role="status"></p>')).textContent = t; lay(); }; load();
    const i = turn('Experimental settings', 'experimental', { set: async (v) => {
      if (!v) return on.set('experimental', false); i.checked = false; if (waits) return false; waits = true; tell('Loading');
      const x = await new Promise((r) => { const t = setTimeout(r, 10000); load().then((m) => { clearTimeout(t); r(m); }); }); waits = false; if (!list.isConnected) return false;
      if (x) ask(x); else tell('This part did not arrive. Reload to get it.'); return false;
    } });
  }
  if (k === 'sky') {
    const D = on.date, day = (d) => { const { month, date } = D.of(d); return `${MONTH[month - 1]} ${date}`; };
    const [hour, now] = slide('Time', 'hour', { at: s.hour, max: 23.9, step: .1 }), [date, that] = slide('Date', 'day', { at: s.day, min: 1, max: D.days, step: 1, set: (v) => on.set('when', v) }), days = pick('Season', 'day', [...Object.entries(ui.man.seasons || {}), ['Today', D.today]].map(([t, d]) => [d, t]), (v) => { const h = stillLight(s.hour, D.light(s.day), D.light(v)); on.set('when', v); if (h !== s.hour) on.set('hour', h); }), sun = words('');
    pick('Weather', 'weather', [['clear', 'Clear'], ['cloudy', 'Cloudy'], ['fog', 'Fog'], ['rain', 'Rain']]); const winds = pick('Wind', 'wind', [['auto', 'Auto'], ['calm', 'Calm'], ['windy', 'Windy']]); let blown = () => {};
    if (more) {      // a speed of your own takes the mark off the three words, and each of them takes the speed back
      const [wind, speed] = slide('Wind speed', 'windSpeed', { max: 20, step: 1 }), [rain, wet] = slide('Rainfall', 'rainAmount', { at: s.rainAmount ?? 1 });
      blown = () => { const v = s.windSpeed; winds(); wind.value = v ?? { calm: 1, windy: 12 }[s.wind] ?? 4; wind.ariaValueText = (speed.textContent = v == null ? '' : `${Math.round(v * 3.6)} km/h`) || 'Not set'; rain.closest('.one').hidden = s.weather !== 'rain'; rain.value = s.rainAmount ?? 1; rain.ariaValueText = wet.textContent = `${Math.round((s.rainAmount ?? 1) * 100)}%`; };
    }
    turn('Let time pass', 'cycle', { set: v => { on.set('cycle', v); ui.tick(); } });
    const fast = turn('Fast time', 'fastTime').closest('.one');
    ui.tick = () => { fast.hidden = !s.cycle; blown(); if (document.activeElement !== hour || s.cycle) hour.value = s.hour; if (+date.value !== s.day) date.value = s.day; const { rise, set } = D.light(s.day), t = rise === null || set === null ? '' : `Sunrise ${clock(rise)}, sunset ${clock(set)}`; if (now.textContent !== clock(s.hour)) now.textContent = clock(s.hour); if (that.textContent !== day(s.day)) { that.textContent = day(s.day); sun.textContent = t; days(); } }; ui.tick();
    // the evenings with fireworks, to go there at once, and fireworks on any night
    const m = on.moments?.(); if (m?.any) {
      const when = (r) => [[r.day && day(r.day), r.hour !== undefined && clock(r.hour)].filter(Boolean).join(', '), r.last && `Last held in ${r.last}`, r.note].filter(Boolean).join('. ');
      const w = add(`<div class="moments">${m.rows().map((r) => `<button data-m="${esc(r.id)}"><b>${esc(r.name)}</b><span>${esc(when(r))}</span></button>`).join('')}${m.canFire ? `<button class="now"><b>${m.on ? 'Stop the fireworks' : 'Fireworks now'}</b></button>` : ''}</div>`);
      w.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { ui.panel(null); m.visit(b.dataset.m); }; }); w.querySelector('.now')?.addEventListener('click', () => { ui.panel(null); m.now(); });
    }
  }
  // the named walks and the yearly races, behind the flag on the map. A race stands in the streets by itself around its day, and one picked here at any date
  if (k === 'races') {
    if (ui.man.own?.trial) {
      const button = add('<button class="one" data-trial><span>' + esc(ui.man.own.trial) + '</span><span>Race</span></button>');
      button.onclick = async () => {
        button.disabled = true;
        try { await on.timeTrial(p, { el, esc }); }
        catch (e) { console.error(e); button.textContent = 'Could not load the races. Try again'; }
        finally { button.disabled = false; }
      };
    }
    const row = (id, walk, on, name, more) => { add(`<button class="one" data-${walk ? 'w' : 'r'}="${esc(id)}" aria-pressed="${on}"><span>${esc(name)}</span><span>${esc(more)}</span></button>`).onclick = () => { ui.panel(null); ui.course(id, walk); }; };
    for (const [id, label, picked] of on.walks()) { const [name, ...size] = label.split(', '); row(id, true, picked, name, size[0]); } for (const [id, name, { month, date }] of on.races()) row(id, false, id === s.race, name, `${MONTH[month - 1]} ${date}`);
  }

  // two columns on a phone
  const lay = () => { const n = list.children.length; list.style.setProperty('--rows', k === 'sky' ? `repeat(${n - !!list.querySelector('.moments')}, auto) 1fr` : `repeat(${k === 'set' ? Math.max(4, Math.ceil(n / 2)) : Math.ceil(n / 2)}, auto)`); }; lay(); if (k === 'set') list.style.setProperty('--cols', 'auto minmax(0, 1fr)');
  for (const e of p.querySelectorAll('h2, .lines, .links, .ask')) e.remove(); if (k !== 'ride') ui.status = null; const go = (to, back) => { sheet(p, ui, to, { el, esc, MONTH }, back); ui.steps.go(null); p.scrollTop = 0; p.querySelector(back ? '.back' : `[data-page=${k}]`)?.focus({ preventScroll: true }); };
  // before the experimental settings come on: what they add here, and what they cost. However it closes, only "Turn on" does it
  function ask(x) {
    for (const e of p.querySelectorAll('h2, .lines')) e.remove(); const a = el(`<div class="ask" role="group" aria-labelledby="ask" aria-describedby="ask-1 ask-2 ask-3"><p id="ask-1">This adds ${x.phone ? '' : 'XUltra graphics, chaotic traffic, chaotic people, '}a draw distance slider, and wind and rain sliders in Time and weather.</p><p id="ask-2">They can make the game very slow.${x.phone ? '' : ' A dedicated graphics card is strongly recommended.'}</p><p id="ask-3">Nothing changes until you pick one. You can turn this off again at any time.</p><div><button class="yes">Turn on</button><button data-do="no">Not now</button></div></div>`), [yes, no] = a.querySelectorAll('button');
    const back = () => { if (!a.isConnected) return; go('more', from); const i = p.querySelector('[data-k=experimental]'); ui.steps.go(i); i.focus({ preventScroll: true }); }; yes.onclick = async () => { await on.set('experimental', true); back(); }; no.onclick = back;
    p.append(el('<h2 id="ask">Turn on experimental settings?</h2>'), a); p.scrollTop = 0; ui.steps.go(no); no.focus({ preventScroll: true });
  }
  p.append(el(from ? `<h2><button class="back" aria-label="Back to the settings"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M8 1.500 3.500 6 8 10.500"/></svg>${TITLE[k]}</button></h2>` : `<h2>${TITLE[k]}</h2>`), list); if (from) p.querySelector('.back').onclick = () => go(from);
  if (p.trialResult) { p.trialResult({ el, esc }); delete p.trialResult; }
  if (k === 'set') { const w = el(`<div class="links">${Object.entries(PAGES).map(([id, t]) => `<button data-page="${id}">${t}</button>`).join('')}<button data-do="report">Report</button></div>`); w.querySelectorAll('[data-page]').forEach((b) => { b.onclick = () => go(b.dataset.page, k); }); w.lastElementChild.onclick = () => ui.on.report(); p.append(w); }
}
