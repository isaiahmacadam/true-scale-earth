// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The SkyTrain above ground: the track on its guideway from the tunnel mouth below Beatty Street to the edge of the map, the stations
// Stadium-Chinatown and Main Street-Science World, the turning tracks behind Waterfront Station, and the trains. 3D made with: Claude Opus 5.6, GPT-6.3 Astra (support contact)
// Which stretches lie above ground: cities/vancouver/rail.json, compared with the tunnels and bridges of the map by tools/check-rails.mjs.
// Measured in the federal laser scan (2016): track heights (pipeline/12_rail.py), the outline, height and length of both
// station roofs, canopies and platforms. Track lines and platforms: OpenStreetMap, 2026-12. Cars 17.03 m long, trains of four
// and five, 80 km/h: Wikipedia, "SkyTrain (Vancouver) rolling stock", read 2026-12-23. A train every 2 to 3 minutes in the peak,
// from about 5 am to after 1 am: Wikipedia, "SkyTrain (Vancouver)", read 2026-12-23.
// Guesses: how often trains run outside the peak, 22 s at a platform, the speed in the tunnel, all colours and materials, the
// glass and doors of the station houses, benches and screens. The cars are our own design without any operator's marks.
import { shaft } from '../../../src/city/columns.js';
import data from './skytrain.json' with { type: 'json' };
import { FINISH } from '../../../src/world/site.js';
import { Track, Trains } from '../../../src/life/trains.js';
import { FLOOR, RailCars, layTrack } from '../../../src/world/railcar.js';
import { build as broadway } from './broadway-guideway.js';
import { tower, turning } from './skytrain-mouths.js';
import { build as entrances } from './station-entrances.js';
import { M, bench, box, every, flight, frame, ground, house, mix, platform, ring, skin } from '../../../src/world/station.js';

//            0    1    2  3  4  5    6    7    8    9    10   11   12   13   14   15   16   17   18   19   20   21   22   23
const EVERY = [360, 600, 0, 0, 0, 360, 210, 150, 150, 170, 210, 210, 210, 210, 200, 150, 150, 150, 170, 210, 240, 270, 300, 300];

const { black, blue, concrete, dark, floor, glass, glow, light, roof, steel, under } = M;

export const at = { x: 1180, y: -920, radius: 480 };

const MAIN = frame([1499, -1275], [1456.8, -1266.9, 1539.8, -1288.5]), STADIUM = frame([858.9, -586.9], [824.1, -556.7, 889, -621.4]);

export function build(s) {
  entrances(s);      // the ways down to the stations below the ground, in the same model to save draw calls
  const { idle } = data, lines = Object.values(data.tracks).map((t) => t.parts.map((q) => q.kind === 'ground' ? flat(q) : level(s, q))), up = [...lines.flat().filter((r) => !r.ground), level(s, idle['Stadium, third platform'])], rail = (f, S, t) => { const [x, y] = f(S, t, 0); let best = 1e9, z = 0; for (const r of up.flat()) { const d = Math.hypot(r[0] - x, r[1] - y); if (d < best) { best = d; z = r[2]; } } return z; };
  up.forEach((r) => layTrack(s, r)); turning(s, [...lines.flat().filter((r) => r.ground), flat(idle['Waterfront, second turning track'])]); broadway(s);
  mainStreet(s, rail(MAIN, 0, 5)); stadium(s, rail(STADIUM, 0, 5)); tower(s, up);
  const names = Object.keys(data.tracks), tracks = Object.values(data.tracks).map((t, i) => new Track({ parts: t.parts.map((q, k) => ({ from: q.from, step: q.step, p: lines[i][k].flatMap(([x, y, z]) => [x, y, z]) })), length: t.length, stops: t.stops, out: t.out }));
  const cars = new RailCars(s, new Trains(tracks, { every: EVERY, kinds: [4, 5, 4, 4, 5], then: names.map((n) => names.indexOf(data.tracks[n].then)) })); s.moving.push((dt, w) => cars.update(dt, w));
}

// a track on the land, with the heights of the scan
function flat({ p }) { const o = []; for (let i = 0; i < p.length; i += 3) o.push([p[i], p[i + 1], p[i + 2] + .06, false]); o.ground = true; return o; }

