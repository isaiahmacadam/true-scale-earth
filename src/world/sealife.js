// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Draws the animals along the water: what is above the surface, what shows through it, and what they leave on it. Where they are
// and what they do is decided in src/life/sealife.js. What is far away or behind the viewer is left out, so that a kind of animal
// that nobody can see right now costs no drawing at all.
import { SeaLife as Life } from '../life/sealife.js';
import { FOWL, HERON, LEGS, ORCA, SEAL, SIZE, fowl, heron, orca, seal } from './animals.js';
import { Diver, LEVEL } from './diver.js'; import { Aloft } from './past.js';
import { BREATH, FOAM, RING, Trails } from './trail.js';
const FAR = { seal: 150, bird: 150, heron: 190, orca: 2600 }, BELOW = 55, FEET = 13, SHADOW = 30, MARK = 70;        // m from the eye: how far each is drawn, bodies below the surface, paddling feet, shadows, rings and wakes

const WARREN = 350;                              // m from the edge of a rabbits' lawn: from here on they are loaded, long before one could be seen
const SIDE = -.05;                               // how far beside the direction of view something still counts, so that long bodies and shadows don't pop up
// the breath of a whale: a short, hollow puff, then the air it draws in
export const BLOW = { bus: 'nature', level: -20, near: 25, reach: 900, keep: 4, make: (k) => { const d = k.empty(1.9); k.add(d, k.shape(k.filter(k.filter(k.noise(.9), 'band', 620, .5), 'low', 2600), [[0, 0], [.03, 1], [.22, .55], [.9, 0]]), 0, 1); k.add(d, k.shape(k.filter(k.noise(.7), 'band', 1150, .8), [[0, 0], [.3, 1], [.55, .7], [.7, 0]]), .95, .28); return d; } };

