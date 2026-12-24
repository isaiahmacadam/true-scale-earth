// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The one wind of the city: which way it goes, how strong it is, its gusts, and where land and buildings keep it off. Everything
// that moves in the wind asks here: the plane now, and the water, the trees and the sounds as they come to use it.
// Plain mathematics, nothing drawn here. World axes: x east, y north, z up. Speeds in metres a second.
import { sea, exposed } from './swell.js';

// mean wind 10 m above open water. A guess at a usual day on the harbour, not a measurement.
const MEAN = { clear: 3.5, cloudy: 5.5, rain: 9 }, NIGHT = .6, CELL = 40;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export class Wind {
  // sky knows the heights (see skyline.js); without it the wind is the same everywhere
  constructor(sky = null) { this.sky = sky; this.t = 0; this.mean = MEAN.clear; this.map = null; }
  // the way it blows, in radians from east: the way the waves run
  get toward() { return sea.toward; }
  // Once per step. night 0..1: a harbour calms down after dark, unless it rains
  blow(dt, weather = 'clear', night = 0) { this.t += dt; const want = (MEAN[weather] ?? MEAN.clear) * (weather === 'rain' ? 1 : 1 - (1 - NIGHT) * night); this.mean += (want - this.mean) * Math.min(1, dt * .2); }

  // 0 in the lee of a tower to 1 on open water. High up nothing is in the way.
  shelter(x, y, z = 2) { const s = this.map || this.chart(); if (!s) return 1; const i = clamp((x - s.x) / CELL | 0, 0, s.w - 1), j = clamp((y - s.y) / CELL | 0, 0, s.h - 1), k = j * s.w + i; return s.free[k] / 255 + (1 - s.free[k] / 255) * smooth(s.top[k] * .6, s.top[k] * 1.3 + 25, z); }
  // Worked out once: how open the place is, and whether something tall stands on the side the wind comes from. Behind it the air
  // is calm for about eight times its height.
  chart() {
    const { sky } = this; if (!sky) return null; const e = sky.e, w = Math.ceil((e[2] - e[0]) / CELL), h = Math.ceil((e[3] - e[1]) / CELL), free = new Uint8Array(w * h), top = new Float32Array(w * h), c = Math.cos(this.toward), s = Math.sin(this.toward);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = e[0] + (i + .5) * CELL, y = e[1] + (j + .5) * CELL; let lee = 0, high = 0; for (const d of [0, 40, 90, 160, 260, 400]) { const t = Math.max(0, sky.broad(x - c * d, y - s * d) - sky.sea); high = Math.max(high, t - d / 8); lee = Math.max(lee, clamp((t - d / 8) / 25, 0, 1)); }
      const k = j * w + i; top[k] = high; free[k] = Math.round(255 * (sky.water(x, y) === null ? .55 : exposed(x, y)) * (1 - .8 * lee));
    } return this.map = { x: e[0], y: e[1], w, h, free, top };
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
