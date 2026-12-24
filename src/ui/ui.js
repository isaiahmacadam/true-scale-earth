// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Everything on screen that is not the city.
import './style.css';
import './touch.css';

import { FOOT, HELP } from '../settings.js'; import { CREDIT, OPEN_SOURCE } from './credit.js';
import { area, at, box, measure, own, title } from './screen.js';
import { slides } from './slide.js'; import { fingers, taps } from './fingers.js'; import { Steps } from './steps.js'; import { show } from './theme.js';
import { MUTED, apple } from '../sound/unlock.js';
const icon = { map: '<path d="M9 4 3 6.5v13L9 17l6 3 6-2.500v-13L15 7zM9 4v13M15 7v13"/>', sky: '<circle cx="9" cy="9" r="3.500"/><path d="M9 2v1.500M2 9h1.500M4 4l1 1M14 4l-1 1M8 20h9a3.500 3.500 0 0 0 0-7 5 5 0 0 0-9.500 1.500A2.800 2.800 0 0 0 8 20z"/>', set: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', pause: '<path d="M8.500 5v14M15.500 5v14"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', sound: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', mute: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>', rest: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>', home: '<path d="M12 21c4-5 6-8 6-11a6 6 0 0 0-12 0c0 3 2 6 6 11z"/><circle cx="12" cy="10" r="2"/>', info: '<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5M12 8v.01"/>' };
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);


