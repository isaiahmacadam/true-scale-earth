// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Listens to where you are. A few times a second it looks at the ground below, the nearest water, the trees, the streets and
// what is overhead, and turns that into the sounds of the place. It knows no single city: everything comes from the city's data.
import { foot } from '../city/foot.js';
import { TYPES, hours } from '../city/shopfronts.js';
import { inside } from '../city/land.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), TURN = Math.PI * 2, CELL = 2;
// ground numbers as in city/tile.worker.js -> what it sounds like
const STONE = new Set([13, 20, 21, 22, 23, 24, 26, 27, 28, 29, 30]), BOARDS = new Set([15, 17, 25]), GRASS = new Set([2, 9, 10]), GRAVEL = new Set([3, 8]), SAND = new Set([4, 32]), PIER = 15, BED = 31;
export const groundSound = (m) => STONE.has(m) ? 'stone' : BOARDS.has(m) ? 'boards' : GRASS.has(m) ? 'grass' : GRAVEL.has(m) ? 'gravel' : SAND.has(m) ? 'sand' : 'asphalt';
// Let the crunch through on loose ground and the lower knocks on a deck.
const TYRES = { stone: 1200, boards: 1100, gravel: 2100, grass: 2500, sand: 1600 };     // asphalt and smooth paths are a recording, see wheels.js
const ROOMS = new Set(['cafe', 'food', 'quick', 'bar', 'sweets']);
const SHOP = TYPES.indexOf('vacant');      // what comes after it in the list are lobbies and other doors, without a bell
const CLASS = { motorway: 2.4, trunk: 2.2, primary: 2, secondary: 1.4, tertiary: 1, residential: .3, unclassified: .4, service: .1 };   // how busy a kind of street is, guessed

export class Around {
  constructor(sound, { city, terrain, skyline, streets, man, shift = 0 }) {
    Object.assign(this, { s: sound, city, t: terrain, sky: skyline, streets, man, shift }); this.now = 0; this.turn = 0; this.under = 'asphalt'; this.shelter = 0; this.water = []; this.trees = 0; this.busy = 0; this.closed = 0; this.roof = 0; this.over = false; this.dist = 0; this.boats = []; this.next = { detail: 5, gull: 4, crow: 15, song: 6, creak: 3, ting: 7, drip: 1, horn: 150, door: 9, siren: 160, truck: 70 }; this.doors = []; this.halls = [];
    sound.between = (ear, v) => this.between(ear, v);
  }
  cell(x, y) { const e = this.sky.e, i = Math.floor((x - e[0]) / CELL), j = Math.floor((y - e[1]) / CELL); return i < 0 || j < 0 || i >= this.sky.w || j >= this.sky.h ? -1 : j * this.sky.w + i; }

  // below a roof or a canopy, and not just beside a wall, where the 2 m map can't tell which side you are on
  covered(x, y, z) { let n = 0; for (const [a, b] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) { const c = this.cell(x + a, y + b); if (c >= 0 && this.sky.roofOf(c) > 2 && z < this.t.ground(x, y) + this.sky.roofOf(c) - 1) n++; } return n > 3; }

  // How much building stands between two points, 0 to 1. A bridge deck between them counts too.
  between(ear, v) {
    const dx = v.x - ear.x, dy = v.y - ear.y, d = Math.hypot(dx, dy); if (d < 6) return 0; const n = Math.min(26, Math.ceil(d / 5)), g = d / n; let wall = 0;
    for (let i = 1; i < n; i++) { const f = i / n, x = ear.x + dx * f, y = ear.y + dy * f, c = this.cell(x, y); if (c < 0) continue; const h = this.sky.roofOf(c); if (h > 2 && this.t.ground(x, y) + h > ear.z + (v.z - ear.z) * f + .5 && !this.sky.deck(x, y)) wall += g; }
    let out = 1 - Math.exp(-wall / 14); for (const [a, b] of [[ear, v], [v, ear]]) { const k = this.sky.deck(a.x, a.y); if (k && a.z < k[0] && b.z > k[0] + 1) out = Math.max(out, .6); } return clamp(out);
  }

