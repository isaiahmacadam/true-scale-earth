// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Loaded from More or for a saved choice. Keep the ordinary graphics levels and the list Auto can choose from intact.
import { PEOPLE, TRAFFIC } from './settings.js';

export function ordinary(s) {
  if (s.quality === 'xultra') s.quality = 'ultra';
  for (const k of ['traffic', 'people']) if (s[k] === 'chaotic') s[k] = 'heavy';
  delete s.distance;
  delete s.experimental;
}

// The browser may give a rough figure for system memory. It does not tell us how much graphics memory is free.
export function experiments(phone, memory = globalThis.navigator?.deviceMemory) {
  const max = phone ? 1 : memory <= 4 ? 2 : 3;
  const allowed = (s, k, v) => {
    if (k === 'quality' && v === 'xultra' || (k === 'traffic' || k === 'people') && v === 'chaotic') return !!s.experimental && !phone;
    if (k === 'distance') return !!s.experimental && Number.isInteger(v) && v >= 0 && v <= max;
    return true;
  };
  function restore(s, broken) {
    if (broken || s.experimental !== true) { ordinary(s); return; }
    if (phone) {
      if (s.quality === 'xultra') s.quality = 'auto';
      for (const k of ['traffic', 'people']) if (s[k] === 'chaotic') s[k] = 'heavy';
    } else {
      TRAFFIC.chaotic = 1.6;
      PEOPLE.chaotic = 3;
    }
    if (!allowed(s, 'distance', s.distance)) delete s.distance;
  }
  function detail(s, q) {
    if (!s.distance) return q;
    const factor = [1, 1.25, 1.5, 2][s.distance];
    return { ...q, reach: q.reach * factor, far: q.far < 1e6 ? q.far * factor : q.far };
  }
  function count(s, [near, mid, all]) { return [near, mid, s.people === 'chaotic' ? 300 : all]; }
  // Pools grow as needed. Reserve room for each body type and four wheels for each of the 216 cars at the busiest hour.
  const caps = new Map();
  function cars(drive, on) {
    if (!on) { for (const [p, cap] of caps) p.cap = cap; caps.clear(); return; }
    if (caps.size) return;
    for (const p of [...drive.pools.flat(), drive.wheels, drive.places, drive.taxis, drive.poles, drive.contact, drive.beams]) {
      caps.set(p, p.cap); p.cap = Math.max(p.cap, p === drive.wheels ? 864 : 216);
    }
  }
  return { phone, max, allowed, restore, detail, count, cars };
}
