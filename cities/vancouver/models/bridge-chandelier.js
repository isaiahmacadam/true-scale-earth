// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A huge chandelier under the Granville Bridge at Beach Avenue, with the concrete frames of the bridge round it.
// The real one is an artwork (Spinning Chandelier, Rodney Graham, 2019). This is our own design at the same place, with the same size
// (7.6 m high, 4.3 m wide) and timetable: at 12:00, 16:00 and 21:00 it comes down for a minute, turns for two minutes about 20 times
// a minute, and goes up again; its lowest point is then 5.5 m above the street (City of Vancouver public art registry, read 2026-12-23).
// The concrete of the bridge is in parts/granville-approaches.js, after photos of 2020 of the same place. 3D made with: Claude Opus 5.6
import { Front, rnd } from '../../../src/world/front.js';
import { U } from '../../../src/core/shared.js';
import { approaches } from './parts/granville-approaches.js';

const iron = { c: '#191817', r: .45, m: .5 }, sleeve = { c: '#e4d9bd', r: .6, glow: .25 }, flame = { c: '#ffdca0', r: .3, glow: 5 }, cable = { c: '#4a4c4e', r: .5, m: .5 };
const drops = [{ c: '#d3dfe6', r: .05, m: .3, glow: .12 }, { c: '#a9bfcc', r: .05, m: .45, glow: .06 }, { c: '#efe6d3', r: .05, m: .2, glow: .3 }];

// along the bridge: s towards the north-east, t towards the south-east, from the middle of the crossing below
const O = [-711.1, -1159.9], S = [.7135, .7007], T = [.7007, -.7135], on = (s, t) => [O[0] + S[0] * s + T[0] * t, O[1] + S[1] * s + T[1] * t], MID = 2;
export const at = { x: -640, y: -1090, radius: 175 };

export function build(s) { const F = new Front(s); approaches(s, F); F.done(); chandelier(s); }

// Our own chandelier: three wreaths of plain curved arms, long rain drops at every tip, and a slow spiral of drops as its tail
const HIGH = 7.6, WREATHS = [[.95, 5.75, 6, .5], [1.6, 4.35, 9, .72], [2.02, 2.75, 12, .9]];      // reach, height of the candles, arms, length of the drops
function hanging(k) {
  const turn = (r, a, y) => [Math.cos(a) * r, y, Math.sin(a) * r], drop = (r, a, y, l, i) => { const [x, , z] = turn(r, a, 0); k.cyl(.012, .012, .16, 4, iron, x, y - .06, z); k.cyl(l * .17, .01, l * .72, 6, drops[i % 3], x, y - .1 - l * .36, z, 0, a); k.cyl(.012, l * .17, l * .28, 6, drops[i % 3], x, y - .1 - l * .86, z, 0, a); };
  k.cyl(.1, .16, 5.2, 10, iron, 0, 4.6, 0); k.ball(.24, iron, 0, 7.1, 0, 10); k.torus(.2, .045, iron, 0, HIGH - .2, 0); k.ball(.36, iron, 0, 2.15, 0, 12); for (const y of [3.3, 4.9]) k.ball(.27, iron, 0, y, 0, 10);
  WREATHS.forEach(([r, y, n, l], w) => {
    for (let i = 0; i < n; i++) {
      const a = (i + w / 3) / n * Math.PI * 2, b = a + Math.PI / n; k.tube([turn(.12, a, y + .55), turn(r * .4, a, y + .2), turn(r * .75, a, y - .42), turn(r, a, y - .1)], .038, iron, 12, 6);
      const [x, , z] = turn(r, a, 0); k.cyl(.04, .16, .07, 8, drops[1], x, y - .03, z); k.cyl(.045, .045, .3, 8, sleeve, x, y + .15, z); k.cyl(.03, .075, .09, 7, flame, x, y + .34, z); k.cyl(.075, .004, .24, 7, flame, x, y + .5, z);
      drop(r, a, y - .14, l, i + w); drop(r * .74, a, y - .46, l * .7, i + w + 1); drop(r * .93, b, y - .5, l * .8, i + 2);
      for (let j = 1; j < 8; j++) { const e = a + Math.PI * 2 / n * j / 8, p = turn(r * (1 - .07 * Math.sin(j / 8 * Math.PI)), e, y - .12 - .34 * Math.sin(j / 8 * Math.PI)); k.ball(.034, drops[j % 3], ...p, 5); }
    }
    k.torus(r * .5, .022, iron, 0, y + .07, 0, Math.PI / 2);
  });
  for (let i = 0; i < 34; i++) { const t = i / 34, a = i * 2.4; drop(.95 * (1 - t) ** .7 + .05, a, 2.15 - t * 1.35, .5 + .25 * rnd(i, 3), i); } for (let i = 0; i < 3; i++) drop(.09, i * 2.1, .72, .6, i * 2);
}

const TIMES = [12, 16, 21], DOWN = 60, SPIN = 120, TURNS = 20 / 60, ease = (t) => t * t * (3 - 2 * t);
// seconds since a show began: how far down it hangs (0 to 1) and how fast it turns (0 to 1)
export function show(t) { if (t < 0 || t > DOWN * 2 + SPIN) return [0, 0]; if (t < DOWN) return [ease(t / DOWN), 0]; if (t < DOWN + SPIN) return [1, Math.min(1, (t - DOWN) / 10, (DOWN + SPIN - t) / 14)]; return [ease(1 - (t - DOWN - SPIN) / DOWN), 0]; }

function chandelier(s) {
  const [x, y] = on(0, MID), ground = s.terrain.ground(x, y), hook = (s.terrain.deck(x, y) ?? 32.6) - 2.75, high = hook - .5 - HIGH, low = ground + 5.5, at3 = (a, r, z) => [x + Math.cos(a) * r, y + Math.sin(a) * r, z];
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; s.rod(at3(a, 0, hook - .05), at3(a, .85, hook + .12), .07, iron, 6); s.rod(at3(a, .8, hook + .1), at3(a, .8, hook + 1.3), .02, cable, 5); } s.rod([x, y, hook - .3], [x, y, hook + .1], .16, iron, 10);
  for (const [a, t] of [[-12.3, -5], [-12.3, 9], [10.4, -5], [10.4, 9]]) { const p = on(a, t); s.rod([x, y, hook], [...p, hook + .2], .012, cable, 4); s.box(...p, hook - .55, .5, .35, .45, iron, .78); }
  const body = s.part(hanging), wire = s.part((k) => k.cyl(.03, .03, 1, 6, cable, 0, -.5, 0)); body.position.set(x, high, -y); wire.position.set(x, hook, -y); s.lamp(x, y, ground, hook - 5 - ground, { reach: 17, power: .9, glow: false });
  let start = -1e9, time = 0, last = null, angle = 0;
  s.moving.push((dt, w) => {
    const d = Math.hypot(w.x - x, w.y - y); body.visible = wire.visible = d < 700; time += dt;
    for (const h of TIMES) if (last !== null && last !== w.hour && (last < h || last > h + 1) && w.hour >= h && w.hour < h + .07) start = time; last = w.hour;      // the show starts when the clock reaches the hour, and lasts four real minutes
    const [down, spin] = show(time - start); angle += dt * spin * TURNS * Math.PI * 2; body.rotation.y = angle; const z = high + (low - high) * down; body.position.y = z; wire.scale.y = Math.max(.01, hook - z - HIGH);
  });
}