  // The surface below, to the square metre, or roughly while a tile's exact ground is not loaded. Landmarks lay their own ground, which counts as paving.
  ground(x, y) {
    if (this.city.pier?.(x, y) != null && !this.sky.deck(x, y)) return 15; if (this.t.land?.at(x, y) != null) return this.city.rough?.(x, y) ? 22 : 14;
    const m = foot(this.city.tiles, this.man, x, y); if (m === undefined) return this.city.rough?.(x, y) ? 22 : this.city.step(x, y) ? 1 : 0; return m === 255 ? null : m;
  }

  // Is there sand where this water ends? The last metres before the sea have no drawn ground of their own, so it looks a little further back.
  sandy(x, y, h) { for (let q = h.flat, n = 0; n < 11; n++, q -= 3) { const m = this.ground(x + Math.cos(h.a) * Math.max(0, q), y + Math.sin(h.a) * Math.max(0, q)); if (m !== null && m !== PIER && m !== BED) return SAND.has(m); if (q <= 0) return false; } return false; }

  // one part of the look around at a time, so that no frame has to do all of it
  look(me, w) {
    const { x, y, z } = me; switch (this.turn++ % 7) {
      case 0: { const m = this.ground(x, y); if (m !== null) this.under = this.sky.deck(x, y) && z > this.sky.deck(x, y)[0] && !BOARDS.has(m) ? 'asphalt' : groundSound(m); break; }
      case 1: {                                          // the two nearest stretches of water that lie in different directions
        const hit = []; for (let k = 0; k < 16; k++) { const a = k / 16 * TURN, c = Math.cos(a), s = Math.sin(a); for (const d of [2, 5, 9, 15, 25, 42, 70, 115, 190, 300]) { const X = x + c * d, Y = y + s * d, h = this.sky.inCity(X, Y) ? this.sky.water(X, Y) : null; if (h !== null) { hit.push({ x: X, y: Y, z: h, d: Math.hypot(d, z - h), a, flat: d }); break; } } }
        hit.sort((a, b) => a.d - b.d); const first = hit[0], other = first && hit.find((h) => Math.cos(h.a - first.a) < .2 && h.d < first.d * 2.5); for (const h of [first, other]) if (h) { h.beach = this.sandy(x, y, h); } this.water = [first, other].filter(Boolean); break;
      }
      case 2: { // built() leaves out boat masts and parked aircraft. Keep one real patch of leaves for a gust.
        let n = 0, sx = 0, sy = 0, nearest = 33;
        for (let k = 0; k < 12; k++) for (const d of [4, 10, 19, 32]) {
          const a = (k + d % 2 / 2) / 12 * TURN, u = Math.cos(a), v = Math.sin(a), c = this.cell(x + u * d, y + v * d);
          if (c < 0 || this.sky.built(c) <= Math.max(3, this.sky.roofOf(c))) continue;
          const g = 1 / (1 + d / 9); n += g; sx += u * g; sy += v * g;
          if (d < nearest) { nearest = d; this.leafX = x + u * d; this.leafY = y + v * d; }
        }
        this.trees = clamp(n / 11); this.treeAt = n ? [sx / n, sy / n] : [0, 0]; break;
      }
      case 3: { let n = 0; for (const e of this.streets.near(x, y, 150)) n += (CLASS[e.s.cls] ?? .3) * Math.max(1, e.s.lanes || 1) ** .5 / (1 + e.d / 28); this.busy = clamp(n / 3.2); break; }
      case 4: { let n = 0; for (let k = 0; k < 8; k++) for (const d of [12, 26]) { const c = this.cell(x + Math.cos(k * TURN / 8) * d, y + Math.sin(k * TURN / 8) * d); if (c >= 0 && this.sky.roofOf(c) > 9) n++; } this.closed = n / 16; const deck = this.sky.deck(x, y); this.over = !!deck && z > deck[0]; this.shelter = deck && z < deck[0] ? 1 : !deck && this.covered(x, y, z) ? .75 : 0; break; }
      case 5: { const b = this.man.boats || [], o = this.boats; o.length = 0; for (let i = 0; i < b.length && o.length < 24; i += 6) if (Math.abs(b[i] - x) < 60 && Math.abs(b[i + 1] - y) < 60) o.push(i); break; }
      case 6: {                                          // the open doors nearby: the two nearest rooms with people in them, and any shop for its bell
        const hit = []; for (const t of this.city.tiles.values()) if (t.shops?.length && Math.abs(t.at[0] + this.man.tile / 2 - x) < this.man.tile && Math.abs(t.at[1] + this.man.tile / 2 - y) < this.man.tile) for (const q of t.shops) { if (q.type > SHOP) continue; const d = Math.hypot(q.x - x, q.y - y, q.z - z); if (d < 45) hit.push([d, q]); }
        hit.sort((a, b) => a[0] - b[0]); this.doors = hit.filter(([d]) => d < 25).map((h) => h[1]); this.rooms = [...this.halls.filter((h) => { if (h.atrium) return false; const [X, Y] = this.within(h, x, y); return Math.hypot(X - x, Y - y) < 45 && this.filled(h, w.hour) > .05; }), ...hit.filter(([, q]) => ROOMS.has(TYPES[q.type]) && this.lively(q.type, w.hour) > .05).map((h) => h[1])].slice(0, 2); break;
      }
    }
    this.atrium = this.halls.some((h) => h.atrium && z < h.z && inside(h.atrium, x, y));
    this.roof = this.room || this.atrium ? 1 : this.shelter;
  }

