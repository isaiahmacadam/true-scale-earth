// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A huge chandelier under the Granville Bridge at Beach Avenue, with the concrete frames of the bridge round it.
// The real one is an artwork (Spinning Chandelier, Rodney Graham, 2019). This is our own design at the same place, with the same size
// (7.6 m high, 4.3 m wide) and timetable: at 12:00, 16:00 and 21:00 it comes down for a minute, turns for two minutes about 20 times
// a minute, and goes up again; its lowest point is then 5.5 m above the street (City of Vancouver public art registry, read 2026-12-23).
// Bridge deck: 2016 federal laser scan. From photos of 2020: pairs of square columns with a crossbeam rounded at the inner corners and
// ends that stick out, deep ribs along the bridge. Estimated: where exactly each frame stands, column sizes. 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, rnd } from '../../../src/world/front.js';
import { U } from '../../../src/core/shared.js';

const concrete = { c: '#a39a8c', r: .92, finish: FINISH.formwork }, patch = { c: '#9b9d9c', r: .9, finish: FINISH.formwork }, ribbed = { c: '#8d8375', r: .95, finish: FINISH.formwork }, pipe = { c: '#8f9294', r: .5, m: .5 }, iron = { c: '#191817', r: .45, m: .5 }, sleeve = { c: '#e4d9bd', r: .6, glow: .25 }, flame = { c: '#ffdca0', r: .3, glow: 5 }, cable = { c: '#4a4c4e', r: .5, m: .5 };
const drops = [{ c: '#d3dfe6', r: .05, m: .3, glow: .12 }, { c: '#a9bfcc', r: .05, m: .45, glow: .06 }, { c: '#efe6d3', r: .05, m: .2, glow: .3 }];

// along the bridge: s towards the north-east, t towards the south-east, from the middle of the crossing below
const O = [-711.1, -1159.9], S = [.7135, .7007], T = [.7007, -.7135], on = (s, t) => [O[0] + S[0] * s + T[0] * t, O[1] + S[1] * s + T[1] * t], MID = 2, REACH = 84;
// two side streets run through below: middle lines from OpenStreetMap, a column keeps clear of them
const LANES = [[[-687, -1139], [-694, -1132], [-696, -1122], [-672, -1032]], [[-591, -1122], [-668, -1149], [-675, -1148], [-687, -1139]]];
const lane = ([x, y]) => Math.min(...LANES.flatMap((l) => l.slice(1).map((b, i) => { const a = l[i], dx = b[0] - a[0], dy = b[1] - a[1], k = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k); })));
export const at = { x: O[0], y: O[1], radius: 95 };

export function build(s) { const F = new Front(s); frames(s, F); F.done(); chandelier(s); }