// The rail head along a track. The guideway of the game follows the same scan a little more smoothly, so the track takes its
// height wherever there is one, and the scan's where another deck lies above it or the guideway is missing.
function level(s, { p }) {
  const n = p.length / 3, own = [], off = []; for (let i = 0; i < n; i++) { const d = s.terrain.deck(p[i * 3], p[i * 3 + 1]), k = d === null ? 9 : d - p[i * 3 + 2]; own.push(Math.abs(k) > 1.6); off.push(own[i] ? null : k); }
  for (let i = 0; i < n; i++) if (own[i]) { let a = i, b = i; while (a >= 0 && own[a]) a--; while (b < n && own[b]) b++; const A = a >= 0 ? off[a] : off[b] ?? 0, B = b < n ? off[b] : A; off[i] = mix(A, B, (i - a) / Math.max(1, b - a)); }
  return own.map((o, i) => { let z = 0, w = 0; for (let k = Math.max(0, i - 3); k <= Math.min(n - 1, i + 3); k++) { const g = 4 - Math.abs(k - i); z += (p[k * 3 + 2] + off[k]) * g; w += g; } return [p[i * 3], p[i * 3 + 1], z / w + .36, o]; });
}

// --- Main Street-Science World: one platform between the tracks in a tube of rounded steel hoops, 135 m long -------------
function mainStreet(s, rail) {
  const f = MAIN, z = rail + FLOOR, up = z - 12.62, A = -46, B = 86, cuts = every(A, B, 4.4);            // the scan has the platform at 12.62 m
  platform(s, f, A + 1, B - 2, -3.5, 3.5, z);
  // the hoops, from the scan: straight sides, round shoulders, a flat top
  const hoop = [[7.55, 11.9], [7.75, 13.0], [7.72, 14.4], [7.4, 15.4], [6.7, 16.05], [5.2, 16.3]].map(([t, h]) => [t, h + up]), top = [[5.2, 16.3], [0, 16.5], [-5.2, 16.3]].map(([t, h]) => [t, h + up]);
  for (const S of cuts) for (const e of [1, -1]) { for (let i = 0; i < hoop.length - 1; i++) s.rod(f(S, hoop[i][0] * e, hoop[i][1]), f(S, hoop[i + 1][0] * e, hoop[i + 1][1]), .09, steel, 5); s.rod(f(S, 5.2 * e, 16.2 + up), f(S, 0, 16.38 + up), .08, steel, 5); }
  skin(s, f, [A, B], top, roof); skin(s, f, [A, B], [...top].reverse().map(([t, h]) => [t, h - .16]), under); for (const S of [A, B]) s.raw([f(S, 5.2, 16.14 + up), f(S, 5.2, 16.3 + up), f(S, 0, 16.5 + up), f(S, 0, 16.34 + up), f(S, -5.2, 16.14 + up), f(S, -5.2, 16.3 + up)].reduce((o, q, i, l) => i > 1 ? [...o, l[i - 2], l[i - 1], q] : o, []).flatMap(([x, y, h]) => [x, h, -y]), steel);
  for (const e of [1, -1]) { const side = hoop.map(([t, h]) => [t * e, h]); skin(s, f, [A, B], side.slice(2), glass, s.glass); skin(s, f, [A, B], side.slice(0, 2), roof); box(s, f, A, B, e * 6.35 - .2, e * 6.35 + .2, 16.35 + up, 16.75 + up, steel); for (const k of [1, 2, 4]) s.rod(f(A, ...side[k]), f(B, ...side[k]), .05, steel, 5); { const [a, b] = [f(A, e * 7.6, 0), f(B, e * 7.6, 0)]; s.rails.push(a[0], a[1], b[0], b[1], 13 + up, z - 1.6); } }      // the sides hang above Main Street, which passes below
  for (const S of every(A + 3, B - 4, 8.8)) { s.rod(f(S, 0, z), f(S, 0, 16.3 + up), .13, steel, 10); for (const e of [-2, 2]) box(s, f, S - 3, S + 3, e - .09, e + .09, 15.55 + up, 15.63 + up, glow); }
  for (const S of [-34, -16, 14, 34, 52]) { bench(s, f, S + 1.6, 0, z); } for (const S of [-26, 26, 62]) { box(s, f, S - .9, S + .9, -.08, .08, z + 2.5, z + 2.95, dark); box(s, f, S - .8, S + .8, -.1, .1, z + 2.62, z + 2.85, { c: '#f0b448', r: .3, glow: .4 }); for (const e of [-.7, .7]) s.rod(f(S + e, 0, z + 2.9), f(S + e, 0, 16.4 + up), .025, steel, 4); }
  // the houses at the street, on both sides of Main Street, with stairs up to the platform
  for (const [S0, S1, out, foot, head] of [[-44, -7, -10.8, -36, -18], [50, 84, -8.8, 78, 60]]) {
    const g = Math.min(ground(s, f, S0 + 2, 0), ground(s, f, S1 - 2, 0)), h = 9.1; house(s, f, S0, S1, -6.4, 5.6, g - .3, h); box(s, f, S0 - .8, S1 + .8, -7.6, 6.2, h, h + .35, light); box(s, f, S0 + 1, S1 - 1, out, -7.6, h - .15, h + .15, steel); box(s, f, S0 + 1, S1 - 1, out, out + .12, h - .3, h + .3, blue);
    for (const S of every(S0 + 3, S1 - 3, 8)) s.rod(f(S, out + .4, ground(s, f, S, out + .4) - .2), f(S, out + .4, h - .15), .11, steel, 8);
    flight(s, f, foot, g, head, z - .1, 1.3); flight(s, f, foot, g, head, z - .1, -1.3); const [x, y] = f((S0 + S1) / 2, -8.2, 0); s.lamp?.(x, y, ground(s, f, (S0 + S1) / 2, -8.2), 4, { reach: 16 });
  }
  { const S = 88, g = ground(s, f, S, 0); box(s, f, S - 1.4, S + 1.4, -1.5, 1.5, g - .3, z + 2.9, concrete); }        // lift at the east end
}

