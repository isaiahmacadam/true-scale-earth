// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The one wind of the city: which way it goes, how strong it is, its gusts, and where land and buildings keep it off. Everything
// that moves in the wind asks here: the water, the trees, flags, boats, ships and whatever flies.
// Plain mathematics, nothing drawn here. World axes: x east, y north, z up. Speeds in metres a second.
import { sea, exposed, veer } from './swell.js';

// Mean wind 10 m above open water. Fair days are measured: 2.9 to 3.6 m/s over the year at the bridge over First Narrows, 1969 to
// 1974. The strength under clouds, in rain, on a calm and on a windy day are guesses within the Beaufort scale.
const MEAN = { clear: 3.5, cloudy: 5.5, fog: 1.6, rain: 9 }, NIGHT = .6, CALM = .8, WINDY = 12, CELL = 40;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Wind {
  // sky knows the heights (see skyline.js); without it the wind is the same everywhere. As long as nobody gives it a fate, the
  // function that says what comes next (see spells.js), it stays as usual.
  constructor(sky = null) { this.sky = sky; this.t = 0; this.mean = MEAN.clear; this.map = null; this.fate = null; this.now = { left: 0, gain: 1, blow: 0, way: 0 }; this.gain = 1; this.gale = 0; }
  // the way it blows, in radians from east: the way the waves run
  get toward() { return sea.toward; }
  get from() { return Math.cos(this.toward) > 0 ? 'west' : 'east'; }
  // Once per step. night 0..1: a harbour calms down after dark, unless it rains. pick: metres a second, 'calm' or 'windy' when somebody asked for it.
  // x, y: where the viewer is. It changes so slowly that you only notice it afterwards, and it goes round while it is light.
  blow(dt, weather = 'clear', night = 0, { day, hour, pick, x = 0, y = 0 } = {}) {
    this.t += dt; if (this.fate && (this.now.left -= dt) <= 0) this.now = this.fate(weather, day, hour); const n = this.now, k = Math.min(1, dt * .025); this.gain += (n.gain - this.gain) * k; this.gale += (n.blow - this.gale) * k;
    const usual = Math.max(this.gale, (MEAN[weather] ?? MEAN.clear) * (weather === 'rain' ? 1 : 1 - (1 - NIGHT) * night) * this.gain), want = typeof pick === 'number' ? pick : pick === 'calm' ? CALM : pick === 'windy' ? Math.max(WINDY, usual) : usual; this.mean += (want - this.mean) * Math.min(1, dt * .2);
    const off = wrap(sea.base + n.way - sea.toward), most = dt * (.0012 + .004 * (1 - smooth(2, 6, this.mean))); if (this.fate && Math.abs(off) > .01) veer(clamp(off, -most, most), x, y);
  }

  // 0 in the lee of a tower to 1 on open water. High up nothing is in the way.
  shelter(x, y, z = 2) { const s = this.map || this.chart(); if (!s) return 1; const k = clamp((y - s.y) / CELL | 0, 0, s.h - 1) * s.w + clamp((x - s.x) / CELL | 0, 0, s.w - 1), [a, b] = s.sides, east = .5 - .5 * Math.cos(sea.toward - sea.base), free = (a.free[k] + (b.free[k] - a.free[k]) * east) / 255, top = a.top[k] + (b.top[k] - a.top[k]) * east; return free + (1 - free) * smooth(top * .6, top * 1.3 + 25, z); }
  // Worked out once, for the usual direction and the opposite one: how open the place is, and whether something tall stands on the
  // side the wind comes from. Behind it the air is calm for about eight times its height.
  chart() {
    const { sky } = this; if (!sky) return null; const e = sky.e, w = Math.ceil((e[2] - e[0]) / CELL), h = Math.ceil((e[3] - e[1]) / CELL), c = Math.cos(sea.base), s = Math.sin(sea.base), sides = [1, -1].map(() => ({ free: new Uint8Array(w * h), top: new Float32Array(w * h) }));
    const at = (i, j) => [e[0] + (i + .5) * CELL, e[1] + (j + .5) * CELL], high = new Float32Array(w * h), cell = (i, j) => high[clamp(j, 0, h - 1) * w + clamp(i, 0, w - 1)], up = (x, y) => { const i = Math.floor(x), j = Math.floor(y); return Math.max(cell(i, j), cell(i + 1, j), cell(i, j + 1), cell(i + 1, j + 1)); }; for (let k = 0; k < w * h; k++) high[k] = Math.max(0, sky.broad(...at(k % w, k / w | 0)) - sky.sea);
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) {
      const [x, y] = at(i, j), open = sky.water(x, y) === null ? .55 : exposed(x, y);
      sides.forEach((q, side) => { let most = 0; for (const d of [0, 40, 90, 160, 260, 400]) { const u = (side ? -d : d) / CELL; most = Math.max(most, up(i - c * u, j - s * u) - d / 8); } q.top[k] = most; q.free[k] = Math.round(255 * open * (1 - .8 * clamp(most / 25, 0, 1))); });
    } return this.map = { x: e[0], y: e[1], w, h, sides };
  }

  // The gusts at a place: across the wind and up, about -1 to 1. Most of the time there is next to nothing, and every now and then
  // a restless stretch goes by.
  gust(x, y) {
    const t = this.t, a = (x * Math.cos(this.toward) + y * Math.sin(this.toward)) / 260 - t * .021, busy = smooth(.52, .95, .5 + .28 * Math.sin(a * 2.1 + 1.7 * Math.sin(t * .031)) + .22 * Math.sin(t * .113 + y / 700));
    return { busy, side: busy * (.55 * Math.sin(t * .83 + x / 310) + .3 * Math.sin(t * 1.71 + y / 170 + 2) + .15 * Math.sin(t * 3.9 + 1)), up: busy * (.5 * Math.sin(t * 1.27 + y / 230 + 4) + .35 * Math.sin(t * 2.3 + x / 140) + .15 * Math.sin(t * 5.3)) };
  }
  // the wind at a place: { x, y, z, gust 0..1 }. It is stronger higher up.
  at(x, y, z = 2, out = {}) {
    const g = this.gust(x, y), v = this.mean * this.shelter(x, y, z) * (clamp(z, 2, 600) / 10) ** .15, c = Math.cos(this.toward), s = Math.sin(this.toward), along = v * (1 + .5 * g.busy * Math.abs(g.side)), across = v * .35 * g.side;
    out.x = c * along - s * across; out.y = s * along + c * across; out.z = v * .3 * g.up; out.gust = g.busy * clamp(v / 9, 0, 1); out.side = g.side; out.up = g.up; out.v = v; return out;
  }
}
