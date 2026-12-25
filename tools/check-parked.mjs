// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Parked cars per kilometre of street in two builds of a city. A curb that moves half a metre can empty every street of a neighbourhood
// without anything looking broken: such a street has lanes, trees and lamps, only nobody parks there.
// node tools/check-parked.mjs OLD [NEW] [city]     two folders that each hold public/data/<city>/, NEW is this one. Takes 2 s
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js';
import { Network } from '../src/life/network.js';

export const FALL = .1, EMPTIED = .5, SQUARE = 600;      // how much fewer cars per kilometre are fine in all, and in one square of so many metres
const LEAST = 40;                                      // cars a square had, so that chance doesn't decide

// cars: [x, y] for each, streets: [x, y, metres] for each piece
export function parkedIn(cars, streets) {
  const squares = new Map(), at = (x, y) => { const k = `${Math.floor(x / SQUARE)},${Math.floor(y / SQUARE)}`; return squares.get(k) || squares.set(k, { cars: 0, km: 0 }).get(k); };
  for (const [x, y] of cars) at(x, y).cars++; let km = 0; for (const [x, y, m] of streets) { at(x, y).km += m / 1000; km += m / 1000; } return { cars: cars.length, km, squares };
}

// what one build lost against the other: in all, and the squares that were emptied, the worst first
export function lost(old, now) {
  const rate = (s) => s && s.km > .1 ? s.cars / s.km : 0, fall = (a, b) => rate(a) ? 1 - rate(b) / rate(a) : 0, emptied = [];
  for (const [k, a] of old.squares) { const b = now.squares.get(k); if (a.cars < LEAST || !b || b.km < a.km / 2) continue; const f = fall(a, b); if (f > EMPTIED) { const [i, j] = k.split(',').map(Number); emptied.push({ x: (i + .5) * SQUARE, y: (j + .5) * SQUARE, was: a.cars, now: b.cars, fall: f }); } }
  return { was: rate(old), now: rate(now), fall: fall(old, now), emptied: emptied.sort((a, b) => b.was * b.fall - a.was * a.fall) };
}

function read(folder, city) {
  const base = resolve(folder, 'public/data', city), raw = (n) => { const b = gunzipSync(readFileSync(`${base}/${n}.bin`)); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
  const { grid: [X, Y], tile: T, tiles } = JSON.parse(readFileSync(`${base}/city.json`)), cars = [], streets = [], q = {};
  for (const [i, j] of tiles) { const d = raw(`tiles/${i}_${j}`); for (let k = 0; k < d.ca.length; k++) cars.push([X + i * T + d.cxy[k * 2] / 50, Y + j * T + d.cxy[k * 2 + 1] / 50]); }
  for (const e of new Network(raw('network')).edges) { if (e.inner || e.deck || e.link || e.rev && e.rev.id < e.id) continue; for (let s = 10; s < e.L + 10; s += 20) { e.line.at(Math.min(s, e.L), 0, q); streets.push([q.x, q.y, Math.min(20, e.L - s + 10)]); } }
  return parkedIn(cars, streets);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [old, now = fileURLToPath(new URL('..', import.meta.url)), city = 'vancouver'] = process.argv.slice(2); if (!old) { console.error('node tools/check-parked.mjs OLD [NEW] [city]'); process.exit(2); }
  const r = lost(read(old, city), read(now, city)), ok = r.fall <= FALL && !r.emptied.length;
  console.log(`${r.fall <= FALL ? 'ok   ' : 'WRONG'} parked cars per kilometre of street: ${r.now.toFixed(1)}, before ${r.was.toFixed(1)}, may fall by ${FALL * 100}%`);
  console.log(`${r.emptied.length ? 'WRONG' : 'ok   '} squares of ${SQUARE} m that lost over ${EMPTIED * 100}% of their parked cars: ${r.emptied.length}`); for (const s of r.emptied.slice(0, 12)) console.log(`        around ${s.x}, ${s.y}: ${s.now}, before ${s.was}`);
  process.exitCode = ok ? 0 : 1;
}