  // A hall you can walk into (`halls` of a landmark, see world/hall.js) is heard from its nearest part, and all round you once you are inside.
  within({ f, W, D, z }, x, y, edge = 5) { const [c, s] = f.t, dx = x - f.x, dy = y - f.y, u = clamp(dx * c + dy * s, edge, W - edge), v = clamp(dy * c - dx * s, edge, D - edge); return [f.x + u * c - v * s, f.y + u * s + v * c, z + 1.5]; }
  // Do you look out over open water, away from busy streets?
  overSea(ear) { return this.busy < .7 && this.water.some((h) => h.d < 90 && Math.cos(h.a - ear.a) > .3); }
  filled({ open: [a, b] }, hour) { return clamp(Math.min(hour - a, b - hour) / .7); }

  // How lively it is behind a door, 0 to 1, by the kind of shop, its usual hours and the time of day: cafés before noon, bars at night.
  lively(type, hour) { const [a, b] = hours(type), h = hour < a ? hour + 24 : hour, in_ = clamp(Math.min(h - a, b - h) / .7); if (h > b) return 0; const n = TYPES[type], at = (m, w) => Math.exp(-(((h - m) / w) ** 2)); return in_ * (n === 'bar' ? .3 + .7 * at(22, 3.5) : n === 'cafe' || n === 'sweets' ? .45 + .55 * at(10, 3) : .3 + .7 * Math.max(at(12.7, 1.3), at(19.3, 2))); }

  // me: { x, y, z, v, walk, fly, drive, air, dist }; w: { hour, day, rain, wet, wind, light: { rise, set }, traffic, playing }
  update(dt, me, w) {
    const s = this.s; if (!s.c) return; this.now += dt; if ((this.wait = (this.wait || 0) - dt) <= 0) { this.wait = .07; this.look(me, w); }
    s.cover += (this.roof - s.cover) * Math.min(1, dt * 4);
    const echo = this.atrium ? .98 : this.room ? .17 : this.roof * .3 + this.closed * .14 * (1 - .7 * this.trees);
    s.echo += (echo - s.echo) * Math.min(1, dt * 3);
    this.steps(me, w);
    if ((this.bedT = (this.bedT || 0) - dt) > 0) return; this.bedT = .1; const v = Math.abs(me.v), high = me.fly ? clamp(1 - (me.z - 20) / 160) : 1, day = clamp(Math.min(w.hour - w.light.rise + .7, w.light.set + .5 - w.hour) * 2), rain = w.rain * high;
    this.ride(me, w, v); this.places(me, w, high, day); if (w.playing) this.events(.1, me, w, high, day, v);

    // rain: on the street, on leaves, on water, or on what is above you
    const dry = 1 - this.roof, soft = clamp(this.trees * .8 + (this.under === 'grass' ? .5 : 0)), sea = clamp(1 - (this.water[0]?.d ?? 400) / 40);
    const a = s.ear.a, canopy = this.treeAt, shore = this.water[0];
    const treesPan = canopy ? (Math.sin(a) * canopy[0] - Math.cos(a) * canopy[1]) * .65 : 0;
    s.bed('rain-air', rain * (.9 - this.roof * .45)); s.bed('rain-street', rain * dry * (1 - soft * .6) * (1 - sea * .4) * .95, { cut: 5800 + rain * 9800, rate: .88 + rain * .12 }); s.bed('rain-leaves', rain * soft * dry, { pan: treesPan }); s.bed('rain-water', rain * sea * dry * .9, { pan: shore ? .45 * Math.sin(a - shore.a) : 0 }); s.bed('rain-roof', rain * (this.atrium ? .16 : this.roof > .9 ? .35 : this.roof), { cut: this.atrium ? 1900 : 6500 });
  }

