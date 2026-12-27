// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What the screen shows while you are a gull: points, how many in a row, what to do with what is in your bill, the food you could
// take next, and what somebody calls after you. Its style comes with it, so that the start page doesn't have to load it.
import { Vector3 } from 'three';
import { area } from './screen.js';

const STYLE = `
.gull { left: 50%; top: max(18px, var(--st)); transform: translateX(-50%); display: grid; justify-items: center; gap: 5px; pointer-events: none; text-align: center; }
.gull > div { display: flex; align-items: center; gap: 11px; min-height: 44px; padding: 0 18px; border-radius: 99px; background: var(--glass); font-weight: 650; font-size: 16px; font-variant-numeric: tabular-nums; } .gull b { font: 600 30px 'Barlow Condensed', sans-serif; } .gull b.up { animation: gain .5s; } @keyframes gain { 30% { transform: scale(1.35); color: var(--go); } }
.gull i { font-style: normal; color: var(--go); --t: 1; position: relative; padding-bottom: 3px; } .gull i::after { content: ''; position: absolute; left: 0; bottom: 0; height: 2px; width: calc(var(--t) * 100%); background: var(--go); border-radius: 2px; } .gull [hidden] { display: none; }
.gull p { margin: 0; padding: 5px 13px; border-radius: 10px; background: linear-gradient(90deg, rgba(122, 212, 101, .5) calc(var(--e, 0) * 100%), rgba(12, 24, 31, .62) 0); font-size: 14.5px; font-weight: 550; } .gull p:empty { display: none; }
.quip { left: 50%; bottom: 17%; transform: translateX(-50%); max-width: min(440px, calc(var(--w) * .5)); padding: 9px 17px; border-radius: 15px; background: #f4f7f6; color: #14232b; font-size: 17px; font-weight: 600; line-height: 1.3; text-shadow: none; text-align: center; pointer-events: none; } .quip.off { opacity: 0; }
.prey { position: absolute; left: 0; top: 0; pointer-events: none; transition: opacity .2s; text-align: center; font-size: 13.5px; font-weight: 650; text-shadow: 0 1px 6px rgba(0, 0, 0, .8); white-space: nowrap; } .prey::before { content: ''; display: block; width: 34px; height: 34px; margin: 0 auto 3px; border: 2.5px solid #ffc94d; border-radius: 50%; box-shadow: 0 0 0 1px rgba(0, 0, 0, .35), inset 0 0 0 1px rgba(0, 0, 0, .25); } .prey.warned::before { border-color: #ff8a6b; } .prey.off { opacity: 0; }
.is-gull .fps { top: auto !important; bottom: calc(6px + var(--sb)); } .is-gull [data-a=mode], .is-gull [data-b=mode], .is-gull [data-b=bell], .is-gull [data-b=light] { display: none !important; } #ui:has(.paused, .map) :is(.gull, .quip, .prey), .quiet :is(.gull, .quip, .prey) { opacity: 0; }
@media (max-width: 1120px) { body:not(.is-touch) .gull > div { margin-right: 26vw; } }
.is-touch :is(.gull > div) { min-height: 36px; padding: 0 14px; font-size: 14px; } .is-touch .gull { left: max(14px, var(--sl)); top: calc(max(12px, var(--st)) + 80px); transform: none; justify-items: start; } .is-touch .gull b { font-size: 24px; } .is-touch .gull p { font-size: 13px; } .is-touch .quip { bottom: calc(max(12px, var(--sb)) + 42px); padding: 6px 14px; font-size: 14px; } body:not(.is-touch) .is-gull .hint { top: calc(max(18px, var(--st)) + 92px); }
@media (prefers-reduced-motion: reduce) { .gull b.up { animation: none; } }`;
const v = new Vector3(), add = (root, html) => { const e = document.createElement('div'); e.innerHTML = html; return root.appendChild(e.firstElementChild); };

export class GullScreen {
  constructor(root) {
    this.root = root; document.head.append(Object.assign(document.createElement('style'), { textContent: STYLE })); this.box = add(root, '<div class="hud gull" role="status" hidden><div><b>0</b><span>points</span><i hidden></i></div><p></p></div>'); this.quip = add(root, '<div class="hud quip off" aria-live="polite"></div>'); this.prey = add(root, '<div class="prey off" aria-hidden="true"><span></span></div>');
    [this.n, this.word, this.x] = this.box.firstElementChild.children; this.line = this.box.lastElementChild; this.was = {};
  }
  show(on) { this.box.hidden = !on; this.root.classList.toggle('is-gull', on); if (!on) { this.say(''); this.prey.classList.add('off'); } const e = this.root.querySelector('.touch .boost'); if (e && (on || e.textContent === 'Swoop')) e.textContent = on ? 'Swoop' : 'Boost'; }
  set(k, value, put) { if (this.was[k] === value) return; this.was[k] = value; put(value); }
  // l: play/lunch.js. text: what to do now. target: { x, y, z, name, points, warned }, or null
  update(l, text, target, camera) {
    this.set('score', l.score, (n) => { this.n.textContent = n; this.word.textContent = n === 1 ? 'point' : 'points'; this.n.classList.remove('up'); if (n) { this.n.offsetWidth; this.n.classList.add('up'); } }); this.set('combo', l.combo, (n) => { this.x.hidden = !n; this.x.textContent = `next ×${Math.min(5, n + 1)}`; });
    if (l.combo) this.set('chain', Math.round(l.chain * 2), (t) => this.x.style.setProperty('--t', t / 90)); this.set('text', text, (t) => { this.line.textContent = t; }); this.set('eating', Math.round(l.eating * 40), (t) => this.line.style.setProperty('--e', t / 40));
    let on = false; if (target) { v.set(target.x, target.z, -target.y).project(camera); on = v.z < 1 && v.z > 0 && Math.abs(v.x) < .96 && Math.abs(v.y) < .96; if (on) this.prey.style.transform = `translate(${((v.x + 1) / 2 * area.w).toFixed(1)}px, ${((1 - v.y) / 2 * area.h).toFixed(1)}px) translate(-50%, -19px)`; this.set('prey', `${target.name}  +${target.points}`, (t) => { this.prey.firstElementChild.textContent = t; }); this.prey.classList.toggle('warned', !!target.warned); } this.prey.classList.toggle('off', !on);
  }
  say(text, ms = 3800) { clearTimeout(this.t); this.quip.classList.toggle('off', !text); if (!text) return; this.quip.textContent = `“${text}”`; this.t = setTimeout(() => this.quip.classList.add('off'), ms); }
}
