// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Does the autopilot ride like a careful rider? Lets it go by itself from many places, on foot, by e-bike and by scooter, among the
// real traffic and the real people, and counts what a passenger would mind:
//   vehicle   it touches a car, a van or a bus, moving, waiting or parked, or one of them touches it
//   thing     it runs into a post, a bench or a wall
//   person    it bumps into somebody (who runs into its back or its side looks out themselves)
//   red       it rides or walks across against the light
//   hard      it brakes harder than HARD, or picks up speed faster than that
//   stuck     it stands for longer than PATIENCE, or has to be put back on a street
// usage: node tools/check-careful.mjs [city]        MINUTES=3 a ride, STARTS=24 places, KIND=vehicle lists only that, SAY=1 every ride, NEAR=x,y starts there
//        WHO=17bike TRACE=110 STARTS=40 PARTS=1 repeats one ride of 40 and says every 0.3 s, from 4 s before to 4 s after, what it does and what for
import { existsSync, readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { cpus } from 'node:os'; import { pathToFileURL } from 'node:url'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { world } from './check-roam.mjs'; import { parse } from '../src/city/format.js'; import { Traffic } from '../src/life/traffic.js'; import { People } from '../src/life/people.js'; import { Footwork } from '../src/life/footwork.js'; import { Rider } from '../src/play/rider.js'; import { VEHICLES } from '../src/play/vehicles.js'; import { Streets } from '../src/play/streets.js'; import { Autopilot } from '../src/play/autopilot.js'; import { CAR_SIZE } from '../src/world/cars.js';

const DT = 1 / 30, RADIUS = .3, FRONT = .8, BACK = .7, HARD = 3.4, PATIENCE = 75, REST = 3, { cos, sin, hypot, max, min, abs } = Math;      // m: half the width of a rider, how far a bike reaches; m/s2; s; s until the same thing can be touched again
export const KINDS = ['vehicle', 'thing', 'person', 'red', 'hard', 'stuck'], RIDES = ['bike', 'scooter', 'foot'];

// how far the rider's outline is from a car, 0 or less when they touch
export function gap(r, v) {
  const l = v.l / 2, w = CAR_SIZE[v.kind][2] / 2, c = cos(v.a), s = sin(v.a); let best = 1e9; for (const o of r.walk ? [0] : [-BACK, -.3, .1, .45, FRONT]) { const x = r.x + cos(r.a) * o - v.x, y = r.y + sin(r.a) * o - v.y, p = abs(c * x + s * y) - l, q = abs(-s * x + c * y) - w; best = min(best, p > 0 || q > 0 ? hypot(max(0, p), max(0, q)) : max(p, q)); } return best - RADIUS;
}

async function ride({ city, part, of, minutes, starts, near }) {
  const { man, T, W, need, net } = await world(city), base = new URL(`../public/data/${city}/`, import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, streets = new Streets(raw('streets.bin')), crowd = new URL(`../cities/${city}/people.json`, import.meta.url), place = existsSync(crowd) ? JSON.parse(readFileSync(crowd)) : {}, out = [], q = {};
  const [x0, y0, x1, y1] = man.extent, fair = net.edges.filter((e) => !e.inner && !e.dead && e.L > 60 && e.kmh < 60), step = fair.length / starts;
  for (let n = 0; n < starts; n++) for (const [m, kind] of RIDES.entries()) {
    if ((n * RIDES.length + m) % of !== part || (process.env.WHO && process.env.WHO !== n + kind)) continue; const e = fair[Math.floor((n + .5) * step)]; e.line.at(e.L / 2, net.lane(e, e.lanes - 1), q); let a = q.a; if (near) { q.x = near[0]; q.y = near[1]; } if (q.x < x0 + 200 || q.y < y0 + 200 || q.x > x1 - 200 || q.y > y1 - 200) continue;
    await need(q.x - 260, q.y - 260, q.x + 260, q.y + 260); let at = [q.x, q.y];
    const r = new Rider(W, T); r.walk = kind === 'foot'; if (!r.walk) r.spec = VEHICLES[kind]; r.limit = 30; r.pace = 6; r.place(q.x, q.y, null, e.deck ? T.deck(q.x, q.y) ?? undefined : undefined); r.a = a; r.look = a; r.high = 0;
    const t = new Traffic(net, T); t.set('heavy'); t.seed = 11 + n * 7; for (const w of net.walks) w.done = w.ok = false; const P = new People({ net, city: W, terrain: T, streets, place: { ...place, scenes: [] }, man, seed: 7 + n }); P.sky = 'clear'; P.set('heavy'); P.feet = new Footwork(P);
    const p = new Autopilot(r, man, net, process.env.BLIND ? null : { get cars() { return t.cars; }, traffic: t, get people() { return P.list; }, get clock() { return clock; } }), inp = { go: 0, turn: 0, glance: [0, 0] }; p.seed = 7 + n * 31; let clock = n * 9.7, v0 = 0, still = 0, far = 0, held = 0, loaded = at, why = ''; const was = new Map(), found = [], shape = [], waits = [];
    const say = (what, size, who) => { if ((was.get(what + who) ?? -1e9) > clock - REST) { was.set(what + who, clock); return; } was.set(what + who, clock); found.push({ what, who, size: +size.toFixed(2), t: +(clock - n * 9.7).toFixed(1), x: +r.x.toFixed(1), y: +r.y.toFixed(1), v: +r.v.toFixed(1), n, kind }); };
    for (let i = 0; i < 90; i++) { t.update(DT, r, clock += DT); P.update(DT, r, { hour: 13, day: 180, rain: 0, cars: t.cars }); } p.start();
    for (let i = 0; i < minutes * 60 / DT; i++) {
      clock += DT; const x = r.x, y = r.y, last = p.last; if (hypot(x - loaded[0], y - loaded[1]) > 60) { loaded = [x, y]; await need(x - 260, y - 260, x + 260, y + 260); }
      const lost = p.drive(DT, inp) === 'lost'; if (process.env.TRACE && i % 9 === 0 && n + kind === process.env.WHO && Math.abs(clock - n * 9.7 - process.env.TRACE) < 4) console.log((clock - n * 9.7).toFixed(1), r.x.toFixed(1), r.y.toFixed(1), 'v', r.v.toFixed(2), 'go', inp.go.toFixed(2), 'turn', inp.turn.toFixed(2), 'off', p.off.toFixed(2), 's', p.s?.toFixed(1), p.eyes?.why || '', 'most', p.eyes?.last?.toFixed(2), 'stop', p.eyes?.stop.toFixed(1), 'near', p.eyes?.near.toFixed(1), 'lead', p.eyes?.lead.toFixed(1), JSON.stringify(p.eyes?.who, (k, v) => k === 'path' || k === 'car' ? undefined : typeof v === 'number' ? +v.toFixed(1) : v), p.eyes?.who?.car?.why || '', 'gate', p.gate && (p.gate.s - p.s).toFixed(1));
      if (lost) { say('stuck', still, 'lost'); p.way = null; const e = net.around(net.grid, r.x, r.y, 200).filter((e) => !e.inner && !e.dead && e.L > 30)[0]; if (!e) break; e.line.at(e.L / 2, net.lane(e, e.lanes - 1), q); r.place(q.x, q.y); r.a = q.a; } r.bump = 0; r.update(DT, inp);
      if (r.lost) { say('stuck', 0, 'water'); r.lost = null; p.way = null; if (r.good) { r.place(r.good[0], r.good[1], null, r.good[3]); r.a = r.good[2]; } }
      r.look = r.a; r.push = null; t.update(DT, r, clock); P.update(DT, r, { hour: 13, day: 180, rain: 0, cars: t.cars }); if (r.push) { r.x += r.push.x; r.y += r.push.y; r.v *= r.push.keep; }
      const go = hypot(r.x - x, r.y - y); if (go < 3) far += go; if (go / DT < .15) { still += DT; if (p.eyes?.why) why = `${p.eyes.why} ${p.eyes.who?.car ? `car ${p.eyes.who.car.id} ${p.eyes.who.car.why || ''}` : p.eyes.who?.sort || ''}`; } else { if (still > 15) waits.push(`${still.toFixed(0)} s at ${r.x.toFixed(0)},${r.y.toFixed(0)} after ${(clock - n * 9.7).toFixed(0)} s: ${why}`); still = 0; } held = max(held, still); if (still > PATIENCE) { say('stuck', still, 'waits'); }
      for (const v of t.cars) if (abs(v.x - r.x) < 12 && abs(v.y - r.y) < 12 && abs(v.z - r.z) < 2.5 && gap(r, v) <= 0) say('vehicle', v.v, `${v.kind === 4 ? 'bus' : 'car'} ${v.id} ${v.v < .3 ? 'waiting' : 'moving'}`);
      for (const b of r.boxes || []) { if (!b.car) continue; const c = cos(b.a), s = sin(b.a); for (const o of r.walk ? [0] : [-.3, .62]) { const X = r.x + cos(r.a) * o - b.x, Y = r.y + sin(r.a) * o - b.y; if (abs(b.z - r.z) < 1.5 && hypot(max(0, abs(c * X + s * Y) - b.l), max(0, abs(c * Y - s * X) - b.w)) < .345) { say('vehicle', r.v, `parked ${b.x.toFixed(0)},${b.y.toFixed(0)}`); break; } } }
      if (r.bump > .25) say('thing', r.bump, 'wall or post'); for (const b of P.list) if (b.jolt && b.jolt.t <= DT && (b.x + (b.ox || 0) - r.x) * cos(r.a) + (b.y + (b.oy || 0) - r.y) * sin(r.a) > .1) say('person', r.v, `person ${b.n}`);
      if (r.walk) { const w = p.last?.e; const at = (X, Y) => { const p = w.line.p, m = p.length, dx = p[m - 2] - p[0], dy = p[m - 1] - p[1], L = hypot(dx, dy) || 1, s = ((X - p[0]) * dx + (Y - p[1]) * dy) / L; return s > .3 && s < L - .3 && abs((X - p[0]) * dy - (Y - p[1]) * dx) / L < 3; }; if (w?.kind === 1 && w.ctrl >= 0 && at(r.x, r.y) && !at(x, y) && net.light(w.ctrl, w.phase, clock)[0] === 2) say('red', r.v, `crossing ${w.id}`); }
      else if (last?.e?.sig >= 0 && !last.quay) { const e = last.e; e.line.at(e.stop, net.lane(e, last.k), q); const d = (X, Y) => (X - q.x) * cos(q.a) + (Y - q.y) * sin(q.a), front = FRONT; if (hypot(r.x - q.x, r.y - q.y) < 5 && d(x + cos(r.a) * front, y + sin(r.a) * front) < 0 && d(r.x + cos(r.a) * front, r.y + sin(r.a) * front) >= 0 && net.light(e.sig, e.phase, clock)[0] === 2) say('red', r.v, `street ${e.id}`); }
      if (!r.walk && !r.air) { shape.push(r.v); if (shape.length > 8) shape.shift(); const g = (r.v - shape[0]) / (DT * (shape.length - 1) || 1); if (abs(g) > HARD && abs(r.v - shape[0]) > .7) say('hard', g, 'brakes'); }
    }
    out.push({ n, kind, at: at.map(Math.round), far: Math.round(far), held: +held.toFixed(0), found, waits });
  }
  return out;
}

export async function checkCareful(city = 'vancouver', { minutes = 3, starts = 24, near = null, of = min(4, cpus().length) } = {}) {
  const parts = await Promise.all(Array.from({ length: of }, (_, part) => new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: { careful: true, city, part, of, minutes, starts, near }, resourceLimits: { maxOldGenerationSizeMb: 3000 } }).once('message', ok).once('error', no)))), rides = parts.flat().sort((a, b) => a.n - b.n);
  const count = Object.fromEntries(KINDS.map((k) => [k, rides.reduce((s, r) => s + r.found.filter((f) => f.what === k).length, 0)])); return { rides, count, km: rides.reduce((s, r) => s + r.far, 0) / 1000 };
}

