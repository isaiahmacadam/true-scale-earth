// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The same ground under both wheels on every run. Prescribe the line and speed so that steering,
// traffic and a post beside the path can't hide the next bump. Keep the vertical motion through landing.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { fill, streets } from '../src/city/fill.js';
import { foreOf } from '../src/city/distant.js';
import { ROAD } from '../src/city/joints.js';
import { parse } from '../src/city/format.js';
import { ramps } from '../src/city/ramps.js';
import { Line } from '../src/life/network.js';
import { Rider } from '../src/play/rider.js';
import { Solid } from '../src/world/solid.js';
import { Site } from '../src/world/site.js';
import { afloat, lakesOf, read } from '../src/world/trails.js';
import { lay } from '../src/world/trailside.js';
import { whole } from '../src/core/bits.js';
import { landOf } from './rock.mjs';

const DT = 1 / 120;
const lineOf = points => new Line(points.flat(), 0, points.length, new Float64Array(points.length));

// Measure distance along each offset line itself. Use the centre line for the addresses of bumps.
export function track(points, right) {
  if (points.length < 2 || points.some(([x, y], i) => !Number.isFinite(x + y) || i && x === points[i - 1][0] && y === points[i - 1][1])) throw Error('Invalid bicycle route');
  const centre = lineOf(points), offsets = centre.side();
  const line = right ? lineOf(points.map(([x, y], i) => [x + right * offsets[2 * i], y + right * offsets[2 * i + 1]])) : centre;
  if (line.c.some((v, i) => i && v <= line.c[i - 1])) throw Error('Collapsed offset');
  let i = 0;
  return { line, station(s) {
    while (i < points.length - 2 && s >= line.c[i + 1]) i++;
    const t = (s - line.c[i]) / (line.c[i + 1] - line.c[i]);
    return centre.c[i] + t * (centre.c[i + 1] - centre.c[i]);
  } };
}

export function ride(r, points, right, speed, sample) {
  if (!(speed > 0 && Number.isFinite(speed))) throw Error('Invalid bicycle speed');
  const { line, station } = track(points, right), step = speed / 3.6 * DT;
  const first = line.at(0, 0, {}), a = {}, b = {};
  r.place(first.x, first.y);
  r.v = speed / 3.6;
  let vz = 0;
  for (let n = 0; n * step < line.L; n++) {
    const s = n * step;
    line.at(s, 0, r);
    // A bike straddles the bend. Turning the full angle in one tick jumps the tyres sideways.
    line.at(s - .56, 0, a);
    line.at(s + .56, 0, b);
    r.a = Math.atan2(b.y - a.y, b.x - a.x);
    const last = r.z, floor = r.floor, air = r.air;
    r.clock += DT;
    r.settle(DT, .56, false);
    if (!air && !r.air) r.crest();
    const v = (r.z - last) / DT;
    if (!Number.isFinite(v + r.floor + r.base)) throw Error(`Bad height at ${r.x},${r.y}`);
    sample(r, station(s), n ? r.floor - floor : 0, n > 1 ? (v - vz) / DT : 0);
    vz = v;
  }
}

// The same heights without generating any meshes. In a cell cut by a road,
// Solid.step uses its triangles. Whole road cells and docks use half-metre bits.
export function surfaces(d) {
  const road = new Uint8Array(80000);
  for (let c = 0; c < d.cells.length; c++) if (ROAD.has(d.cells[c])) {
    const first = (c / 50 | 0) * 1600 + c % 50 * 2;
    for (let i = first; i < first + 1600; i += 100) road[i] = road[i + 1] = 255;
  }
  let pier = null;
  if (d.pieri.length) {
    pier = new Uint8Array(80000);
    const p = new Float64Array(d.pierv.length / 2 * 3);
    for (let i = 0; i < d.pierv.length; i += 2) {
      p[i / 2 * 3] = d.pierv[i] / 100;
      p[i / 2 * 3 + 2] = -d.pierv[i + 1] / 100;
    }
    for (let i = 0; i < d.pieri.length; i += 3) fill([pier], p, d.pieri[i] * 3, d.pieri[i + 1] * 3, d.pieri[i + 2] * 3);
  }
  return { road, streets: streets(d, ROAD), pier, fore: d.fore?.length ? foreOf(d.fore) : null, ramps: ramps(d.ramp) };
}

export async function ground(city, base, points) {
  const raw = name => {
    const b = gunzipSync(readFileSync(new URL(name, base)));
    return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  };
  const man = JSON.parse(readFileSync(new URL('city.json', base)));
  const T = landOf(raw('terrain.bin'), man, base), world = new Solid(man);
  world.terrain = T;
  world.near = () => [];
  T.step = (x, y) => world.step(x, y);
  T.shore = (x, y) => world.shore(x, y);
  T.pier = (x, y) => world.pier(x, y);
  for (const name of man.models) {
    const site = new Site(T);
    (await import(`../cities/${city}/models/${name}.js`)).build(site);
    if (site.tiles.length) T.addLand(site.tiles);
    for (const f of site.floors) T.addFloor(f);
  }
  if (existsSync(new URL('trails.bin', base))) {
    const trails = whole(lay(read(raw('trails.bin')), { terrain: T, water: afloat(lakesOf(man)) }));
    for (const f of trails.floors) T.addFloor(f);
  }
  const line = lineOf(points), ids = new Set(), [x0, y0] = man.grid, size = man.tile;
  for (let s = 0; s < line.L + 4; s += 4) {
    const { x, y } = line.at(Math.min(s, line.L), 0, {});
    for (const i of [-7, 7]) for (const j of [-7, 7]) ids.add(`${Math.floor((x + i - x0) / size)}_${Math.floor((y + j - y0) / size)}`);
  }
  for (const id of ids) world.tiles.set(id, surfaces(raw(`tiles/${id}.bin`)));
  // Every floor that can support a wheel or the look ahead, indexed by square.
  const floors = new Map(), empty = [];
  for (const f of T.floors) for (let i = Math.floor(f.x0 / 16); i <= f.x1 / 16; i++) for (let j = Math.floor(f.y0 / 16); j <= f.y1 / 16; j++) {
    const k = i * 65536 + j;
    if (!floors.has(k)) floors.set(k, []);
    floors.get(k).push(f);
  }
  const surface = T.surface.bind(T);
  T.surface = (x, y, z) => {
    T.floors = floors.get(Math.floor(x / 16) * 65536 + Math.floor(y / 16)) || empty;
    return surface(x, y, z);
  };
  return { world, T };
}