  // Same stride length as the walking camera. Count fractions so a change of pace keeps the beat.
  steps(me, w) {
    const distance = me.dist - (this.lastDist ?? me.dist), v = Math.abs(me.v);
    this.lastDist = me.dist;
    if (!me.walk || me.auto || me.air || me.fly || v <= .3 || !Number.isFinite(distance) || distance < 0) { this.phase = 0; return; }
    const stride = .62 + .165 * v;
    this.phase = (this.phase || 0) + distance / stride;
    // The sole brushes the ground ahead of the main impact. Allow for that and half a mixer tick.
    if (this.phase < 1 - .085 * v / stride) return;
    this.phase = this.phase < 2 ? this.phase - 1 : 0;
    this.right = !this.right;
    // Ease into faster strides. The extra contacts already add energy as the player speeds up.
    const right = this.right, a = me.a ?? this.s.ear.a, pace = v / (v + 4);
    const offset = (right ? 1 : -1) * (.15 - pace * .1), g = this.atrium ? 'stone' : this.under;
    const wet = w.wet > 0 && (g === 'asphalt' || g === 'stone') && w.wet * (1 - this.roof) > Math.random();
    this.s.play('step-' + (wet ? 'wet' : g), {
      x: me.x + Math.sin(a) * offset, y: me.y - Math.cos(a) * offset, z: me.z,
      gain: (.05 + pace * .47) * (.83 + Math.random() * .25) * (right ? 1 : .94),
      rate: .84 + pace * .42 + Math.random() * .07 + (right ? .018 : 0),
    });
  }

  ride(me, w, v) {
    const s = this.s, roll = !me.walk && !me.fly && !me.air && v > .3 ? 1 : 0, k = clamp(v / 12, 0, 1.3), rate = clamp(v / 5, .35, 3.2);
    // Keep loose surfaces quiet at walking speed and avoid pitching the gravel up into a hiss.
    for (const g in TYRES) {
      const on = roll && this.under === g, loose = g === 'grass' || g === 'gravel';
      const gain = loose ? .02 + k * .3 : .08 + k * .24;
      s.bed(`tyre-${g}`, on ? gain : 0, { slow: .15, cut: TYRES[g] * (.8 + .32 * k), rate: loose ? .68 + k * .5 : rate });
    }
    if (roll && !this.wheels) { this.wheels = { step() {} }; import('./wheels.js').then(({ Wheels }) => { this.wheels = new Wheels(s); }).catch(() => {}); } this.wheels?.step(roll && this.under, v);
    s.bed('tyre-wet', roll && this.under !== 'grass' && this.under !== 'gravel' && this.under !== 'sand' ? clamp(w.wet) * k ** 1.3 * 1.1 * (1 - this.roof * .8) : 0, { slow: .1, rate: .8 + k * .4 });
  }

  // the waves on a beach, and rooms with people in them
  places(me, w, high) {
    const s = this.s;
    this.waves(me, w, high);
    // cafés, restaurants and bars, heard at their door. A room keeps its voice while you pass.
    const live = this.open ||= new Map(), now = w.playing && !this.s.phone ? this.rooms || [] : (w.playing && this.rooms || []).slice(0, 1); for (const [q, v] of live) if (!now.includes(q)) { v.stop(); live.delete(q); }
    for (const q of now) { let v = live.get(q); const [x, y, z] = q.f ? this.within(q, me.x, me.y) : [q.x + q.o[0] * .4, q.y + q.o[1] * .4, q.z + 1.5]; if (!v) live.set(q, v = s.voice(TYPES[q.type] === 'bar' ? 'bar' : 'cafe', { x, y, z, gain: 0, rate: .95 + Math.abs(x * 7.3 + y) % 1 * .1 })); v.set(x, y, z, { gain: q.f ? this.filled(q, w.hour) * high : this.lively(q.type, w.hour) * high * (TYPES[q.type] === 'cafe' ? 1 : .8) }); }
  }