if (!isMainThread && workerData?.careful) ride(workerData).then((r) => parentPort.postMessage(r));
else if (isMainThread && import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const E = process.env, { rides, count, km } = await checkCareful(process.argv[2], { minutes: +E.MINUTES || 3, starts: +E.STARTS || 24, near: E.NEAR?.split(',').map(Number) || null, of: +E.PARTS || undefined });
  for (const k of RIDES) { const l = rides.filter((r) => r.kind === k); console.log(`${k.padEnd(8)} ${l.length} rides, ${(l.reduce((s, r) => s + r.far, 0) / 1000).toFixed(1)} km, longest stop ${max(0, ...l.map((r) => r.held))} s, ${KINDS.map((w) => `${w} ${l.reduce((s, r) => s + r.found.filter((f) => f.what === w).length, 0)}`).join(', ')}`); }
  if (E.SAY) for (const r of rides) console.log(r.n, r.kind, r.at.join(','), `${r.far} m, longest stop ${r.held} s, ${r.found.length}`, r.waits.join(' | ')); for (const r of rides) for (const f of r.found) if (!E.KIND || E.KIND === f.what) console.log(`  ${f.what.padEnd(8)} ${f.kind} ${f.n} after ${f.t} s at ${f.x}, ${f.y}: ${f.who}, at ${f.v} m/s (${f.size})`); console.log(`${km.toFixed(1)} km`, count);
}