const way = {
  walk: '<circle cx="17" cy="6" r="2.6"/><path d="M16 11l-1.5 8 4 4 1 6M14.500 19l-2 5-3.500 4M16 11l-4.500 3-1 4M16 11l3.500 4 3.500 1.500"/>',
  bike: '<circle cx="7.500" cy="21" r="5"/><circle cx="24.500" cy="21" r="5"/><path d="M7.500 21l5-9h8.500l3.500 9M12.500 12l4 9h-9M16.500 21l4.500-9-1-3.500h3.500M10.500 10.500h4"/>',
  seaplane: '<path d="M3 12.500h26M5.500 17.500c6 2.500 14 2.500 20-.5l3-5M9 12.500l3 6M23 12.500l-3 6M6 25.500h17c2 0 3.500-1 4-2.500M11 20v5.500M20 20v5.500M5.500 17.500 3.500 9"/>',
  helicopter: '<path d="M3 6.500h24M15 6.500v4.500M8.500 17.500c0-4 3-6.500 6.500-6.500h2.500l3.500 4.500 8 .5v2.500l-8 1-2 2.500H12c-2.200 0-3.500-1.500-3.500-4zM27.500 12.500l2.500 8M8 25.500h12.500M12 22v3.500M17.500 22v3.500"/>',
  scooter: '<circle cx="7" cy="25" r="2.800"/><circle cx="25" cy="25" r="2.800"/><path d="M9.800 25h10.700c0-3 1.500-4.500 3.500-5L21.500 6H17"/>',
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
      <div class="thumbs" aria-hidden="true"><div>Left thumb: the further you push, the faster you go. Sideways steers, down brakes.</div><div><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="6.500" fill="rgba(255,255,255,.85)" stroke="none"/><path d="M13 24H3M6 20.500 2.500 24 6 27.500M35 24h10M42 20.500l3.500 3.500-3.500 3.500"/></svg>Right thumb: drag to look</div></div>
      <div class="dip"></div><button class="hud offer off">Take in the view <kbd class="kb">T</kbd><kbd class="pb">D-pad down</kbd></button><button class="hud offer aboard off"><span></span> <kbd class="kb">V</kbd><kbd class="pb">Y</kbd></button><div class="hud pilot off" role="status">Autopilot</div><div class="hud stick" hidden><u></u><i></i></div><div class="hud hint off"></div><div class="hud note off"><b></b><p></p><small></small></div>
      <section class="start"><p class="name">True Scale Earth</p><button class="theme" type="button" aria-label="Dark colours"></button><h1>${esc(man.name)}</h1><p>The real city at true scale. Ride, walk or fly.</p><button class="go" disabled><i></i><span>Loading the city</span></button><div class="links"><a href="${HELP}" target="_blank" rel="noopener">Help build it</a></div>
        <div class="keys"><div class="kb"><p><kbd>W A S D</kbd> ride <kbd>Space</kbd> jump</p><p><kbd>Shift</kbd> boost <kbd>R</kbd> 30 or 45 km/h</p><p><kbd>V</kbd> walk, bike or scooter</p><p><kbd>M</kbd> map <kbd>P</kbd> pause</p>
          <details><summary>All keys</summary><p><kbd>Q E</kbd> turn sharply</p><p><kbd>Arrows</kbd> look around, and turn you on foot</p><p><kbd>R</kbd> on foot: walk or run <kbd>Shift</kbd> jog or sprint</p><p><kbd>F</kbd> get off and on <kbd>B</kbd> bell <kbd>L</kbd> light</p><p><kbd>T</kbd> take in the view</p></details></div>
          <div class="pb"><p><kbd>Left stick</kbd> goes and steers, <kbd>right stick</kbd> looks around</p><p><kbd>RT</kbd> faster <kbd>LT</kbd> brakes <kbd>RB</kbd> boost <kbd>A</kbd> jump</p><p><kbd>Y</kbd> the way of getting around, boards the seaplane</p><p><kbd>View</kbd> map <kbd>Menu</kbd> everything else</p>
          <details><summary>All buttons</summary><p><kbd>LB</kbd> turns sharply <kbd>X</kbd> 30 or 45 km/h <kbd>B</kbd> bell</p><p>In the plane the left stick moves the nose and turns, <kbd>RT</kbd> and <kbd>LT</kbd> move the throttle</p><p><kbd>D-pad</kbd> light, bike, time, take in the view</p></details></div></div><p class="by open">${OPEN_SOURCE}</p><p class="by">${CREDIT}</p></section>`;
    show(); this.q = (s) => root.querySelector(s); this.go = this.q('.go'); this.go.onclick = () => on.start(); this.q('.mini button').onclick = () => on.map(true); this.fingers();
    this.q('.offer').onclick = () => on.rest(); this.q('.aboard').onclick = () => on.go(this.boards);
    root.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => b.dataset.p === 'map' ? on.map(true) : b.dataset.p === 'rest' ? on.rest() : b.dataset.p === 'pause' ? on.pause(true) : this.panel(b.dataset.p)); this.mode(`Mode ${on.state.mode}`); root.querySelectorAll('[data-a]').forEach((b) => b.onclick = (e) => { if (!b.dataset.held || !e.detail) on[b.dataset.a](); });
    root.addEventListener('click', (e) => { if (e.detail) document.activeElement?.blur?.(); });   // so that Space jumps instead of pressing the last button again
    this.steps = new Steps(this); this.speedEl = this.q('.speed b'); this.miniCv = this.q('.mini canvas');
  }
  // the buttons that only a finger needs: the menu, the vehicle button and its row
  fingers() {
    const t = this.q('.tools'), menu = this.q('.menu'), kind = this.q('.kind'), noise = this.q('.noise'); this.shutAll = (but) => { if (but !== 't') { t.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); this.q('.touch').classList.remove('away'); } if (but !== 'm') { this.q('.more').classList.remove('open'); kind.setAttribute('aria-expanded', 'false'); } };
    this.menu = (on) => { t.classList.toggle('open', on); this.shutAll('t'); menu.setAttribute('aria-expanded', String(on)); this.q('.touch').classList.toggle('away', on); }; menu.onclick = () => this.menu(!t.classList.contains('open')); kind.onclick = () => { this.shutAll('m'); kind.setAttribute('aria-expanded', String(this.q('.more').classList.toggle('open'))); this.row(); };
    t.addEventListener('click', (e) => { if (!e.composedPath().includes(menu)) this.shutAll(); }); this.q('.home').onclick = () => this.on.recover(); let deaf = false; noise.onpointerdown = () => { deaf = this.on.deaf(); }; noise.onclick = () => { if (!deaf || !this.on.state.sound) this.on.set('sound', !this.on.state.sound); if (this.on.state.sound) this.on.chime(); this.noise(); }; this.noise();       // switched on but not running: the tap starts it
    // Boost is held, and a thumb that slides off it looks around. Jump works the moment it is touched.
    const hold = (b, set, move) => { let id = null; fingers(b, { down: (e) => { if (id !== null) return; id = e.id; b.classList.add('held'); b.from = at(e); b.free = false; set(true, e); }, move: (e) => { if (e.id === id) move?.(e, b); }, up: (e) => { if (e.id !== id) return; id = null; b.classList.remove('held'); set(false); } }); };
    hold(this.q('.boost'), (on) => this.on.boost(on), (e, b) => { const [x, y] = at(e), dx = x - b.from[0], dy = y - b.from[1]; if (!b.free && Math.hypot(dx, dy) < 26) return; if (b.free) this.on.look(dx * .0054, dy * .0054); b.free = true; b.from = [x, y]; });
    const jump = this.q('.touch [data-a=jump]'); hold(jump, (on) => { if (on) this.on.jump(); this.on.hop(on); }); jump.dataset.held = 1;
    const lever = this.q('.lever'), pull = (e) => { const [, top, , low] = box(lever), v = Math.min(1, Math.max(0, (low - 14 - at(e)[1]) / (low - top - 28))); this.on.lever(Math.abs(v - .5) < .035 ? .5 : v); }; hold(lever, (on, e) => on ? pull(e) : this.on.lever(), pull);      // let go: the plane keeps its throttle, the helicopter hovers
    slides(this.root); taps(this.root); this.root.addEventListener('contextmenu', (e) => { if (e.pointerType !== 'mouse') e.preventDefault(); });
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
    r.innerHTML = g.fitting().map((k) => b(`data-k="${k}"`, art(k), g.label(k), k === g.now)).join('') + (flying ? b('data-b="view"', '', 'View') : b('data-b="mode"', '', this.lm || '') + b('data-b="bell"', '', 'Bell') + b('data-b="light"', '', 'Light'));
    r.querySelectorAll('[data-k]').forEach((e) => e.onclick = () => { this.shutAll(); if (e.dataset.k !== g.now) this.on.go(e.dataset.k); }); r.querySelectorAll('[data-b]').forEach((e) => e.onclick = () => { this.on[e.dataset.b](); this.row(); });
  }
  // the controls step back after a while without a finger on the screen
  wake() { this.root.classList.remove('calm'); clearTimeout(this.calm); this.calm = setTimeout(() => this.root.classList.add('calm'), 5000); }
  lever(v) { const p = Math.round(v * 100); if (p === this.lv) return; this.lv = p; const e = this.q('.lever'); e.style.setProperty('--g', p / 100); e.setAttribute('aria-valuenow', p); }
  // what each thumb does, in words: the left one until it has ridden, the right one until it has looked around, or for a while
  thumbs(which) { const t = this.q('.thumbs'); if (which === undefined) { t.classList.add('on'); this.wake(); setTimeout(() => this.thumbs(1), 20000); } else t.children[which].classList.add('done'); }
  progress(f) { if (!this.go.disabled) return; this.go.firstElementChild.style.width = `${Math.round(f * 100)}%`; if (f >= 1) { this.go.disabled = false; this.go.firstElementChild.remove(); this.go.querySelector('span').textContent = this.start || 'Start riding'; } }
  // dark at once, then the picture comes back
  cut() { const d = this.q('.dip'); d.style.transition = 'none'; d.classList.add('on'); d.offsetWidth; d.style.transition = ''; d.classList.remove('on'); }
  // a button for quiet music beside the start button; f switches it and says whether it plays now
  tune(f) { if (this.q('.tune')) return; const b = el('<button class="tune" aria-pressed="false"><span>Play music</span></button>'); this.q('.links').prepend(b); b.onclick = () => { const on = f(); b.setAttribute('aria-pressed', on); b.firstChild.textContent = on ? 'Music is on' : 'Play music'; }; }
  fade(on) { this.q('.dip').classList.toggle('on', !!on); }
  leave() { this.root.classList.add('leaving'); title(false); this.sideways(); }       // the start screen steps aside while the camera flies in
  dark(on) { this.root.classList.toggle('dark', on); }
  // taking in the view: everything steps aside, and for a few breaths a faint ring keeps time
  quiet(on) {
    this.root.classList.toggle('quiet', on); this.breath?.remove(); this.breath = null; if (!on) return;
    this.root.append(this.breath = el(`<div class="breath" aria-live="polite"><i></i><span>Breathe in</span><span>Breathe out</span><small>${this.on.touching() && !document.body.classList.contains('is-pad') ? 'Tap to go on' : 'Take a step to go on'}</small></div>`));
  }
  offer(on, seat = false) { const e = this.q('.offer'); if (on && seat !== this.seated) { this.seated = seat; e.firstChild.data = seat ? 'Sit down ' : 'Take in the view '; } if (on === this.offered) return; this.offered = on; e.classList.toggle('off', !on); }
  // beside something you can get into, for as long as you stand there: what it is called and its name in the vehicle list, or null
  aboard(kind, text) { if (kind === this.boards) return; if (kind) { this.boards = kind; this.q('.aboard span').textContent = text; } else this.boards = null; this.q('.aboard').classList.toggle('off', !kind); }
  pilot(on) { this.q('.pilot').classList.toggle('off', !on); }
  // a small line while the game is paused: where you are, or false to take it away
  pause(rows) { this.paused?.remove(); this.paused = null; if (!rows) return; this.root.append(this.paused = el(`<div class="paused"><b>Paused</b> ${rows.map((r) => `<span>${esc(r)}</span>`).join('')}<button>Keep going</button></div>`)); this.paused.lastElementChild.onclick = () => this.on.pause(false); }
  again(text) { this.start = text; }                       // what the start button says to someone who carries on
  playing(on) { this.root.classList.remove('leaving'); this.root.classList.toggle('title', !on); show(on); title(!on); this.sideways(); }
  // The city lies on its side on an upright phone: a word about it, upright, that goes by itself or as soon as the phone is turned
  sideways() { if (!area.turned || this.told) return; this.told = true; const e = el(`<div class="sideways" role="status"><svg viewBox="0 0 48 48"><rect x="14" y="6" width="20" height="36" rx="4"/><path d="M22 37h4"/></svg>Turn your ${area.h < 600 ? 'phone' : 'tablet'} sideways</div>`); this.root.append(e); e.onanimationend = (a) => { if (a.target === e) e.remove(); }; }
  // a finger on the city itself: the sheet or row that was open goes away
  // a controller took over, or was put down: its buttons are named instead of keys, and the touch controls step aside
  pad(on) { document.body.classList.toggle('is-pad', on); }
  touch() { document.body.classList.add('is-touch'); this.shutAll(); if (this.open) this.panel(null); }
  speed(v) { const t = String(Math.round(v)); if (this.last !== t) { this.last = t; this.speedEl.textContent = t; } }
  // metres above the water, or null on the ground
  // in the air: height above the water, and the throttle, whose middle is the cruise
  height(z, gas = null) { const g = gas === null ? '' : Math.round(gas * 50); if (g !== this.lg) { this.lg = g; const e = this.q('.gas'); e.hidden = g === ''; e.style.setProperty('--g', g / 50); } const t = z === null ? '' : `${Math.round(z)} m up`; if (t === this.lz) return; this.lz = t; const e = this.q('.alt'); e.hidden = z === null; e.textContent = t; this.root.classList.toggle('flying', z !== null); }
  where([a, b], n) { const k = a + b + n; if (k === this.lw) return; this.lw = k; this.q('.where b').textContent = a || n; const w = this.q('.where'); w.classList.remove('old'); clearTimeout(this.old); this.old = setTimeout(() => w.classList.add('old'), 5000); this.q('.where span').textContent = a ? [b && `at ${b}`, n].filter(Boolean).join(', ') : ''; }
  mode(t, boost) { if (t === this.lm) return; this.lm = t; this.root.querySelectorAll('[data-a=mode]').forEach((b) => { b.textContent = t; b.classList.toggle('on', !!boost); }); }
  // a short row of the ways to get around, with the current one lit
  ways(garage, quiet) {
    this.garage = garage; const now = garage.now, row = this.q('.ways'), draw = (k) => `<svg viewBox="0 0 32 32">${way[k] || way.walk}</svg>`; this.root.querySelectorAll('[data-a=go]').forEach((b) => { b.innerHTML = `${draw(now)}<span>${garage.label(now)}</span>`; }); this.q('.kind').innerHTML = draw(now); this.root.classList.toggle('afoot', now === 'walk'); const heli = now === 'helicopter'; this.root.classList.toggle('heli', heli); this.q('.touch [data-a=jump]').textContent = heli ? 'Bold' : 'Jump'; this.row();
    if (quiet) return; row.innerHTML = garage.fitting().map((k) => `<span class="${k === now ? 'on' : ''}">${draw(k)}${garage.label(k)}</span>`).join(''); row.classList.remove('off'); clearTimeout(this.wt); this.wt = setTimeout(() => row.classList.add('off'), 1800);
  }
  stick(s) { const e = this.q('.stick'); e.hidden = !s; this.q('.pad').classList.toggle('off', !!s); if (s) { e.dataset.gait = s.gait || ''; e.classList.toggle('rim', s.far > 1.28); e.style.left = s.x + 'px'; e.style.top = s.y + 'px'; const k = 36 / Math.max(1, Math.hypot(s.dx, s.dy)); e.lastElementChild.style.transform = `translate(${s.dx * k}px,${s.dy * k}px)`; } }
  hint(t, ms = 5000) { const h = this.q('.hint'); h.textContent = t; h.classList.remove('off'); clearTimeout(this.ht); this.ht = setTimeout(() => h.classList.add('off'), ms); }
  // the keys of what you just got into, in the corner of the eye: rows of [[keys], what they do], or null to take them away
  card(rows, ms = 16000) { const c = this.q('.card'); clearTimeout(this.ct); if (!rows) return c.classList.add('off'); c.innerHTML = rows.map(([k, t]) => `<b>${k.map((x) => `<kbd>${esc(x)}</kbd>`).join('')}</b><span>${esc(t)}</span>`).join(''); c.classList.remove('off'); this.ct = setTimeout(() => c.classList.add('off'), ms); }
  note(t, p, s) { const n = this.q('.note'); n.children[0].textContent = t; n.children[1].textContent = p; n.children[2].textContent = s; n.classList.remove('off'); clearTimeout(this.nt); this.nt = setTimeout(() => n.classList.add('off'), 9000); }

  panel(k) {
    const same = this.open === k; this.root.classList.remove('busy'); this.p?.remove(); this.p = this.open = this.status = null; this.root.querySelectorAll('[data-p]').forEach((b) => b.setAttribute('aria-pressed', 'false')); if (same || !k) return; this.open = k; this.on.panel?.(); this.q(`[data-p=${k}]`)?.setAttribute('aria-pressed', 'true'); const s = this.on.state, p = this.p = el('<section class="panel"><button class="shut" aria-label="Close">✕</button></section>'); this.root.classList.add('busy'); p.firstElementChild.onclick = () => this.panel(null);
    const seg = (label, key, opts) => { const w = el(`<div><h3>${label}</h3><div class="seg" role="radiogroup" aria-label="${label}">${opts.map(([v, t]) => `<button role="radio" data-v="${v}" aria-checked="${String(s[key]) === String(v)}">${t}</button>`).join('')}</div></div>`); w.querySelectorAll('button').forEach((b) => b.onclick = () => { w.querySelectorAll('button').forEach((o) => o.setAttribute('aria-checked', o === b)); this.on.set(key, isNaN(+b.dataset.v) ? b.dataset.v : +b.dataset.v); }); p.append(w); };
    const check = (label, key) => { const r = el(`<label class="row"><span>${label}</span><input type="checkbox" ${s[key] ? 'checked' : ''}></label>`); r.lastElementChild.onchange = async (e) => { if (await this.on.set(key, e.target.checked) === false) e.target.checked = false; }; p.append(r); };
    if (k === 'sky') { p.append(el('<h2>Time and weather</h2>')); const c = (h) => `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}`, r = el(`<div><h3>Time of day <span class="clock">${c(s.hour)}</span></h3><input type="range" min="0" max="23.9" step=".1" value="${s.hour}" aria-label="Time of day"></div>`), i = r.lastElementChild; i.oninput = () => { this.on.set('hour', +i.value); r.querySelector('.clock').textContent = c(+i.value); }; this.tick = () => { if (document.activeElement !== i || s.cycle) { i.value = s.hour; r.querySelector('.clock').textContent = c(s.hour); } }; p.append(r); this.dates(p, s); this.moments(p); check('Let time pass (one day in 24 minutes)', 'cycle'); seg('Weather', 'weather', [['clear', 'Clear'], ['cloudy', 'Cloudy'], ['rain', 'Rain']]); }
    if (k === 'sound') { p.append(el('<h2>Volume</h2>')); this.volumes(p, s, check); }
    if (k === 'set') { p.append(el('<h2>Settings</h2>')); seg('Speed mode', 'mode', [[30, '30 km/h'], [45, '45 km/h']]); seg('On foot', 'foot', Object.entries(FOOT).map(([k, f]) => [k, `${f.label}, ${f.go} km/h`])); seg(document.body.classList.contains('is-pad') ? 'Left stick up in the plane' : document.body.classList.contains('is-touch') ? 'Left thumb up in the plane' : 'Up arrow in the plane', 'stick', [['up', 'Nose up'], ['down', 'Nose down']]); seg('Traffic', 'traffic', [['none', 'None'], ['light', 'Light'], ['heavy', 'Heavy']]); seg('Planes overhead', 'planes', [[true, 'On'], [false, 'Off']]); if (this.on.state.people !== undefined) seg('People', 'people', [['none', 'None'], ['light', 'Light'], ['heavy', 'Busy']]); seg('Graphics', 'quality', [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']]); seg('Resolution', 'sharp', [[0, 'Automatic'], [.6, 'Soft'], [.8, 'Clear'], [1, 'Sharp']]); seg('Steady camera', 'motion', [['gentle', 'Off'], ['off', 'On']]); check('Ride on alone when I do nothing for a while', 'auto'); check('Show every tree', 'trees'); if (this.on.pad) { const c = el('<div><h3>Controller</h3><p aria-live="off"></p></div>'); this.status = () => { const t = this.on.pad(); if (c.lastElementChild.textContent !== t) c.lastElementChild.textContent = t; }; this.status(); p.append(c); } this.volumes(p, s, check); check('Show what people say', 'words'); if (apple()) p.append(el('<p>No sound? Check that the iPhone is not in silent mode.</p>')); if (document.body.classList.contains('is-touch')) { check('Look around with the right thumb', 'thumb'); check('Steer by tilting', 'tilt'); } for (const [name, label] of this.on.extras?.() || []) { const r = el(`<label class="row"><span>${esc(label)}</span><input type="checkbox" ${s.away === name ? '' : 'checked'}></label>`); r.lastElementChild.onchange = (e) => this.on.set('away', e.target.checked ? '' : name); p.append(r); } check('Show frame rate', 'fps'); }
    if (k === 'info') import('./about.js').then((m) => m.about(p, this.man, { el, esc, apple: apple() }));      // only for those who want to read it
    this.root.append(p);
  }

  // sound on or off, and how loud each part of it is
  volumes(p, s, check) {
    const w = el('<div><h3>Sound</h3></div>'); check('Play sound', 'sound'); const on = p.lastElementChild; w.append(on); check('Rare background music, by the sea and in the air', 'music'); w.append(p.lastElementChild); for (const [k, label] of [['volAll', 'Everything'], ['volRide', 'Your ride and steps'], ['volCity', 'City, people and traffic'], ['volNature', 'Water, weather and birds']]) { const r = el(`<label class="vol"><span>${label}</span><input type="range" min="0" max="1" step=".05" value="${s[k] ?? .8}"></label>`); r.lastElementChild.oninput = (e) => this.on.set(k, +e.target.value); w.append(r); } if (apple()) w.append(el(`<p class="sun">${MUTED}</p>`)); p.append(w);
  }

  // the day of the year: a slider, the best days of each season, and when the sun rises and sets
  dates(p, s) {
    const D = this.on.date, clock = (h) => h === null ? '' : `${Math.floor(h)}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}`, name = (d) => { const { month, date } = D.of(d); return new Date(Date.UTC(D.year, month - 1, date)).toLocaleDateString('en-CA', { day: 'numeric', month: 'long', timeZone: 'UTC' }); };
    const w = el(`<div><h3>Date <span class="clock"></span></h3><input type="range" min="1" max="${D.days}" step="1" aria-label="Date"><p class="sun"></p><div class="seg days">${[['Today', D.today], ...Object.entries(this.man.seasons || {})].map(([n, d]) => `<button data-d="${d}">${esc(n)}</button>`).join('')}</div></div>`), i = w.querySelector('input'), show = () => { const { rise, set } = D.light(s.day); i.value = s.day; w.querySelector('.clock').textContent = name(s.day); w.querySelector('.sun').textContent = rise === null || set === null ? '' : `Sunrise ${clock(rise)}, sunset ${clock(set)}`; w.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', +b.dataset.d === s.day)); };
    i.oninput = () => { this.on.set('day', +i.value); show(); }; w.querySelectorAll('button').forEach((b) => b.onclick = () => { this.on.set('day', +b.dataset.d); show(); }); show(); p.append(w);
  }

  // the evenings with fireworks, to go there at once, and fireworks on any night
  moments(p) {
    const m = this.on.moments?.(); if (!m?.any) return; const D = this.on.date, clock = (h) => { const n = Math.round(h * 60); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; }, when = (r) => { const d = r.day && D.of(r.day); return [[d && `${MONTH[d.month - 1]} ${d.date}`, r.hour !== undefined && clock(r.hour)].filter(Boolean).join(', '), r.last && `Last held in ${r.last}`, r.note].filter(Boolean).join('. '); };
    const w = el(`<div><h3>Special moments</h3><div class="moments">${m.rows().map((r) => `<button data-m="${esc(r.id)}"><b>${esc(r.name)}</b><span>${esc(when(r))}</span></button>`).join('')}${m.canFire ? `<button class="now">${m.on ? 'Stop the fireworks' : 'Fireworks now'}</button>` : ''}</div></div>`);
    w.querySelectorAll('[data-m]').forEach((b) => b.onclick = () => { this.panel(null); m.visit(b.dataset.m); }); w.querySelector('.now')?.addEventListener('click', () => { this.panel(null); m.now(); }); p.append(w);
  }

  // the yearly races, to see one at any date
  courses() { const all = this.on.races(), pick = this.on.state.race || ''; return all.length ? `<label class="races">Race course <select><option value="">Only around race day</option>${all.map(([id, name, d]) => `<option value="${id}" ${id === pick ? 'selected' : ''}>${esc(name)}, ${MONTH[d.month - 1]} ${d.date}</option>`).join('')}</select></label><button class="line" ${pick ? '' : 'hidden'}>Go to the start</button>` : ''; }
  map(on, city, me, travel) {
    this.mapEl?.remove(); this.mapEl = null; this.root.classList.toggle('busy', !!on); if (!on) return; const m = this.mapEl = el(`<div class="map"><canvas></canvas><div class="bar"><b>${esc(this.man.name)}</b><span><span class="nb">Tap a street to go there.</span><span class="pb">Left stick moves, triggers zoom, <kbd>A</kbd> goes to the cross, <kbd>B</kbd> closes. D-pad picks a race, <kbd>Y</kbd> goes to its start.</span> ${city.found.size} of ${this.man.finds.length} places found.</span>${this.courses()}</div><i class="aim pb"></i><button aria-label="Close map">✕</button></div>`), cv = m.firstElementChild; this.root.append(m); m.lastElementChild.onclick = () => this.on.map(false);
    const v = { x: me.x, y: me.y, s: Math.max(.22, Math.min(area.w, area.h) / 2300) }, draw = () => { v.s = Math.max(.12, Math.min(2.4, v.s)); city.full(cv, v, me); }; const fit = () => { const all = (city.courses || []).flatMap((r) => r.runs), X = all.flatMap((r) => r.filter((_, i) => !(i % 2))), Y = all.flatMap((r) => r.filter((_, i) => i % 2)); if (!X.length) return; const [x0, x1, y0, y1] = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)]; v.x = (x0 + x1) / 2; v.y = (y0 + y1) / 2; v.s = Math.min((area.w - 80) / (x1 - x0), (area.h - 200) / (y1 - y0)); }; const ps = new Map(); let moved = 0, pinch = 0; draw(); const pick = m.querySelector('.races select'), line = m.querySelector('.line'); if (pick) { pick.onchange = () => { this.on.set('race', pick.value); line.hidden = !pick.value; pick.blur(); fit(); draw(); }; line.onclick = () => this.on.lineUp(); } document.fonts?.ready.then(() => this.mapEl === m && draw());
    own(cv); cv.onpointerdown = (e) => { ps.set(e.pointerId, at(e)); moved = ps.size > 1 ? 99 : 0; pinch = 0; cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = (e) => { const p = ps.get(e.pointerId); if (!p) return; const [X, Y] = at(e), dx = X - p[0], dy = Y - p[1]; ps.set(e.pointerId, at(e)); moved += Math.abs(dx) + Math.abs(dy); if (ps.size === 1) { v.x -= dx / v.s; v.y += dy / v.s; } else { const [a, b] = [...ps.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) v.s *= d / pinch; pinch = d; } draw(); };
    cv.onpointerup = (e) => { const [X, Y] = at(e); ps.delete(e.pointerId); if (moved < 8) travel(v.x + (X - area.w / 2) / v.s, v.y - (Y - area.h / 2) / v.s); }; cv.onpointercancel = (e) => ps.delete(e.pointerId);
    cv.onwheel = (e) => { const [X, Y] = at(e); e.preventDefault(); const k = Math.exp(-e.deltaY * .0016), wx = v.x + (X - area.w / 2) / v.s, wy = v.y - (Y - area.h / 2) / v.s; v.s = Math.max(.12, Math.min(2.4, v.s * k)); v.x = wx - (X - area.w / 2) / v.s; v.y = wy + (Y - area.h / 2) / v.s; draw(); }; this.redraw = () => { ps.clear(); moved = 99; draw(); };
    this.pan = (dx, dy, zoom = 1, go = false) => { if (go) return travel(v.x, v.y); v.s *= zoom; v.x += dx / v.s; v.y -= dy / v.s; draw(); };          // for a controller
  }
}
