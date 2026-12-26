// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Loaded from More or for a saved choice. Keep the ordinary graphics levels and the list Auto can choose from intact.
import { PEOPLE, TRAFFIC } from './settings.js';

// The extra samples are independent of resolution. Sky fits the two shadow maps side by side within maxTextureSize.
const finish = { shade: 60, air: 48, glow: 4, grow: true };
const distance = [1, 1.25, 1.5, 2];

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
  function detail(s, q, best = false) {
    const x = !phone && (best || s.quality === 'xultra'), step = best && x ? max : s.distance || 0;
    if (!step && !x) return q;
    const factor = distance[step], reach = q.reach * factor;
    const far = [165, 250, 330, 660][step], most = [850, 1400, 2200, 3400][step];
    return { ...q, factor, reach, far: q.far < 1e6 ? q.far * factor : q.far,
      forest: { far: x ? Math.max(330, far) : far, most: x ? 3400 : most, own: x ? 84 : 42 },
      ...(x && { finish, shadow: 8192, shadows: 500, more: 3.8 }) };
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
  // The map stays up while the new neighbourhood arrives. Another tap or closing the map cancels this destination.
  let destination = 0;
  async function prepare({ city, ui }, x, y) {
    const turn = ++destination, map = ui.mapEl, until = performance.now() + 5000;
    while (turn === destination && map === ui.mapEl) {
      city.update(x, y);
      const r = city.buildings;
      if (performance.now() >= until || city.ready(x, y, r) === 1 && city.near(x, y, r).every(t => t.ref.full || !city.close(t.ref, r))) return true;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    return false;
  }
  return { phone, max, allowed, restore, detail, count, cars, prepare };
}
