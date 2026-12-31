// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Everything on screen that is not the city.
import './style.css';
import './touch.css';

import { HELP, SOURCE, TRUE } from '../settings.js'; import { CREDIT, PLEDGE } from './credit.js';
import { way as loading } from '../intro/way.js';
import { FURTHEST, NEAREST } from './map.js'; import { area, at, box, measure, own, title, barred } from './screen.js';
import { slides } from './slide.js'; import { fingers, taps } from './fingers.js'; import { show } from './theme.js';
import { apple } from '../sound/unlock.js';
const icon = { drone: '<circle cx="5.500" cy="6" r="3"/><circle cx="18.500" cy="6" r="3"/><circle cx="5.500" cy="18" r="3"/><circle cx="18.500" cy="18" r="3"/><path d="M7.700 8.200 10 10.500M16.300 8.200 14 10.500M7.700 15.800 10 13.500M16.300 15.800 14 13.500"/><rect x="9.500" y="9.500" width="5" height="5" rx="1.500"/>', map: '<path d="M9 4 3 6.5v13L9 17l6 3 6-2.500v-13L15 7zM9 4v13M15 7v13"/>', sky: '<circle cx="9" cy="9" r="3.500"/><path d="M9 2v1.500M2 9h1.500M4 4l1 1M14 4l-1 1M8 20h9a3.500 3.500 0 0 0 0-7 5 5 0 0 0-9.500 1.500A2.800 2.800 0 0 0 8 20z"/>', set: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', pause: '<path d="M8.500 5v14M15.500 5v14"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', sound: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', mute: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>', rest: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>', home: '<path d="M12 21c4-5 6-8 6-11a6 6 0 0 0-12 0c0 3 2 6 6 11z"/><circle cx="12" cy="10" r="2"/>', info: '<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5M12 8v.01"/>', flag: '<path d="M6 21V4M6 4.500c4-2 7 2 12 0v9c-5 2-8-2-12 0"/>' };
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const phone = () => document.body.matches('.is-touch'), off = (e) => { e.classList.add('off'); clearTimeout(e.till); };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);


const way = {
  walk: '<circle cx="17" cy="6" r="2.6"/><path d="M16 11l-1.5 8 4 4 1 6M14.500 19l-2 5-3.500 4M16 11l-4.500 3-1 4M16 11l3.500 4 3.500 1.500"/>',
  bike: '<circle cx="7.500" cy="21" r="5"/><circle cx="24.500" cy="21" r="5"/><path d="M7.500 21l5-9h8.500l3.500 9M12.500 12l4 9h-9M16.500 21l4.500-9-1-3.500h3.500M10.500 10.500h4"/>',
  seaplane: '<path d="M3 12.500h26M5.500 17.500c6 2.500 14 2.500 20-.5l3-5M9 12.500l3 6M23 12.500l-3 6M6 25.500h17c2 0 3.500-1 4-2.500M11 20v5.500M20 20v5.500M5.500 17.500 3.500 9"/>',
  helicopter: '<path d="M3 6.500h24M15 6.500v4.500M8.500 17.500c0-4 3-6.500 6.500-6.500h2.500l3.500 4.500 8 .5v2.500l-8 1-2 2.500H12c-2.200 0-3.500-1.500-3.500-4zM27.500 12.500l2.500 8M8 25.500h12.500M12 22v3.500M17.500 22v3.500"/>',
  drone: `<g transform="scale(1.330)">${icon.drone}</g>`,
  gull: '<path d="M2.500 15c4-6 10-5.500 13.500 1 3.500-6.500 9.500-7 13.500-1M13.500 18.500c1.500 2 3.500 2 5 0"/>',
  motorboat: '<path d="M2.500 17.500 5 24h17.500c3.500-1 6-3.500 7-7.500zM11 17l2.500-5.500h5L21 16.800M7.500 17v-3.500h-3M2 28.500c2.500-1.500 4.500-1.500 7 0s4.500 1.500 7 0 4.500-1.500 7 0 4.500 1.500 7 0"/>',
  scooter: '<circle cx="7" cy="25" r="2.800"/><circle cx="25" cy="25" r="2.800"/><path d="M9.800 25h10.700c0-3 1.500-4.500 3.500-5L21.500 6H17"/>',
};

