// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Loaded from More or for a saved choice. Keep the ordinary graphics levels and the list Auto can choose from intact.
import { PEOPLE, TRAFFIC } from './settings.js';

// The extra samples are independent of resolution. Sky fits the two shadow maps side by side within maxTextureSize.
const finish = { shade: 60, air: 48, glow: 4, grow: true };
const distance = [1, 1.25, 1.5, 2];
const choices = { quality: 'xultra', traffic: 'chaotic', people: 'chaotic' };
const trying = (k, v) => Object.hasOwn(choices, k) && choices[k] === v;

// Only replace choices still on trial. Older saves have no record of the preceding choice.
function presets(s, phone) {
  for (const k of Object.keys(choices)) if (s[k] === choices[k]) {
    const was = s.beforeTrial?.[k];
    if (k === 'quality') {
      s.quality = ['auto', 'low', 'medium', 'high', 'ultra'].includes(was) ? was : 'ultra';
      if (phone && s.quality !== 'low') s.quality = 'auto';
    } else s[k] = ['none', 'light', 'heavy'].includes(was) ? was : 'heavy';
  }
  delete s.beforeTrial;
}

export function ordinary(s, phone = false) {
  presets(s, phone);
  delete s.distance; delete s.windSpeed; delete s.rainAmount;
  delete s.experimental;
}

// The browser may give a rough figure for system memory. It does not tell us how much graphics memory is free.
export function experiments(phone, memory = globalThis.navigator?.deviceMemory) {
  const max = phone ? 1 : memory <= 4 ? 2 : 3;
  const allowed = (s, k, v) => {
    if (k === 'experimental') return typeof v === 'boolean';
    if (trying(k, v)) return !!s.experimental && !phone;
    if (k === 'windSpeed' || k === 'rainAmount') return !!s.experimental && Number.isFinite(v) && v >= 0 && v <= (k === 'windSpeed' ? 20 : 1);
    if (k === 'distance') return !!s.experimental && Number.isInteger(v) && v >= 0 && v <= max;
    return true;
  };
  function restore(s, broken) {
    if (broken || s.experimental !== true) { ordinary(s, phone); return; }
    if (phone) presets(s, true);
    else {
      TRAFFIC.chaotic = 1.6;
      PEOPLE.chaotic = 3;
    }
    for (const k of ['distance', 'windSpeed', 'rainAmount']) if (!allowed(s, k, s[k])) delete s[k];
  }
  // Keep the level and resolution learned in ordinary play. A trial measures its own speed in memory.
  let normal;
  function switching(s, best) {
    const trial = s.experimental && (!phone && best || s.quality === 'xultra' || s.distance || s.traffic === 'chaotic' || s.people === 'chaotic' || s.windSpeed != null || s.rainAmount != null);
    return !!trial !== !!normal;
  }
  function switchPace(current, make, s, picked) {
    if (!normal) {
      normal = { current, sharp: s.sharp, rate: s.rate };
      const trial = make(); trial.choose(s.rate);
      if (s.quality === 'auto' && current.chosen === 'auto') trial.first = current.i;
      return trial;
    }
    const { current: previous, sharp, rate } = normal; normal = null;
    if (!picked.sharp) s.sharp = sharp;
    if (s.rate !== rate) previous.choose(s.rate);
    return previous;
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
  // The component in the direction of travel, with the same shelter as the wind on the water.
  function weather(s, rider, crowd) {
    const wind = rider.wind;
    const along = s.windSpeed == null ? null : p => wind.mean * wind.shelter(p.x, p.y) * Math.cos(wind.toward - p.a);
    rider.tailwind = along;
    if (crowd) crowd.people.tailwind = along;
  }
  function change({ state: s, drive, rider, crowd }, k, v, recount, redraw) {
    if (trying(k, v) && s[k] !== v) s.beforeTrial = { ...s.beforeTrial, [k]: s[k] };
    if (k === 'experimental') {
      const reset = !v && (s.quality === 'xultra' || s.distance);
      s.experimental = v; restore(s, false);
      if (!v) { cars(drive, false); weather(s, rider, crowd); if (reset) redraw(); else recount(); }
    }
    if (k === 'wind') delete s.windSpeed;
    if (k === 'windSpeed') s.windSpeed = v;
    if (k === 'windSpeed' || k === 'wind') weather(s, rider, crowd);
    if (k === 'traffic') cars(drive, v === 'chaotic');
    if (k === 'people') { s.people = v; recount(); }
    if (k === 'distance') { s.distance = v; redraw(); }
  }
  return { phone, max, allowed, restore, switching, switchPace, detail, count, cars, prepare, weather, change };
}