  // Small waves on the sand. They come in groups with calmer spells in between, five to nine seconds apart, each at another place
  // along the shore and with another strength. Whoever draws waves calls sound.wave() instead, and these step aside.
  waves(me, w, high) {
    const h = this.water[0]; if (!w.playing || !h?.beach || h.d > 170 || high < .3 || this.now - (this.drawn ?? -99) < 25) return; if (this.now < (this.waveAt || 0)) return; const group = .5 + .5 * Math.sin(this.now * TURN / 47 + Math.sin(this.now * .043) * 2), size = clamp(.3 + .5 * group * group + (Math.random() - .5) * .3 + w.rain * .15, .2, 1); this.waveAt = this.now + 5 + Math.random() * 4 - size * .8;
    const off = (Math.random() - .5) * 2 * (6 + h.flat * .5), c = Math.cos(h.a), s = Math.sin(h.a), side = Math.random() < .5 ? -1 : 1; this.wave({ x: h.x + c * 5 - s * off, y: h.y + s * 5 + c * off, z: h.z, size, dx: -c, dy: -s, along: side * 2.5 });
  }
  // One wave: x, y is where it tips over, size 0 to 1, up and back the seconds until it has run up and until it has drawn back;
  // dx, dy point up the beach, and it unrolls sideways at `along` metres a second.
  wave({ x, y, z = this.sky.sea, size = .6, up = 1.9 + size, back = up + 1.4, dx = 0, dy = 0, along = 0 }) {
    const s = this.s, r = (1.16 - size * .28) * (.94 + Math.random() * .12), vx = -dy * along, vy = dx * along, g = .3 + size * .7;
    s.play('wave-tips', { x, y, z, vx, vy, gain: g, rate: r }); s.play('wave-runs', { x: x + dx * 3, y: y + dy * 3, z, vx: vx + dx * 1.6, vy: vy + dy * 1.6, gain: g * (.75 + Math.random() * .25), rate: r * (.95 + Math.random() * .1), wait: up * .38 }); s.play('wave-draws', { x: x + dx * 7, y: y + dy * 7, z, vx: vx * .4 - dx, vy: vy * .4 - dy, gain: g * (.7 + Math.random() * .3), rate: .92 + Math.random() * .16, wait: Math.max(up * .9, back - 1.6) });
  }
  // the call of one of the gulls you see, or of one further away
  gulls(me) { const all = this.flock.list.filter((g) => Math.hypot(g.x - me.x, g.y - me.y) < 160), g = all[Math.random() * all.length | 0], a = Math.random() * TURN, r = 90 + Math.random() * 110, up = g && !['stand', 'walk', 'swim'].includes(g.state) ? g.v : 0; this.s.play(!g || Math.random() < .3 ? 'gull-long' : 'gull', g ? { x: g.x, y: g.y, z: g.z, vx: Math.cos(g.a) * up, vy: Math.sin(g.a) * up, gain: .5 + Math.random() * .35 } : { x: me.x + Math.cos(a) * r, y: me.y + Math.sin(a) * r, z: me.z + 14, gain: .6 }); }
  // a gull that flies past and calls on the way
  glide(me) { const a = Math.random() * TURN, h = this.water[0], r = 25 + Math.random() * 45, v = 6 + Math.random() * 4, to = a + 1.9 + Math.random() * .8, x = me.x + Math.cos(a) * r + (h.x - me.x) * .3, y = me.y + Math.sin(a) * r + (h.y - me.y) * .3, z = me.z + 9 + Math.random() * 12, vx = Math.cos(to) * v, vy = Math.sin(to) * v, rate = .94 + Math.random() * .12; let t = 0; for (let i = 1 + Math.random() * 3 | 0; i >= 0; i--) { this.s.play(i ? 'gull' : 'gull-long', { x: x + vx * t, y: y + vy * t, z, vx, vy, rate, gain: .45 + Math.random() * .3, wait: t }); t += 1.4 + Math.random() * 2.2; } }