export class SeaLife {
  constructor(scene, parts, place) {
    LEVEL.uSeaY.value = parts.sky.sea; this.life = new Life(parts, place); this.sound = parts.sound; this.sound?.learn?.('orca-breath', BLOW); this.reach = 1; this.boats = []; const make = (shape, how, on) => on && new Diver(scene, shape(), how); this.seal = make(seal, SEAL, this.life.seals); this.fowl = make(fowl, FOWL, this.life.birds); this.heron = make(heron, HERON, this.life.herons); this.orca = make(orca, ORCA, this.life.orcas); this.trails = new Trails(scene); this.divers = [this.seal, this.fowl, this.heron, this.orca].filter(Boolean); this.up = new Aloft();
    this.starters = { orcas: () => this.life.call('orcas') }; if (place.land) import('./birds.js').then(({ Birds }) => { this.birds = new Birds(scene, this.life.waters, place.land, parts.city.man); if (this.birds.life.crows) this.starters.crows = () => this.birds.life.call(); }).catch((e) => console.error('birds', e));
    if (place.rabbits) this.warrens = { place: place.rabbits, scene, near: (me) => place.rabbits.at.some(([x, y, r]) => Math.hypot(x - me.x, y - me.y) < r + WARREN) };
  }
  // rabbits live on a few lawns only: whoever never comes near one never loads them
  hop(dt, me, eye, when, q) { const w = this.warrens; if (this.rabbits) { const P = this.people; if (P) this.rabbits.life.crowd ??= () => [...P.list, ...P.dogs.map((d) => ({ x: d.x, y: d.y, z: d.z, v: d.v, dog: true }))]; return this.rabbits.update(dt, me, eye, when, q); } if (!w || w.asked || !w.near(me)) return; w.asked = true; import('./rabbits.js').then(({ Rabbits }) => { this.rabbits = new Rabbits(w.scene, this.life.waters, w.place); }).catch((e) => { w.asked = false; console.error('rabbits', e); }); }
  call(who) { return !!this.starters[who]?.(); }
  // eye: where the camera is, and fx, fy the direction it looks in. dt 0: nothing lives on, it is only drawn again
  update(dt, me, eye, when) {
    const L = this.life, W = L.waters, S = W.sea, far = (o) => { const x = o.x - eye.x, y = o.y - eye.y, d = Math.hypot(x, y, o.z - eye.z); return d < 14 || eye.fx === undefined || x * eye.fx + y * eye.fy > d * SIDE ? d : 1e9; }, q = this.reach; if (L.birds) { if (L.geese) L.geese.max = q < .6 ? 5 : 9; L.birds.max = (q < .6 ? 20 : 34) - (L.geese?.list.length || 0); } if (dt) L.update(dt, me, when, this.boats); this.birds?.update(dt, me, eye, when, q); this.hop(dt, me, eye, when, q); if (dt) this.boats.length = 0; this.marks(eye); for (const d of this.divers) d.begin(); this.up.begin(); const T = this.trails; T.begin();
    for (const s of L.seals?.list || []) { const d = far(s); if (d > FAR.seal * q) continue; const top = s.state === 'rest' || s.state === 'slip' || s.deep < .75; this.seal.put(s.x, s.y, s.z, s.a, s.size, [s.nod, s.yaw, s.tail, Math.round(s.land * 20) + s.coat], s.pitch, d < SHADOW && s.land > 0, top, s.land < 1 && d < BELOW); if (s.v > .3 && s.deep < .5 && !s.land && d < MARK) T.arrow(s.x + Math.cos(s.a) * .3, s.y + Math.sin(s.a) * .3, s.a, s.v, .22, .9); }
    for (const l of [L.birds?.list || [], L.geese?.list || []]) for (const b of l) {
      const d = far(b); if (d > FAR.bird * q) continue; const land = b.on === 'land' && b.state !== 'fly', k = SIZE[b.sp] * b.size, z = land ? b.z + LEGS[b.sp] * k : b.z; if (b.state === 'fly') this.up.put(b.x, b.y, z, FOWL.reach * k); b.flap === null ? this.fowl.put(b.x, b.y, z, b.a, k, [b.sp, b.neck + (land ? 4 : 0), b.yaw, b.v > .04 ? -1 - b.step % 6.2832 : -1], b.pitch, d < SHADOW && land, b.deep < .3, !land && d < (b.deep > .02 || b.pitch < -.3 ? BELOW * .7 : FEET) && Math.abs(b.z - S) < 3 && W.sky.lake(b.x, b.y, W.sky.ponds) === null) : this.fowl.put(b.x, b.y, z, b.a, k, [b.sp, b.neck + (land ? 4 : 0), 0, b.flap % 6.2832], b.pitch, d < SHADOW, true, false);
      if (!land && b.flap === null && b.v > .06 && b.deep < .05 && d < MARK * .7) T.arrow(b.x + Math.cos(b.a) * .1 * k, b.y + Math.sin(b.a) * .1 * k, b.a, b.v, .19 * k, .8, Math.max(0, (W.sky.lake(b.x, b.y, W.sky.ponds) ?? S) - S));
    }
    for (const h of L.herons?.list || []) { const d = far(h); if (d >= FAR.heron * q) continue; if (h.state === 'fly') this.up.put(h.x, h.y, h.z - .5 * h.size, HERON.reach * h.size); this.heron.put(h.x, h.y, h.z - (h.flap === null ? 0 : .5 * h.size), h.a, h.size, [h.neck, h.yaw, h.v > .02 && h.flap === null ? h.step + .01 : 0, h.flap === null ? -1 : h.flap % 6.2832], h.flap === null ? 0 : h.pitch, d < SHADOW, true, h.on === null && h.flap === null && d < FEET); }
    for (const o of L.orcas?.list || []) { const d = far(o), k = o.size; if (d < FAR.orca * (.5 + .5 * q)) this.orca.put(o.x, o.y, o.z, o.a, k, [o.bend, o.arch, o.male, o.calf], o.pitch, false, o.deep < 2.9 * k, d < 420 && o.deep < 8); if (o.deep < .9 * k && d < 500) T.arrow(o.x + Math.cos(o.a) * 1.4 * k, o.y + Math.sin(o.a) * 1.4 * k, o.a, 2.1, 1.1 * k, .9); }
    for (const d of this.divers) d.end(); T.end(dt);
  }
  // what the animals did since the last picture: rings, splashes, a breath in the air
  marks(eye) {
    const T = this.trails, W = this.life.waters, S = W.sea; for (const a of this.life.all) { for (const [kind, x, y, k] of a.events) {
      const z = Math.max(0, (W.sky.lake(x, y, W.sky.ponds) ?? S) - S); if (kind === 'breath') { T.mark(BREATH, x, y, 3.4 * k, 4.2, 1, .9 * k, .5, .1); if (Math.hypot(x - eye.x, y - eye.y) < 900) this.sound?.play?.('orca-breath', { x, y, z: S + 1, gain: .5 + .5 * k }); }
      else if (kind === 'foam') T.mark(FOAM, x, y, 5.5 * k, 7, .8); else if (kind === 'wide') T.mark(RING, x, y, 13 * k, 7, .8); else T.mark(RING, x, y, (kind === 'splash' ? 5 : 2.6) * Math.max(.5, k), kind === 'splash' ? 4 : 3, kind === 'splash' ? 1 : .7, z); if (kind === 'splash') T.mark(FOAM, x, y, 1.9, 2.6, .9);
    } a.events.length = 0; }
  }
}