// what stands on the leaf beside the start page
const LEAVES = {
  news: () => '<div class="fresh"></div>',
  how: () => `<div class="keys"><div class="kb"><p><kbd>W A S D</kbd> move and steer</p><p><kbd>Q E</kbd> turn sharply</p><p><kbd>Arrows</kbd> or drag, look around</p><p><kbd>Space</kbd> jump</p><p><kbd>Shift</kbd> go faster</p><p><kbd>R</kbd> change speed</p><p><kbd>V</kbd> rides, hold to select</p><p><kbd>F</kbd> get off and on</p><p><kbd>T</kbd> take in the view</p><p><kbd>F, then G</kbd> drone</p><p><kbd>M</kbd> map</p><p><kbd>Esc</kbd> or P, pause</p><p><kbd>B</kbd> bell</p><p><kbd>L</kbd> light</p></div><div class="pb"><p><kbd>Left stick</kbd> move and steer</p><p><kbd>Right stick</kbd> look around</p><p><kbd>RT LT</kbd> faster, brake</p><p><kbd>RB</kbd> boost</p><p><kbd>LB</kbd> turn sharply</p><p><kbd>A</kbd> jump</p><p><kbd>Y</kbd> change vehicle</p><p><kbd>X</kbd> change speed</p><p><kbd>B</kbd> bell</p><p><kbd>D-pad ↑</kbd> light</p><p><kbd>D-pad ↓</kbd> take in the view</p><p><kbd>View</kbd> map</p><p><kbd>Menu</kbd> everything else</p></div></div>`,
  pick: (man) => `<div class="cities"><button><b>${esc(man.name)}</b><span>Ready to explore</span></button><a href="${SOURCE}/blob/main/docs/BUILD_A_CITY.md" target="_blank" rel="noopener"><b>Your city next?</b><span>How to build it with us</span></a></div>`,
};
export class UI {
  constructor(root, man, on) {
    this.root = root; this.man = man; this.on = on; root.classList.add('title'); measure();
    root.innerHTML = `<div class="shade"></div>
      <div class="hud where" aria-live="off"><b></b><span></span></div>
      <div class="hud tools"><button class="menu" aria-label="Menu" aria-expanded="false"><svg viewBox="0 0 24 24">${icon.menu}</svg></button>${[['map', 'Map'], ['sky', 'Time and weather'], ['set', 'Settings'], ['info', 'About and sources'], ['rest', 'Take in the view'], ['pause', 'Pause']].map(([k, t]) => `<button data-p="${k}" title="${t}" aria-label="${t}"><svg viewBox="0 0 24 24">${icon[k]}</svg><span class="only">${t === 'Time and weather' ? 'Weather' : t === 'About and sources' ? 'About' : k === 'rest' ? 'View' : t}</span></button>`).join('')}<button class="only" data-p="sound" aria-label="Volume"><svg viewBox="0 0 24 24">${icon.sound}</svg><span class="only">Volume</span></button><button class="only home" aria-label="Back to the street"><svg viewBox="0 0 24 24">${icon.home}</svg><span class="only">To street</span></button></div>
      <button class="hud only noise"></button><div class="hud pad" aria-hidden="true"><svg viewBox="0 0 96 96"><circle cx="48" cy="48" r="46"/><circle cx="48" cy="48" r="27" class="slow"/><circle cx="48" cy="48" r="19" class="nub"/><path d="M41 17l7-7 7 7M41 79l7 7 7-7M17 41l-7 7 7 7M79 41l7 7-7 7"/></svg></div>
      <div class="hud speed"><b>0</b><span>km/h</span><i class="gas" hidden aria-hidden="true"><u></u></i><i class="alt" hidden></i><div class="btns"><button data-a="mode" aria-label="Change speed mode">30</button><button data-a="go" aria-label="Switch between ways of getting around"></button><button data-a="view" class="fly">View</button></div></div>
      <div class="hud ways off" role="status"></div><div class="hud card off" role="note"></div>
      <div class="hud mini"><button aria-label="Open map"><canvas width="312" height="312"></canvas></button></div>
      <div class="hud touch"><button class="boost big" data-n="Boost">Boost</button><button class="mid" data-a="jump">Jump</button><div class="fly lever" role="slider" aria-label="Throttle" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100"><i></i></div><button class="kind" aria-label="Vehicle, bell and speed" aria-expanded="false"></button></div><div class="hud more"></div>
      <div class="thumbs" aria-hidden="true"><div>Push to go faster, pull down to brake</div><div>Drag to look</div></div>
      <div class="ground-wait" role="status" hidden>Loading the ground ahead…</div>
      <div class="dip"></div><button class="hud offer off">Take in the view <kbd class="kb">T</kbd><kbd class="pb">D-pad down</kbd></button><button class="hud offer aboard off"><span></span> <kbd class="kb">V</kbd><kbd class="pb">Y</kbd></button><div class="hud pilot off" role="status">Autopilot</div><div class="hud pilot gone off" role="status">Esc pauses and brings the cursor back</div><div class="hud stick" hidden><u></u><i></i></div><div class="hud hint off" role="status"></div><div class="hud note off" role="status"><b></b><p></p><small></small></div>
      <div class="wait" role="status"><span class="doing"></span><p aria-hidden="true"><i></i><i></i><i></i></p><div><small aria-hidden="true">${root.querySelector('.news')?.innerHTML || ''}</small><button>Trouble loading?</button></div></div>
      <section class="start"><p class="name">True Scale Earth</p><button class="theme" type="button" aria-label="Dark colours"></button><div class="city"><h1 style="--fit: ${Math.min(1, 9 / man.name.length)}"><button class="pick" aria-expanded="false">${esc(man.name)}<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1 3.500l5 5 5-5"/></svg></button></h1><p>Our first city, at true scale. Ride, walk or fly.</p></div><button class="go" disabled><b><span>Start exploring</span><small class="doing">Unrolling the map</small></b><i aria-hidden="true"><b><span>Start exploring</span><small class="doing">Unrolling the map</small></b></i></button><div class="links"><a href="${HELP}" target="_blank" rel="noopener">Help build it</a><a href="${TRUE}" target="_blank" rel="noopener">Accuracy map</a><button class="how" aria-expanded="false"><span class="kb">Keys</span><span class="pb">Buttons</span></button></div><div class="foot"><p class="by">${CREDIT}</p><p class="by open">${PLEDGE}</p><button class="news" aria-expanded="false">${root.querySelector('.news')?.innerHTML || ''}</button></div></section>`;
    show(); this.q = (s) => root.querySelector(s); this.go = this.q('.go'); this.go.disabled = false; this.go.onclick = () => on.start(); loading.show(); for (const k of Object.keys(LEAVES)) this.q('.' + k).onclick = () => this.leaf(k); document.addEventListener('pointerdown', (e) => { if (this.fold && !e.target.closest('.leaf, .how, .pick, .news')) this.leaf(null); }); document.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.leaf(null); }); this.q('.wait button').onclick = () => globalThis.loading?.tell?.(); this.q('.mini button').onclick = () => on.map(true); this.fingers();
    this.q('.offer').onclick = () => on.rest(); this.q('.aboard').onclick = () => on.go(this.boards);
    root.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => b.dataset.p === 'map' ? on.map(true) : b.dataset.p === 'rest' ? on.rest() : b.dataset.p === 'pause' ? on.pause(!this.paused) : this.panel(b.dataset.p)); this.mode(`Mode ${on.state.mode}`); root.querySelectorAll('[data-a]').forEach((b) => b.onclick = (e) => { if (!b.dataset.held || !e.detail) on[b.dataset.a](); });
    root.addEventListener('click', (e) => { if (e.detail) document.activeElement?.blur?.(); });   // so that Space jumps instead of pressing the last button again
    this.steps = { open: () => true, read() {}, go() {}, start() {} };      // see learn()
    this.speedEl = this.q('.speed b'); this.miniCv = this.q('.mini canvas');
  }
  // the buttons that only a finger needs: the menu, the vehicle button and its row
  fingers() {
    const t = this.q('.tools'), menu = this.q('.menu'), kind = this.q('.kind'), noise = this.q('.noise'); this.shutAll = (but) => { if (but !== 't') { t.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); this.q('.touch').classList.remove('away'); } if (but !== 'm') { this.q('.more').classList.remove('open'); kind.setAttribute('aria-expanded', 'false'); } };
    this.menu = (on) => { if (on) this.on.panel?.(); t.classList.toggle('open', on); this.shutAll('t'); menu.setAttribute('aria-expanded', String(on)); this.q('.touch').classList.toggle('away', on); }; menu.onclick = () => this.menu(!t.classList.contains('open')); kind.onclick = () => { this.shutAll('m'); const on = this.q('.more').classList.toggle('open'); if (on) this.on.panel?.(); kind.setAttribute('aria-expanded', String(on)); this.row(); };
    t.addEventListener('click', (e) => { if (!e.composedPath().includes(menu)) this.shutAll(); }); this.q('.home').onclick = () => this.on.recover(); let deaf = false; noise.onpointerdown = () => { deaf = this.on.deaf(); }; noise.onclick = () => { if (!deaf || !this.on.state.sound) this.on.set('sound', !this.on.state.sound); if (this.on.state.sound) this.on.wakeSound(); this.noise(); }; this.noise();       // switched on but not running: the tap starts it
    // Boost is held, and a thumb that slides off it looks around. Jump works the moment it is touched.
    const hold = (b, set, move) => { let id = null; fingers(b, { down: (e) => { if (id !== null) return; id = e.id; b.classList.add('held'); b.from = at(e); b.free = false; set(true, e); }, move: (e) => { if (e.id === id) move?.(e, b); }, up: (e) => { if (e.id !== id) return; id = null; b.classList.remove('held'); set(false); } }); };
    hold(this.q('.boost'), (on) => this.on.boost(on), (e, b) => { const [x, y] = at(e), dx = x - b.from[0], dy = y - b.from[1]; if (!b.free && Math.hypot(dx, dy) < 26) return; if (b.free) this.on.look(dx * .0054, dy * .0054); b.free = true; b.from = [x, y]; });
    const jump = this.q('.touch [data-a=jump]'); hold(jump, (on) => { if (on) this.on.jump(); this.on.hop(on); }); jump.dataset.held = 1;
    const lever = this.q('.lever'), pull = (e) => { const [, top, , low] = box(lever), v = Math.min(1, Math.max(0, (low - 14 - at(e)[1]) / (low - top - 28))); this.on.lever(Math.abs(v - .5) < .035 ? .5 : v); }; hold(lever, (on, e) => on ? pull(e) : this.on.lever(), pull);      // let go: the plane keeps its throttle, the helicopter hovers
    slides(this.root); taps(this.root); for (const n of ['letgo', 'unpress']) addEventListener(n, () => this.lift?.()); this.root.addEventListener('contextmenu', (e) => { if (e.pointerType !== 'mouse') e.preventDefault(); });
    addEventListener('pointerdown', () => this.wake(), { passive: true, capture: true });
    // A press beside an open menu closes it and does nothing else: the city and the other buttons get neither the press nor its click
    let eaten = false; const eat = (e) => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); };
    addEventListener('pointerdown', (e) => { eaten = !!(this.open || this.q('.tools.open, .more.open')) && !e.target.closest?.('.panel, .tools button, .more button, .kind'); if (!eaten) return; eat(e); this.shutAll(); if (this.open) this.panel(null); }, { capture: true });
    for (const n of ['touchstart', 'mousedown', 'click']) addEventListener(n, (e) => { if (eaten && (n !== 'click' || e.detail)) eat(e); }, { capture: true, passive: false });
  }
  noise() { const on = this.on.state.sound, b = this.q('.noise'); b.innerHTML = `<svg viewBox="0 0 24 24">${on ? icon.sound : icon.mute}</svg>`; b.setAttribute('aria-label', on ? 'Sound is on' : 'Sound is off'); b.classList.toggle('mute', !on); }
  // the row beside the vehicle button: how to get around, and what this vehicle can do
  row() {
    const r = this.q('.more'), g = this.garage; if (!g || !r.classList.contains('open')) return; const flying = this.root.classList.contains('flying'), b = (attr, art, text, on) => `<button ${attr} class="${on ? 'on' : ''}${/light/.test(attr) ? ' night' : ''}">${art}<span>${esc(text)}</span></button>`, art = (k) => `<svg viewBox="0 0 32 32">${way[k] || way.walk}</svg>`;
    r.innerHTML = g.fitting().map((k) => b(`data-k="${k}"`, art(k), g.label(k), k === g.now)).join('') + (flying ? b('data-b="view"', '', 'View') : b('data-b="mode"', '', this.lm || '') + (g.now === 'motorboat' ? b('data-b="view"', '', 'View') : b('data-b="bell"', '', 'Bell')) + b('data-b="light"', '', 'Light'));
    r.querySelectorAll('[data-k]').forEach((e) => e.onclick = () => { this.shutAll(); if (e.dataset.k !== g.now) this.on.go(e.dataset.k); }); r.querySelectorAll('[data-b]').forEach((e) => e.onclick = () => { this.on[e.dataset.b](); this.row(); });
  }
  // the controls step back after a while without a finger on the screen
  wake() { this.root.classList.remove('calm'); clearTimeout(this.calm); this.calm = setTimeout(() => this.root.classList.add('calm'), 5000); }
  lever(v) { const p = Math.round(v * 100); if (p === this.lv) return; this.lv = p; const e = this.q('.lever'); e.style.setProperty('--g', p / 100); e.setAttribute('aria-valuenow', p); }
  // what each thumb does, in words: the left one until it has ridden, the right one until it has looked around, or for a while
  thumbs(which) { const t = this.q('.thumbs'); if (which === undefined) { t.classList.add('on'); this.wake(); setTimeout(() => this.thumbs(1), 20000); } else t.children[which].classList.add('done'); }
  // the leaf beside the start page: how, the keys and buttons, or pick, the cities. The same one again, or null, folds it away
  leaf(k) {
    if (!k && !this.fold) return; const was = this.fold?.k; this.fold?.e.remove(); this.fold = null; if (k && k !== was) { this.fold = { k, e: el(`<section class="leaf"><p class="name">${k === 'pick' ? 'Cities' : k === 'news' ? 'What’s new' : '<span class="kb">Keys</span><span class="pb">Buttons</span>'}</p><button class="close" aria-label="Close"><svg viewBox="0 0 20 20"><path d="M3 3l14 14M17 3L3 17"/></svg></button>${LEAVES[k](this.man)}</section>`) }; this.root.append(this.fold.e); for (const b of this.fold.e.querySelectorAll('button')) b.onclick = () => this.leaf(null); if (k === 'news') import('./news.js').then((m) => this.fold?.k === k && m.news(this.fold.e, { el, esc })); }
    for (const n of Object.keys(LEAVES)) this.q('.' + n).setAttribute('aria-expanded', this.fold?.k === n);
  }
  // dark at once, then the picture comes back
  cut() { const d = this.q('.dip'); d.style.transition = 'none'; d.classList.add('on'); d.offsetWidth; d.style.transition = ''; d.classList.remove('on'); }
  // a button for quiet music beside the start button; f switches it and says whether it plays now
  tune(f) { if (this.q('.tune')) return; const b = el('<button class="tune" aria-pressed="false"><span>Play music</span></button>'); this.q('.links').append(b); b.onclick = () => { const on = f(); b.setAttribute('aria-pressed', on); b.firstChild.textContent = on ? 'Music is on' : 'Play music'; }; }
  fade(on) { this.q('.dip').classList.toggle('on', !!on); }
  // the start screen steps aside while the camera flies in. Waits: the city isn't there yet, and a line below the drawing of it says how far it is
  leave(waits = false) { this.leaf(null); this.root.classList.add('leaving'); this.root.classList.toggle('waits', waits); title(false); this.sideways(); }
  dark(on) { this.root.classList.toggle('dark', on); }
  // taking in the view: everything steps aside, and for a moment a small line says how to go on
  quiet(on) {
    this.root.classList.toggle('quiet', on); this.onward?.remove(); this.onward = null; if (!on) return;
    this.root.append(this.onward = el(`<p class="onward" role="status">${this.on.touching() && !document.body.classList.contains('is-pad') ? 'Tap to go on' : 'Take a step to go on'}</p>`));
  }
  offer(on, seat = false) { const e = this.q('.offer'); if (on && seat !== this.seated) { this.seated = seat; e.firstChild.data = seat ? 'Sit down ' : 'Take in the view '; } if (on === this.offered) return; this.offered = on; e.classList.toggle('off', !on); }
  // beside something you can get into, for as long as you stand there: what it is called and its name in the vehicle list, or null
  // next: whether V and Y would do it too. If not, the button is there without them
  aboard(kind, text, next = true) { if (kind) this.q('.aboard').classList.toggle('later', !next); if (kind === this.boards) return; if (kind) { this.boards = kind; this.q('.aboard span').textContent = text; } else this.boards = null; this.q('.aboard').classList.toggle('off', !kind); }
  // the camera is locked to the mouse: for as long as the cursor is gone, a line says how to get it back
  gone(is) { this.q('.gone').classList.toggle('off', !is); }
  pilot(on) { this.q('.pilot').classList.toggle('off', !on); }
  // What steps through the menus with a controller comes a moment after the start, which waits for enough. Until it is there no button of one does anything, so that nothing is pressed by accident
  learn() { import('./steps.js').then(({ Steps }) => { this.steps = new Steps(this); }).catch(() => { this.steps.open = () => false; }); }
  // the sheet beside the city while the game is paused, see pause.js. d: where you are and what it is like there, or false to take it away
  pause(d) { this.halted = d; if (this.paused) this.paused.leave(); this.paused = null; if (d) import('./pause.js').then((m) => { if (this.halted !== d) return; const e = m.halt(this, d, { el, esc }); this.paused = { leave: () => m.leave(e), renew: (d) => m.renew(this, e, d, { esc }) }; }); }
  again(text) { for (const e of this.go.querySelectorAll('span')) e.textContent = text; }      // what the start button says to someone who carries on
  playing(on) { this.root.classList.remove('leaving', 'waits'); this.root.classList.toggle('title', !on); show(on); title(!on); this.sideways(); }
  // The city lies on its side on an upright phone: a word about it, upright, that goes by itself or as soon as the phone is turned.
  // A browser whose bars stay on the screen gets another one, see room.js
  sideways() {
    if (this.told) return; this.told = true; const plain = () => { const e = el(`<div class="sideways" role="status"><svg viewBox="0 0 48 48"><rect x="14" y="6" width="20" height="36" rx="4"/><path d="M22 37h4"/></svg>Turn your ${area.h < 600 ? 'phone' : 'tablet'} sideways</div>`); this.root.append(e); e.onanimationend = (a) => { if (a.target === e) e.remove(); }; };
    if (barred()) import('./room.js').then((m) => m.room(this.root, plain)).catch(() => area.turned && plain()); else if (area.turned) plain();
  }
  // a finger on the city itself: the sheet or row that was open goes away
  // a controller took over, or was put down: its buttons are named instead of keys, and the touch controls step aside
  pad(on) { document.body.classList.toggle('is-pad', on); }
  touch() { document.body.classList.add('is-touch'); this.shutAll(); if (this.open) this.panel(null); }
  speed(v) { const t = String(Math.round(v)); if (this.last !== t) { this.last = t; this.speedEl.textContent = t; } }
  // metres above the water, or null on the ground
  // in the air: height above the water, and the throttle, whose middle is the cruise
  height(z, gas = null) { const g = gas === null ? '' : Math.round(gas * 50); if (g !== this.lg) { this.lg = g; const e = this.q('.gas'); e.hidden = g === ''; e.style.setProperty('--g', g / 50); } const t = z === null ? '' : `${Math.round(z).toLocaleString('en')} m up`; if (t === this.lz) return; this.lz = t; const e = this.q('.alt'); e.hidden = z === null; e.textContent = t; this.root.classList.toggle('flying', z !== null); }
  where([a, b], n) { const k = a + b + n; if (k === this.lw) return; this.lw = k; this.q('.where b').textContent = a || n; const w = this.q('.where'); w.classList.remove('old'); clearTimeout(this.old); this.old = setTimeout(() => w.classList.add('old'), 5000); this.q('.where span').textContent = a ? [b && `at ${b}`, n].filter(Boolean).join(', ') : ''; }
  mode(t, boost) { if (t === this.lm) return; this.lm = t; this.root.querySelectorAll('[data-a=mode]').forEach((b) => { b.textContent = t; b.classList.toggle('on', !!boost); }); }
  // the same row for as long as V is held: list, and which one is marked, or null once that is over. G does nothing in it
  pick(garage, list, mark) {
    const row = this.q('.ways'), held = row.classList.contains('held'); if (!list) { if (held) { row.classList.remove('held'); row.classList.add('off'); } return; } clearTimeout(this.wt); this.picks = false;
    if (!held) { row.innerHTML = `${list.map((k) => this.way(garage, k)).join('')}<small><kbd>←</kbd> <kbd>→</kbd> or the mouse, then let go</small>`; list.forEach((_, i) => { const e = row.children[i]; e.onpointermove = () => this.on.mark(i); e.onclick = () => this.on.mark(i, true); }); row.classList.add('held'); row.classList.remove('off'); }
    list.forEach((_, i) => row.children[i].classList.toggle('on', i === mark));
  }
  way(garage, k, on, asked) { return `<div class="${on ? 'on' : ''}"><svg viewBox="0 0 32 32">${way[k] || way.walk}</svg>${garage.label(k)}${k === 'drone' && asked ? '<kbd class="kb">G</kbd>' : ''}</div>`; }
  // a short row of the ways to get around, with the current one lit. asked: a key brought it, so G picks the drone from it
  ways(garage, quiet, asked = false) {
    this.garage = garage; const now = garage.now, row = this.q('.ways'), draw = (k) => `<svg viewBox="0 0 32 32">${way[k] || way.walk}</svg>`; this.root.querySelectorAll('[data-a=go]').forEach((b) => { b.innerHTML = `${draw(now)}<span>${garage.label(now)}</span>`; }); this.q('.kind').innerHTML = draw(now); this.root.classList.toggle('afoot', now === 'walk'); const heli = now === 'helicopter', bold = heli || now === 'seaplane'; this.root.classList.toggle('heli', heli); this.root.classList.toggle('bold', bold); this.root.classList.toggle('afloat', now === 'motorboat'); this.q('.touch [data-a=jump]').textContent = bold ? 'Bold' : now === 'gull' ? 'Flap' : 'Jump'; this.row();
    if (quiet) return; this.picks = asked; row.innerHTML = garage.fitting().map((k) => this.way(garage, k, k === (garage.up ? 'drone' : now), asked)).join('') + (asked ? '<small class="kb">Hold <kbd>V</kbd> to select</small>' : ''); row.classList.remove('off', 'held'); clearTimeout(this.wt); this.wt = setTimeout(() => row.classList.add('off'), asked && garage.fitting().includes('drone') ? 4000 : 1800);      // with the drone in it long enough to read the row and then press G
  }
  // whether that row is in sight and a key brought it. G counts only then: not in the row after a flight, or a second press would take off again
  get choosing() { return !!this.picks && !this.q('.ways').matches('.off'); }
  // that choice is over, and so is the row that offers it
  unpick() { if (this.picks) { this.picks = false; this.q('.ways').classList.add('off'); } }
  stick(s) { const e = this.q('.stick'); e.hidden = !s; this.q('.pad').classList.toggle('off', !!s); if (s) { e.dataset.gait = s.gait || ''; e.classList.toggle('rim', s.far > 1.28); e.style.left = s.x + 'px'; e.style.top = s.y + 'px'; const k = 36 / Math.max(1, Math.hypot(s.dx, s.dy)); e.lastElementChild.style.transform = `translate(${s.dx * k}px,${s.dy * k}px)`; } }
  // On a phone a hint and a place you found are the same line at the top edge. The hint comes at once, because it says what to do now; the place steps aside and comes back for the time it had left, at least 2 seconds
  hint(t, ms = 5000) {
    if (this.hush) return; const h = this.q('.hint'), n = this.q('.note'); h.textContent = t; if (phone()) { if (!n.matches('.off')) n.left = Math.max(2000, n.ends - Date.now()); off(n); } this.up(h, ms);
  }
  up(e, ms) { const n = this.q('.note'); off(e); e.classList.remove('off'); e.left = 0; e.ends = Date.now() + ms; e.till = setTimeout(() => { off(e); if (n.left) n.till = setTimeout(() => this.up(n, n.left), 400); }, ms); }
  // the keys of what you just got into, in the corner of the eye: rows of [[keys], what they do], or null to take them away
  card(rows, ms = 16000) { const c = this.q('.card'); clearTimeout(this.ct); if (!rows) return c.classList.add('off'); c.innerHTML = rows.map(([k, t]) => `<b>${k.map((x) => `<kbd>${esc(x)}</kbd>`).join('')}</b><span>${esc(t)}</span>`).join(''); c.classList.remove('off'); this.ct = setTimeout(() => c.classList.add('off'), ms); }
  // a place you found: its name, a sentence, a count. Without words it goes, and doesn't come back
  note(...t) {
    if (this.hush) return; const n = this.q('.note'), ms = !t[0] ? 0 : phone() ? 1500 + 50 * t.join('').length : 9000; t.forEach((x, i) => { n.children[i].textContent = x; });
    if (!ms || phone() && !this.q('.hint').matches('.off')) { off(n); n.left = ms; } else this.up(n, ms);
  }

  panel(k) {
    const same = this.open === k; this.root.classList.toggle('busy', !!this.mapEl); this.p?.remove(); this.p = this.open = this.status = this.tick = null; this.root.querySelectorAll('[data-p]').forEach((b) => b.setAttribute('aria-pressed', 'false')); if (same || !k) return; this.open = k; this.on.panel?.(); this.q(`[data-p=${k}]`)?.setAttribute('aria-pressed', 'true'); const p = this.p = el('<section class="panel"><button class="shut" aria-label="Close"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3l14 14M17 3 3 17"/></svg></button></section>'); this.root.classList.add('busy'); p.firstElementChild.onclick = () => this.panel(null);
    // what is on them comes from files of their own, only for those who open one
    if (k === 'info') import('./about.js').then((m) => m.about(p, this.man, { el, esc, apple: apple() })); else import('./sheets.js').then((m) => { if (this.p === p) m.sheet(p, this, k, { el, esc, MONTH }); });
    this.root.append(p);
  }

  map(on, city, me, travel) {
    this.mapEl?.remove(); this.mapEl = null; this.root.classList.toggle('busy', !!on); if (!on) return; const races = this.on.races(), walks = this.on.walks(), what = [walks.length && 'walks', (races.length || this.man.own?.trial) && 'races'].filter(Boolean).join(' and '), What = what.charAt(0).toUpperCase() + what.slice(1), m = this.mapEl = el(`<div class="map"><canvas></canvas><div class="bar"></div><i class="aim pb"></i><button aria-label="Close map">✕</button>${what ? `<button class="flag" title="${What}" aria-label="${What}"><svg viewBox="0 0 24 24">${icon.flag}</svg></button>` : ''}</div>`), cv = m.firstElementChild, [shut, flag] = m.querySelectorAll('button'); this.root.append(m); shut.onclick = () => this.on.map(false); if (flag) flag.onclick = () => this.panel('races');
    // what the map is for, or the walk or race that was picked from the list behind the flag
    const bar = () => { const e = m.children[1], w = city.walk, r = w || races.find(([id]) => id === this.on.state.race), [name, ...size] = w ? walks.find(([id]) => id === w.id)[1].split(', ') : r ? [r[1], `${MONTH[r[2].month - 1]} ${r[2].date}`, `${r[3]} km`] : []; e.innerHTML = r ? `<b>${esc(name)}</b><span>${esc(size.join(', '))}</span>${w ? `<span class="about">${esc(`${w.effort}. ${w.note}`)}</span>` : ''}<p><button class="line">${w ? 'Start this walk' : 'Go to the start'}<kbd class="pb">Y</kbd></button><button class="hide">Hide<kbd class="pb">X</kbd></button></p>` : `<b>${esc(this.man.name)}</b><span><span class="nb">Tap a street or a boat to go there.</span><span class="pb">Left stick moves, triggers zoom, <kbd>A</kbd> goes to the cross, <kbd>B</kbd> closes${flag ? `, <kbd>X</kbd> lists the ${what}` : ''}.</span> ${city.found.size} of ${this.man.finds.length} places found.</span>`; if (r) { e.querySelector('.line').onclick = () => w ? this.on.setOut() : this.on.lineUp(); e.querySelector('.hide').onclick = () => this.course(''); } }; bar();
    const v = { x: me.x, y: me.y, s: Math.max(.22, Math.min(area.w, area.h) / 2300) }, hold = () => { v.s = Math.max(FURTHEST, Math.min(NEAREST, v.s)); }, draw = () => { hold(); if (city.full(cv, v, me, soon)) soon(); }; let due = 0; const soon = () => { hold(); due ||= requestAnimationFrame(() => { due = 0; if (this.mapEl === m) draw(); }); };        // however many moves arrive, one drawing for each picture
    const to = (x, y) => travel(x, y, (city.berths || []).find((b) => b.dock && Math.hypot(b.x - x, b.y - y) < 20 / v.s)); const fit = () => { const all = (city.walk ? [city.walk] : city.courses || []).flatMap((r) => r.runs), X = all.flatMap((r) => r.filter((_, i) => !(i % 2))), Y = all.flatMap((r) => r.filter((_, i) => i % 2)); if (!X.length) return; const [x0, x1, y0, y1] = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)]; v.x = (x0 + x1) / 2; v.y = (y0 + y1) / 2; v.s = Math.min((area.w - 80) / (x1 - x0), area.h * .75 / (y1 - y0)); }; const ps = new Map(); let moved = 0, pinch = 0; draw(); this.course = (id, walk) => { this.on.walk(walk ? id : ''); this.on.set('race', walk ? '' : id); bar(); if (id) fit(); draw(); }; document.fonts?.ready.then(() => this.mapEl === m && draw());
    own(cv); cv.onpointerdown = (e) => { ps.set(e.pointerId, at(e)); moved = ps.size > 1 ? 99 : 0; pinch = 0; cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = (e) => { const p = ps.get(e.pointerId); if (!p) return; const [X, Y] = at(e), dx = X - p[0], dy = Y - p[1]; ps.set(e.pointerId, at(e)); moved += Math.abs(dx) + Math.abs(dy); if (ps.size === 1) { v.x -= dx / v.s; v.y += dy / v.s; } else { const [a, b] = [...ps.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) v.s *= d / pinch; pinch = d; } soon(); };
    cv.onpointerup = (e) => { const [X, Y] = at(e); if (ps.delete(e.pointerId) && moved < 8) to(v.x + (X - area.w / 2) / v.s, v.y - (Y - area.h / 2) / v.s); }; cv.onpointercancel = (e) => ps.delete(e.pointerId); this.lift = () => { ps.clear(); moved = 99; };      // see takes() in main.js: whoever lets go afterwards goes nowhere
    cv.onwheel = (e) => { const [X, Y] = at(e); e.preventDefault(); const k = Math.exp(-e.deltaY * .0016), wx = v.x + (X - area.w / 2) / v.s, wy = v.y - (Y - area.h / 2) / v.s; v.s = Math.max(FURTHEST, Math.min(NEAREST, v.s * k)); v.x = wx - (X - area.w / 2) / v.s; v.y = wy + (Y - area.h / 2) / v.s; soon(); }; this.redraw = () => { ps.clear(); moved = 99; draw(); };
    this.pan = (dx, dy, zoom = 1, go = false) => { if (go) return to(v.x, v.y); v.s *= zoom; v.x += dx / v.s; v.y -= dy / v.s; soon(); };          // for a controller
  }
}