function frames(s, F) {
  const deck = (a, t) => s.terrain.deck(...on(a, t));
  // the parts of a line across the bridge that lie under a deck; two decks at different heights are two parts
  const under = (a) => { const out = []; let from = null, last = 0; for (let t = -60; t <= 60; t += .5) { const z = Math.hypot(a, t) < REACH ? deck(a, t) : null; if (z !== null && from !== null && Math.abs(z - last) > .35) { out.push([from, t - .5]); from = t; } else if (z !== null && from === null) from = t; else if (z === null && from !== null) { out.push([from, t - .5]); from = null; } last = z ?? 0; } return out.filter(([p, q]) => q - p > 7); };
  const LIMIT = 4.7, R = .95, BEAM = 2.1, D = .85, clear = (a, t) => lane(on(a, t)) > LIMIT;
  // where the columns of one frame stand: a pair either side of the street, more under the ramps; each moves a little if it would stand in a lane
  const stand = (a, [t0, t1]) => { const w = t1 - t0, mid = t0 < MID - 10 && t1 > MID + 10, c = mid ? [...(MID - 8.8 - t0 > 12 ? [t0 + 4] : []), MID - 8.8, MID + 8.8, ...(t1 - MID - 8.8 > 12 ? [t1 - 4] : [])] : w < 11 ? [(t0 + t1) / 2] : [t0 + 3, t1 - 3]; return c.map((t) => { for (let m = 0; m < 6; m += .5) for (const e of [m, -m]) if (t + e > t0 + 2.6 && t + e < t1 - 2.6 && clear(a, t + e)) return t + e; for (let m = 0; m < 7; m += .5) { const e = t > (t0 + t1) / 2 ? m : -m; if (clear(a, t + e)) return t + e; } return t; }); };      // if nothing else helps, beside the deck
  for (let k = -3; k <= 3; k++) {
    const usual = 11.5 + 23 * k;
    for (const part of under(usual)) {
      let a = usual, span = part, c = stand(a, span); for (const o of [-2, 2, -4, 4, -6, 6, -8, 8]) { if (c.every((t) => clear(a, t))) break; const m = (part[0] + part[1]) / 2, q = under(usual + o).find(([p, r]) => p < m && r > m); if (q) { a = usual + o; span = q; c = stand(a, q); } }      // or the whole frame moves along the bridge
      const [t0, t1] = span, w = t1 - t0; if (w < 11 && !clear(a, c[0])) { const m = c[0]; for (let e = 5; e < 9 && !c.every((t) => clear(a, t)); e += .5) c = [m - e, m + e]; }      // a lane right below a narrow ramp: a frame wide enough to drive through
      const top = (t) => Math.min(...[-1, 0, 1].map((d) => deck(a + d, Math.min(t1 - .5, Math.max(t0 + .5, t))) ?? 1e9)) - 1.42, x0 = Math.min(t0 + 2, c[0] - 1.6), x1 = Math.max(t1 - 2, c.at(-1) + 1.6), line = Math.min(top(x0), top(MID > t0 && MID < t1 ? MID : (t0 + t1) / 2), top(x1)), low = line - BEAM;
      for (const side of [1, -1]) {
        const f = side > 0 ? frame(on(a - D, x1), on(a - D, x0)) : frame(on(a + D, x0), on(a + D, x1)), U0 = (t) => side > 0 ? x1 - t : t - x0; F.rect(f, 0, low, f.l, line + .5, 0, concrete);
        for (const t of c) { const u = U0(t), g = s.terrain.ground(...on(a, t)); F.rect(f, u - R, g - .5, u + R, low, 0, concrete).rect(f, u - R - .012, low - 3.2, u + R + .012, low - .9, .055, patch); }
        for (let i = 0; i < c.length - 1; i++) for (const [t, d] of [[c[i] + R, 1], [c[i + 1] - R, -1]]) { const r = 1.7, u = U0(t), e = d * (side > 0 ? -1 : 1); for (let j = 0; j < 5; j++) { const p = (x) => [u + e * r * (1 - Math.sin(x)), low - r * (1 - Math.cos(x))], q0 = p(j / 5 * Math.PI / 2), q1 = p((j + 1) / 5 * Math.PI / 2), v = [f(...q0, 0), f(...q1, 0), f(u, low, 0)]; e > 0 ? F.tri(v[1], v[0], v[2], concrete) : F.tri(v[0], v[1], v[2], concrete); if (side > 0) { const m = [f(...q0, 0), f(...q1, 0), f(...q1, -2 * D), f(...q0, -2 * D)]; e > 0 ? F.quad(...m, concrete) : F.quad(m[1], m[0], m[3], m[2], concrete); } } }
      }
      F.quad([...on(a - D, x0), low], [...on(a + D, x0), low], [...on(a + D, x1), low], [...on(a - D, x1), low], concrete); F.rect(frame(on(a + D, x0), on(a - D, x0)), 0, low, 2 * D, line + .5, 0, concrete).rect(frame(on(a - D, x1), on(a + D, x1)), 0, low, 2 * D, line + .5, 0, concrete);
      for (const t of c) {
        const g = s.terrain.ground(...on(a, t)) - .5, box = [on(a - D, t - R), on(a + D, t - R), on(a + D, t + R), on(a - D, t + R)]; for (const [p, q] of [[1, 0], [3, 2]]) F.rect(frame(box[p], box[q]), 0, g, 2 * D, low, 0, concrete); s.solid([...box].reverse(), low); if (k === 0 && t < MID) for (let i = 0; i < 6; i++) { const p = on(a - D - .09, t - .7 + i * .24); s.rod([...p, g], [...p, line], .055, pipe, 6); }
      }
      // ribs along the deck, deeper where they meet a frame
      if (k < 3) { const [t0, t1] = part, w = t1 - t0, m = Math.max(2, Math.round((w - 6) / 3.6)); for (let i = 0; i <= m; i++) { const t = t0 + 3 + (w - 6) * i / m, N = 6, row = []; for (let j = 0; j <= N; j++) { const x = usual + 23 * j / N, d = deck(x, t), b = deck(x, t - .6), e = deck(x, t + .6); if (d === null || b === null || e === null || Math.abs(b - e) > .3) { row.push(null); continue; } row.push([x, d - 1.44, d - 1.5 - 1 - .85 * (2 * j / N - 1) ** 4]); }
          for (let j = 0; j < N; j++) { const p = row[j], q = row[j + 1]; if (!p || !q) continue; const P = (r, o, z) => [...on(r[0], t + o), r[z]]; F.quad(P(q, -.24, 2), P(p, -.24, 2), P(p, -.24, 1), P(q, -.24, 1), ribbed).quad(P(p, .24, 2), P(q, .24, 2), P(q, .24, 1), P(p, .24, 1), ribbed).quad(P(p, -.24, 2), P(q, -.24, 2), P(q, .24, 2), P(p, .24, 2), ribbed); } } }
    }
  }
}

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
  for (const [a, t] of [[-11, -5], [-11, 9], [11, -5], [11, 9]]) { const p = on(a * .93, t); s.rod([x, y, hook], [...p, hook + .2], .012, cable, 4); s.box(...p, hook - .55, .5, .35, .45, iron, .78); }
  const body = s.part(hanging), wire = s.part((k) => k.cyl(.03, .03, 1, 6, cable, 0, -.5, 0)); body.position.set(x, high, -y); wire.position.set(x, hook, -y); s.lamp(x, y, ground, hook - 5 - ground, { reach: 17, power: .9, glow: false });
  let start = -1e9, time = 0, last = null, angle = 0;
  s.moving.push((dt, w) => {
    const d = Math.hypot(w.x - x, w.y - y); body.visible = wire.visible = d < 700; time += dt;
    for (const h of TIMES) if (last !== null && last !== w.hour && (last < h || last > h + 1) && w.hour >= h && w.hour < h + .07) start = time; last = w.hour;      // the show starts when the clock reaches the hour, and lasts four real minutes
    const [down, spin] = show(time - start); angle += dt * spin * TURNS * Math.PI * 2; body.rotation.y = angle; const z = high + (low - high) * down; body.position.y = z; wire.scale.y = Math.max(.01, hook - z - HIGH);
  });
}
