// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Special moments: the city's fireworks begin by themselves on their evening, and anybody can pick that evening in the panel for time
// and weather, or start a short show on any night. They happen in the world and leave the player alone: nobody is moved, taken out of
// a vehicle or made to look somewhere, so this file only gets to know where the player is. tests/moments.test.js holds that.
// The dates are in cities/<city>/special.json, the rules in life/special.js.
// Other files can add things that start when somebody picks a moment: moments.starters.orcas = () => true, or false where it can't
// happen near the player, and in special.json, under "moments": { "id": "orcas", "name": "...", "note": "...", "place": "...", "hour": 11, "start": "orcas" }
import { dateOf, daylight } from '../life/calendar.js';
import { dayOf, due, lightColoursFor, nearest } from '../life/special.js';
import { upNow } from '../life/festive.js';
import { Fireworks } from '../world/fireworks.js';
import { setColours, today } from '../world/show.js';

const WAYS = ['east', 'northeast', 'north', 'northwest', 'west', 'southwest', 'south', 'southeast'];
const LONG = 240, SHORT = 90;                            // seconds: a show on its date, and one started by the player
const files = import.meta.glob('../../cities/*/{special,lights,festive/*}.json');

export class Moments {
  // game: { state, set, year, place, at, hint, sea, world }; at() says where the player is, world is what festive lights hang on
  constructor(scene, id, game) {
    this.scene = scene; this.g = game; this.festive = []; this.lightsUp = []; this.dressed = new Map(); this.show = new Fireworks(scene, game.sea); this.sites = {}; this.list = []; this.others = []; this.starters = {}; this.lights = null; this.lit = null; this.begun = ''; this.wait = 0;
    const get = (name, then) => files[`../../cities/${id}/${name}.json`]?.().then((m) => then(m.default)).catch((e) => console.error('special dates', e));
    get('special', (d) => { this.sites = d.sites || {}; this.list = d.fireworks || []; this.others = d.moments || []; today.flames = d.flames?.lit || []; }); get('lights', (d) => { this.lights = d; }); for (const f in files) if (f.startsWith(`../../cities/${id}/festive/`)) files[f]().then((m) => this.festive.push(m.default)).catch((e) => console.error('festive season', e));
  }
  get on() { return this.show.on; }
  get any() { return this.list.length + this.others.length > 0; }
  get canFire() { return Object.keys(this.sites).length > 0; }
  // for the panel: what there is, on which day of this year, at what hour, and the last year of those that are no longer
  // held. One whose starter is not there, or not yet, is left out, so that nobody goes somewhere and nothing happens.
  rows() { return [...this.list, ...this.others.filter((m) => !m.start || this.starters[m.start])].map((m) => ({ id: m.id, name: m.name, day: m.month ? dayOf(this.g.year, m) : null, hour: m.hour, last: m.last, note: m.note })); }

  // the evening itself, seen from wherever the player is: date, hour and a clear sky, and it begins
  visit(id) {
    const m = [...this.list, ...this.others].find((m) => m.id === id), { set, year, hint } = this.g; if (!m) return;
    if (!m.site && this.starters[m.start] && !this.starters[m.start](m)) return hint(`Not from here. Try it near ${m.place}.`, 5000);
    if (m.month) set('day', dayOf(year, m)); if (m.hour !== undefined) set('hour', m.hour); set('weather', 'clear'); if (!m.site) return hint(m.note ? `${m.name}. ${m.note}` : m.name, 6000);
    this.begin(m, LONG, 3); hint(`${m.name}${m.last ? `, as it was until ${m.last}` : ''}: over ${this.sites[m.site].name}, ${this.where(m.site)}`, 6000);
  }
  // in words, how far away a site is and in which direction
  where(site) { const [x, y] = this.g.at(), [u, v] = this.sites[site].at, d = Math.hypot(u - x, v - y), way = WAYS[(Math.round(Math.atan2(v - y, u - x) / (Math.PI / 4)) + 8) % 8]; return `${d < 950 ? `${Math.max(1, Math.round(d / 100)) * 100} m` : `${(d / 1000).toFixed(1).replace('.0', '')} km`} ${way} of you`; }
  // a short show from the nearest place, wherever you are; by day the clock moves on to the dark. Again: no more shells.
  now() {
    const { state, set, year, place, at, hint } = this.g; if (this.on) { this.show.stop(); return hint('The last ones are in the air', 2500); } const id = nearest(this.sites, ...at()); if (!id) return;
    const { rise, set: down } = daylight(year, state.day, place); if (rise !== null && down !== null && state.hour > rise - 1 && state.hour < down + 1) set('hour', Math.min(23.8, down + 1.4));
    this.begin({ site: id, seed: 1 + Math.floor(Math.random() * 1e6), colours: this.list.find((m) => m.site === id)?.colours }, SHORT, 2); hint(`Fireworks over ${this.sites[id].name}, ${this.where(id)}`, 4000);
  }
  begin(m, seconds, wait) { this.begun = m.id || ''; this.show.start(this.sites[m.site], { seconds, wait, seed: m.seed, colours: m.colours, calm: this.g.state.motion === 'off' }); }

  // the lights of a festive season go up and come down with the date that is shown, which on the title screen is that of the view
  dress(day) {
    if (!this.g.world) return; const { month, date } = dateOf(this.g.year, day), now = upNow(this.festive, month, date, this.g.year), D = this.dressed;
    for (const k of D.keys()) if (!now.some((s) => s.key === k)) { const l = D.get(k); D.delete(k); if (l) { l.remove(); this.lightsUp = this.lightsUp.filter((o) => o !== l); } }
    return Promise.all(now.filter((s) => !D.has(s.key)).map((s) => { D.set(s.key, null); return import('../world/festive.js').then(({ Festive }) => { if (D.get(s.key) !== null) return; const l = new Festive(this.scene, this.g.world, s); D.set(s.key, l); this.lightsUp.push(l); }).catch((e) => console.error('festive lights', e)); }));
  }

  update(dt, { playing, sound, px, day = this.g.state.day, eye }) {
    if (eye) for (const l of this.lightsUp) l.update(eye.x, -eye.z, eye.y); if (this.wait - dt <= 0) this.dress(day);
    this.show.update(dt, { sound, px }); if ((this.wait -= dt) > 0) return; this.wait = .25; const { state, year, hint } = this.g, { month, date } = dateOf(year, state.day); Object.assign(today, { month, date, hour: state.hour }); if (this.lights && this.lit !== state.day) { this.lit = state.day; setColours(lightColoursFor(this.lights, month, date), 'BC Place'); }      // the dates are that building's own announcements
    const m = due(this.list, year, state.day, state.hour); if (!m) { if (!this.on) this.begun = ''; } else if (playing && !this.on && this.begun !== m.id) { this.begin(m, LONG, 2); hint(`${m.name} over ${this.sites[m.site].name}, ${this.where(m.site)}`, 5000); }
    // on the day the barge is already out there in the evening
    if (!this.on) { const today = this.list.find((m) => !m.last && dayOf(year, m) === state.day && state.hour > 17); if (today) this.show.moor(this.sites[today.site]); else this.show.leave(); }
  }
}