// --- Stadium-Chinatown: three tracks below one flat roof, the hall and the plaza above them towards Beatty Street ---------
function stadium(s, rail) {
  const f = STADIUM, z = rail + FLOOR, up = z - 11.35, R = 15.3 + up, A = -31, B = 47;                    // the scan has the tracks at 10.55 m
  platform(s, f, -42, 45, -3.2, 3.2, z); platform(s, f, -40, 45, -14.2, -11.4, z);
  // the roof has long slots above the tracks
  for (const [t0, t1] of [[-14.6, -10.1], [-4.5, 4.1]]) { box(s, f, A, B, t0, t1, R - .3, R, roof); box(s, f, A + .1, B - .1, t0 + .1, t1 - .1, R - .36, R - .3, under); } for (const t of [-14.75, 6.7]) box(s, f, A, B, t - .2, t + .2, R - .9, R + .25, concrete);
  for (const S of every(-25, 45, 10)) {
    box(s, f, S - .25, S + .25, -14.6, 6.7, R, R + .9, concrete);
    for (const t of [-14.4, -2.4, 2.4, 6.6]) {
      const inner = Math.abs(t) < 3, lo = inner ? z : ground(s, f, S, t) - .3, p = ring(f, S - .25, S + .25, t - .25, t + .25);
      box(s, f, S - .25, S + .25, t - .25, t + .25, lo, R - .3, concrete);
      if (inner) shaft(s, p.map((q) => [...q, lo]), p.map((q) => [...q, R - .3]));
      else s.solid(p, R);
    }
  }
  for (const S of every(-26, 40, 6)) for (const t of [0, -12.4]) box(s, f, S - 1.8, S + 1.8, t - .1, t + .1, R - .5, R - .4, glow); box(s, f, A, 45, -14.5, -14.3, z, z + 2.6, { c: '#7c8d92', r: .5, finish: FINISH.panels });
  for (const S of [-20, 0, 20, 38]) bench(s, f, S, 0, z); for (const S of [-10, 30]) box(s, f, S - .9, S + .9, -.08, .08, z + 2.5, z + 2.95, { c: '#f0b448', r: .3, glow: .4 });
  // towards Expo Boulevard the roof comes down over the stairs in one long slope
  const low = 8.2, slope = [[B, R], [49.5, R - .5], [61.5, low], [78, low]]; for (let i = 0; i < 3; i++) { const [a, h] = slope[i], [b, k] = slope[i + 1]; s.slab([f(a, -3.3, h), f(b, -3.3, k), f(b, 3, k), f(a, 3, h)], .25, { top: roof, edge: steel, under }); if (i < 2) for (const t of [-3.3, 3]) s.panel(f(a, t, Math.min(h - .25, 10.8)), f(b, t, Math.min(k - .25, 8)), f(b, t, k - .25), f(a, t, h - .25), glass, s.glass); }
  const g = Math.min(ground(s, f, 64, 0), ground(s, f, 76, 0)); house(s, f, 62, 77, -3, 2.7, g - .3, low - .25); flight(s, f, 63, g, 46, z - .1, -1.1); flight(s, f, 63, g, 46, z - .1, 1.1);
  // the deck above the tracks, level with Beatty Street, and the glass hall on it
  const P = 19.6; s.slab([f(-88, -14.6, P), f(-35, -14.6, P), f(-35, 3, P), f(-88, 3, P)], .8, { top: floor, edge: concrete, under }); s.floor(ring(f, -88, -35, -14.6, 3), P); s.slab([f(-88, 3, P), f(-64, 3, P), f(-64, 9.2, P), f(-88, 9.2, P)], .8, { top: floor, edge: concrete, under }); s.floor(ring(f, -88, -64, 3, 9.2), P); s.railing([f(-88, -14.5, P), f(-35.1, -14.5, P), f(-35.1, 2.9, P), f(-64, 2.9, P)], 1.1, steel);
  const bend = Array.from({ length: 7 }, (_, i) => { const q = i / 6 * Math.PI / 2; return [-35 + 4 * Math.sin(q), P - .4 - (P - .4 - R) * (1 - Math.cos(q))]; }); for (let i = 0; i < 6; i++) s.panel(f(bend[i][0], -14.6, bend[i][1]), f(bend[i][0], 3, bend[i][1]), f(bend[i + 1][0], 3, bend[i + 1][1]), f(bend[i + 1][0], -14.6, bend[i + 1][1]), roof);
  const arch = Array.from({ length: 11 }, (_, i) => [-53.5 - 3.4 * Math.cos(i / 10 * Math.PI), P + 2.7 * Math.sin(i / 10 * Math.PI)]); for (let i = 0; i < 10; i++) s.panel(f(arch[i][0], -8, arch[i][1]), f(arch[i][0], 3, arch[i][1]), f(arch[i + 1][0], 3, arch[i + 1][1]), f(arch[i + 1][0], -8, arch[i + 1][1]), glass, s.glass), s.rod(f(arch[i][0], -8, arch[i][1]), f(arch[i][0], 3, arch[i][1]), .05, steel, 4);
  house(s, f, -87, -65, -7.5, 8.4, P - 1.2, 24); box(s, f, -88, -64, -8.4, 9.2, 24, 24.5, roof); box(s, f, -78, -72, 0, 6, 24.5, 26, light); { const [x, y] = f(-76, 0, 0); s.lamp?.(x, y, P, 4, { reach: 18 }); }
  // the hill beside the tunnel mouth is cut away for the track towards downtown, between two walls
  { const land = (S, t) => { const [x, y] = f(S, t, 0); return s.terrain.level(x, y); }, bed = (S, t) => { const [x, y] = f(S, t, 0); return [x, y, Math.min(rail - 1.9, land(S, t))]; }; s.run([-66.2, -61, -57.5, -54].map((S) => [bed(S, 2.4), bed(S, 7.7)]), { c: '#8a8780', r: 1 }, { step: 4 });
    for (const S of every(-64.8, -54.8, 2.5).slice(0, -1)) for (const [a, b] of [[2.1, 2.4], [7.7, 8.1]]) { const top = Math.max(land(S, b), land(S, a), land(S + 2.5, a), rail - 1.9) + .45; box(s, f, S, S + 2.5, a, b, Math.min(land(S + 2.5, b), rail - 1.9) - .4, Math.min(top, z + 2.2), concrete); } }
  // the tunnel mouth: a wall with two openings, dark behind. The track of the third platform joins the one from downtown just there
  for (const [t0, t1] of [[-14.6, -8.7], [-2.7, 2.6], [7.2, 9.5]]) box(s, f, -66, -64.8, t0, t1, z - 2.4, P - .8, concrete); box(s, f, -66, -64.8, -14.6, 9.5, rail + 4.3, P - .8, concrete); box(s, f, -66.9, -66.3, -14.6, 9.5, z - 2.4, P - .8, concrete); box(s, f, -66.3, -66, -14.6, 9.5, z - 2.4, P - .8, black); (s.mouths ||= []).push(...[-6.6, -4.8, 4.9].map((t) => f(-65.4, t, rail)));
}
