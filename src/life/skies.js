// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Every date has a clear sky of its own, and the same one each time you come back to it: where its clouds are, how much thin
// cloud there is high up, how clean the air is, and on some mornings a little mist over the water. All of it is fair weather.
import { dice } from './festive.js';

const between = (a, b, t) => a + (b - a) * t;
export function skyOf(year, day) {
  const d = (n) => dice(year * 372 + day, 70 + n), haze = d(1), mist = d(3);
  return {
    drift: d(0) * 18000,                                           // seconds that its clouds are ahead of those of another day
    dust: haze < .3 ? between(.55, .8, haze / .3) : between(.8, 1.75, (haze - .3) / .7),        // 1 is the usual air: less is clear and cool, more is golden
    ice: between(.45, 1, d(2)),                                    // thin high clouds, the ones that catch the first and the last light. Never none
    mist: mist > .62 ? between(.25, 1, (mist - .62) / .38) : 0,     // on about every third morning, see mistAt()
  };
}
const s = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// How much of that mist there is when the sun stands e degrees high: it lies there at sunrise and is gone about three hours later.
export const mistAt = (sky, e, hour) => hour > 12.5 ? 0 : sky.mist * s(e, -9, -2) * (1 - s(e, 9, 26));
// The fog of the moment, the four numbers of uFog in core/shared.js: a thick layer on the water, and a thin one up in the streets. That
// one counts from the ground (metres above the sea) where you are, so that a street up the hill has its fog too. Real fog (chosen: 1)
// comes only when somebody picks it. It lies low at night and in the morning, lifts and thins towards noon and settles again in the
// evening. The mist of a fair morning needs no choosing, and a clear sky (fair: 1).
export function fogOf(sky, chosen, e, hour, ground = 0, fair = 1) {
  const m = mistAt(sky, e, hour) * fair * .0012; if (!chosen) return [m, 7, 0, 40];
  const lift = s(hour, 9, 13) * (1 - s(hour, 16, 20.5)), tall = between(38, 60, lift), here = Math.exp(Math.min(Math.max(ground, 0), 70) / tall) * (1 + .8 * s(ground, 3, 20));
  return [between(m, between(.0075, .0022, lift), chosen), between(7, between(11, 20, lift), chosen), chosen * between(.0024, .0013, lift) * here, tall];
}