// At 45 km/h one tick travels 10.4 cm. A 5 cm step in that distance is
// nearly a 1 in 2 grade. Also keep flights and jolts of half g over a tenth
// of a second. The raw acceleration at 120 Hz includes the landing impulse.
export function bumps(r, points, right, speed, crossings = []) {
  const hits = [], z = new Float64Array(25), step = speed / 3.6 * DT;
  let i = 0, lastX, lastY, flight = 0, at = null, edge = -Infinity, prior = -Infinity;
  ride(r, points, right, speed, (bike, s, jump, acceleration) => {
    z[i % 25] = bike.z;
    const felt = i >= 24 ? (bike.z - 2 * z[(i - 12) % 25] + z[(i - 24) % 25]) * 100 : 0;
    i++;
    flight = bike.air ? flight + 1 : 0;
    if (Math.abs(jump) >= .05 || bike.air || Math.abs(felt) >= 4.905) {
      const falls = Math.abs(jump) >= .05;
      // A real curb remains a step. Distinguish a change in the underlying
      // land from the added height of the curb, including a folded ramp.
      const curb = falls ? r.t.step(bike.x, bike.y) - r.t.step(lastX, lastY) : 0;
      if (!at || s > at.end + 1.12 + 24 * step) {
        at = { start: s, end: s, station: s, height: bike.floor, repeated: false, crossing: false, curb: 0, x: bike.x, y: bike.y, right, speed, jump: 0, ground: 0, slope: 0, air: 0, felt: 0, acceleration: 0 };
        hits.push(at);
      }
      at.end = s;
      if (Math.abs(jump) > Math.abs(at.jump)) Object.assign(at, { station: s, height: bike.floor, x: bike.x, y: bike.y, jump, slope: jump / step });
      // Three curb changes within one wheelbase are the signature of
      // a straight path repeatedly crossing a stair-step road mask.
      if (Math.abs(curb) >= .05) {
        at.curb = Math.max(at.curb, Math.abs(curb));
        if (s - prior <= 1.12) at.repeated = true;
        // A full-height lip across the middle of a mapped cycle crossing
        // needs checking even when the road edge is crossed only once.
        if (!right && Math.abs(curb) >= .12 && crossings.some(([a, b]) => a <= s && s <= b)) at.crossing = true;
        prior = edge;
        edge = s;
      }
      if (falls) at.ground = Math.max(at.ground, Math.abs(jump - curb));
      at.air = Math.max(at.air, flight * DT);
      at.acceleration = Math.max(at.acceleration, Math.abs(acceleration));
      at.felt = Math.max(at.felt, Math.abs(felt));
    }
    lastX = bike.x;
    lastY = bike.y;
  });
  return hits;
}

export async function checkBumps(city = 'vancouver', base = new URL(`../public/data/${city}/`, import.meta.url)) {
  const route = new URL(`../cities/${city}/seawall-ride.json`, import.meta.url);
  if (city !== 'vancouver' && !existsSync(route)) return null;
  const { line, cycleCrossingsMetres } = JSON.parse(readFileSync(route));
  const { line: centre } = track(line, 0);
  const { world, T } = await ground(city, base, line), all = [];
  for (const right of [0, -1, 1]) for (const speed of [20, 30, 45]) all.push(...bumps(new Rider(world, T), line, right, speed, cycleCrossingsMetres));
  return { km: centre.L / 1000, all, bad: all.filter(h => h.ground >= .05 || h.air >= .3 || h.repeated || h.crossing) };
}

export function sayBump(h) {
  const side = h.right === 0 ? 'centre' : h.right > 0 ? '1 m right' : '1 m left';
  return `${h.station.toFixed(1)} m (${h.x.toFixed(1)}, ${h.y.toFixed(1)}, ${h.height.toFixed(2)}), ${side} at ${h.speed} km/h, ${Math.round(h.jump * 1000)} mm step${h.repeated ? ', repeated curb' : h.crossing ? ', curb across cycle crossing' : ''}, ${h.felt.toFixed(1)} m/s² over 100 ms, ${Math.round(h.air * 1000)} ms airborne`;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const result = await checkBumps(process.argv[2]);
  if (result) {
    for (const h of result.all) console.log(sayBump(h));
    console.log(`${result.km.toFixed(2)} km, nine rides, ${result.bad.length} abrupt changes or long flights`);
    if (result.bad.length) process.exitCode = 1;
  }
}
