// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Carrying on where you were. The whole state is written down every second, so a reload, a crash or a new version of the game puts
// you back in the same vehicle at the same place, in the air as well. Whatever comes back is checked first: nobody starts in the
// water, inside a building or under the ground. If the place is no good, it becomes the last good spot, or the nearest street.
import { VEHICLES } from './vehicles.js';

const KEEP = 2 * 3600e3;                               // ms, after this long a visit starts afresh
const DRY = .2;                                        // m above the sea: a floating dock is dry
const EDGE = 13;                                       // m, the riding stops 12 m from the edge of the map
const real = (...v) => v.every(Number.isFinite);

// Everything needed to carry on, as plain data. Null while someone is being put back, because that is no place to return to.
export function capture(r, garage, more = {}) {
  if (!real(r.x, r.y, r.z, r.a, r.v)) return null; const fly = !r.walk && !!r.spec.move, m = r.moored;
  return { when: Date.now(), kind: garage.now, land: garage.land, x: r.x, y: r.y, z: r.z, a: r.a, v: r.v, up: fly && !!r.fl?.up, gas: r.fl?.gas, ground: fly && !!(r.fl?.ground || (r.fl?.body && !r.fl.up)), good: r.good || null, tail: r.tail ? [r.tail.x, r.tail.y] : null, moored: m ? { x: m.x, y: m.y, a: m.a, ...(m.ground && { z: m.z, ground: true }) } : null, left: others(r), ...more };
}
// what else was left somewhere, apart from the seaplane
const others = (r) => Object.fromEntries(Object.entries(r.stalls).filter(([k, q]) => k !== 'seaplane' && q.left).map(([k, q]) => [k, q.left]));
// the newest of the notes that is still usable
export function latest(notes, now = Date.now()) { return notes.filter((s) => s && real(s.x, s.y, s.z, s.a, s.v, s.when) && now - s.when < KEEP && now - s.when > -60e3).sort((a, b) => b.when - a.when)[0] || null; }

// Is this a place to stand, for someone at height z? `room`: how far the ground has to go on around them
export function stands(r, x, y, z, room = .7) {
  const e = r.sky.e; if (!real(x, y, z) || x < e[0] + EDGE || x > e[2] - EDGE || y < e[1] + EDGE || y > e[3] - EDGE) return false; const at = (u, v) => r.t.surface(x + u, y + v, z + .6), g = at(0, 0), lake = r.sky.lake(x, y); if ([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [.71, .71], [.71, -.71], [-.71, .71], [-.71, -.71]].some(([p, q]) => { const h = at(p * room, q * room); return h < r.sky.sea + DRY || Math.abs(h - g) > 1.2; }) || (lake !== null && g < lake - .1)) return false;
  return !within(r.city, x, y, Math.max(z, g));
}
// inside the outline of a city building and below its roof; the hand-made landmarks have real rooms and don't count
export function within(city, x, y, z) {
  for (const f of city.roofsAt?.(x, y) || []) { if (f.id === 'model' || f.top < z + .5) continue; let c = false; for (const p of f.rings) for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; if (c) return true; }
  return false;
}
// The nearest street or path under the open sky, on the right-hand side of it. It reads the maps that are there from the first
// second, so it also works where the city has not loaded yet.
export function dry(r, streets, x, y) {
  if (!real(x, y)) return null; const { sky, t } = r;
  for (const reach of [80, 400, 1200, 5000]) for (const { s, x: px, y: py, a } of streets.near(x, y, reach)) {
    if (s.deck) continue; const side = s.oneway || s.lanes < 2 ? 0 : 1.6;
    for (const off of side ? [side, 0] : [0]) {
      const u = px + Math.sin(a) * off, v = py - Math.cos(a) * off, z = t.ground(u, v) + .3; if (!stands(r, u, v, z) || sky.roofed(u, v)) continue;
      if ([[2, 0], [-2, 0], [0, 2], [0, -2]].every(([p, q]) => { const h = t.surface(u + p, v + q, z + .6); return h > sky.sea + DRY && Math.abs(h - z) < 1.2; })) return { x: u, y: v, a };
    }
  }
  return null;
}

// Puts everything back. The first call places you, so that the city loads around you; a second call, once it is there, checks the
// place against walls, docks and landmarks. Says 'same' or 'moved', or null if there is nothing to go back to.
export function resume(r, garage, streets, s) {
  r.took = s.tail || null; const spec = VEHICLES[s.kind]; for (const k of [s.land, s.kind]) if (garage.rides[k] && !VEHICLES[k].fits) garage.land = k;
  r.moored = s.moored && real(s.moored.x, s.moored.y, s.moored.a) && (s.moored.ground ? real(s.moored.z) : r.sky.water(s.moored.x, s.moored.y) !== null) ? s.moored : null;
  for (const k in s.left || {}) if (VEHICLES[k]?.leave && real(s.left[k].x, s.left[k].y, s.left[k].z, s.left[k].a)) r.stall(k).left = s.left[k];
  if (spec?.again && garage.rides[s.kind]) { r.walk = false; r.spec = spec; garage.last = s.kind; garage.show(s.kind); const how = spec.again(r, s); if (how) return how; }
  r.fl = null; r.walk = s.kind === 'walk'; garage.last = garage.land; r.spec = VEHICLES[garage.land]; r.lean = r.pitch = 0; r.wx = r.wy = 0; garage.show(r.walk ? null : garage.land);
  if (!spec?.again && stands(r, s.x, s.y, s.z)) { r.place(s.x, s.y, null, s.up ? undefined : s.z); r.a = s.a; r.good = [s.x, s.y, s.a, r.t.surface(s.x, s.y, s.z + .6)]; return 'same'; }
  return refuge(r, streets, s.x, s.y, s.good) && 'moved';
}
// the last good spot, or the nearest street
export function refuge(r, streets, x, y, good) {
  let [u, v, a, z] = good || []; if (!stands(r, u, v, z)) { const n = dry(r, streets, x, y); if (!n) return false; ({ x: u, y: v, a } = n); z = undefined; }
  r.place(u, v, null, z); r.a = a || 0; r.good = [u, v, r.a, r.z]; return true;
}