  // One passing sound at a time. Use the nearby boats and trees already found by look().
  detail(me, w) {
    const b = this.man.boats;
    let hull, gap = 29;
    for (const i of this.boats) {
      const d = Math.hypot(b[i] - me.x, b[i + 1] - me.y);
      if (d < gap) { gap = d; hull = i; }
    }
    if (hull !== undefined && Math.abs(me.z - this.sky.sea) < 8) {
      this.s.play('hull', { x: b[hull], y: b[hull + 1], z: this.sky.sea, gain: .44 + .22 * Math.random() });
    } else if (this.trees > .13 && w.wind > 1.8) {
      this.s.play('canopy', { x: this.leafX, y: this.leafY, z: me.z + 5, gain: .32 + .29 * clamp(w.wind / 8) });
    }
  }

  // single sounds that come now and then. How often is a guess, made to be noticed and not to annoy.
  events(dt, me, w, high, day) {
    const s = this.s, n = this.next, due = (k, a, b) => { if ((n[k] -= dt) > 0) return false; n[k] = a + Math.random() * (b - a); return true; }, near = this.water[0]?.d ?? 1e4, spot = (r0, r1, up) => { const a = Math.random() * TURN, r = r0 + Math.random() * (r1 - r0); return { x: me.x + Math.cos(a) * r, y: me.y + Math.sin(a) * r, z: me.z + up }; }, dusk = clamp(1 - Math.abs(w.hour - w.light.set) / .8), spring = clamp(1 - Math.abs(w.day + this.shift - 130) / 65), dawn = clamp(1 - Math.abs(w.hour - w.light.rise) / 1.6);
    if (high < .4) return;
    if (!me.fly && !this.roof && Math.abs(me.v) < 6 && w.rain < .25 && (this.boats.length || this.trees > .13 && w.wind > 1.8) && due('detail', 16, 38)) this.detail(me, w);
    if (due('gull', 7, 30) && day > .4 && w.rain < .6 && near < 260) if (this.flock) this.gulls(me); else if (Math.random() < .45) this.glide(me); else s.play(Math.random() < .25 ? 'gull-long' : 'gull', { ...spot(18, 90, 14), gain: .5 + Math.random() * .4 });
    if (due('crow', dusk > .2 ? 5 : 24, dusk > .2 ? 14 : 70) && day + dusk > .3) s.play('crow', { ...spot(20, 90, 14), gain: .45 + Math.random() * .4 });
    if (due('song', 5, 18) && day > .3 && this.trees > .12 && w.rain < .5 && !w.fly) { const f = Math.random() < spring * (.5 + dawn * .5); if (f) s.play('song', { ...spot(10, 40, 7), gain: .55 }); else if (Math.random() < .5) s.play('chirp', { ...spot(6, 25, 4), gain: .6 }); }
    if (this.boats.length) { const b = this.man.boats, o = this.boats[Math.random() * this.boats.length | 0], at = { x: b[o], y: b[o + 1], z: this.sky.sea + 1 }; if (due('creak', 2.5, 9)) s.play('creak', { ...at, gain: .8 }); if (due('ting', 2, 11) && b[o + 5] === 1) s.play('ting', { ...at, z: at.z + 7, gain: .35 + Math.random() * .5 }); }
    if (this.doors.length && !me.fly && due('door', 9, 40)) { const q = this.doors[Math.random() * this.doors.length | 0], [a, b] = hours(q.type); if (w.hour > a && w.hour < b && TYPES[q.type] !== 'office') s.play('door-bell', { x: q.x, y: q.y, z: q.z + 2, gain: .5 + Math.random() * .4 }); }
    // far away, and only where streets are busy: a siren that crosses town, and by day a truck that backs up
    if (this.busy > .3 && due('siren', 240, 700)) { const p = spot(420, 800, 2), a = Math.random() * TURN; s.play('siren', { ...p, vx: Math.cos(a) * 15, vy: Math.sin(a) * 15, gain: .8 }); }
    if (this.busy > .2 && day > .5 && w.hour < 18 && due('truck', 100, 330)) s.play('back-up', { ...spot(70, 140, 0), gain: .5 + Math.random() * .3 });
    if (this.roof > .5 && w.wet > .3 && due('drip', .3, 2.4)) s.play('drip', { ...spot(1.5, 7, -.5), gain: .4 + Math.random() * .5 });
  }
}
