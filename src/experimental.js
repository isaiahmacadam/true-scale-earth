// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Loaded from More or for a saved choice. Keep the ordinary graphics levels and the list Auto can choose from intact.
import { PEOPLE, TRAFFIC } from './settings.js';
import { identify } from './core/watch.js';

// An unfinished visit may still be running. Check the lock of that particular page before
// counting a crash, also on a phone where a crash changes the ordinary levels.
export async function previous(was, locks = globalThis.navigator?.locks) {
  if (was?.tab && !was.why && locks) {
    try {
      const { held, pending = [] } = await locks.query();
      if ([...held, ...pending].some(l => l.name === was.tab)) return null;
    } catch { /* the browser can deny access to locks */ }
  }
  return was;
}

export function visit(page = globalThis.window, locks = page?.navigator?.locks, mark = identify) {
  if (!locks) return () => {};
  let release;
  const end = () => { release?.(); release = null; };
  const start = () => {
    if (release) return;
    const tab = 'tsc-' + page.crypto.randomUUID(), held = new Promise(resolve => { release = resolve; });
    locks.request(tab, () => held).catch(() => {});
    mark(tab);
  };
  start(); page.addEventListener('pagehide', end); page.addEventListener('pageshow', start);
  return () => { page.removeEventListener('pagehide', end); page.removeEventListener('pageshow', start); end(); mark(undefined); };
}

// The extra samples are independent of resolution. Sky fits the two shadow maps side by side within maxTextureSize.
const finish = { shade: 60, air: 48, glow: 4, grow: true };
const distance = [1, 1.25, 1.5, 2];
const choices = { quality: 'xultra', traffic: 'chaotic', people: 'chaotic' };
const trying = (k, v) => Object.hasOwn(choices, k) && choices[k] === v;

// Only replace choices still on trial. Older saves have no record of the preceding choice.
const previousQuality = was => ['auto', 'low', 'medium', 'high', 'ultra'].includes(was) ? was : 'ultra';
function presets(s, phone) {
  for (const k of Object.keys(choices)) if (s[k] === choices[k]) {
    const was = s.beforeTrial?.[k];
    if (k === 'quality') {
      s.quality = previousQuality(was);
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
  let leave;
  function restore(s, broken) {
    if (broken || s.experimental !== true) {
      const recovered = broken && s.experimental === true;
      leave?.(); leave = null; ordinary(s, phone); return recovered;
    }
    leave ||= visit();
    if (phone) presets(s, true);
    else {
      TRAFFIC.chaotic = 1.6;
      PEOPLE.chaotic = 3;
    }
    for (const k of ['distance', 'windSpeed', 'rainAmount']) if (!allowed(s, k, s[k])) delete s[k];
    return false;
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
    const x = !phone && (best && !skipPhotoXUltra || s.quality === 'xultra'), step = best && !phone ? max : s.distance || 0;
    if (!step && !x) return q;
    const factor = distance[step], reach = q.reach * factor;
    const far = [165, 250, 330, 660][step], most = [850, 1400, 2200, 3400][step];
    return { ...q, factor, reach, far: q.far < 1e6 ? q.far * factor : q.far,
      forest: { far: x ? Math.max(330, far) : far, most: x ? 3400 : most, own: x ? 84 : 42 },
      ...(x && { finish, shadow: 8192, shadows: 500, more: 3.8 }) };
  }
  // Texture dimensions can fit while the two depth buffers together do not. Remember the
  // smaller size for the rest of this visit, including the next change of light.
  let ceiling = Infinity, skipPhotoXUltra = false;
  function clearErrors(gl) {
    let memory = false;
    for (let error = gl.getError(); error !== gl.NO_ERROR; error = gl.getError()) {
      if (error === gl.OUT_OF_MEMORY) memory = true;
    }
    return memory;
  }
  function shadows(sky, q, game, applyQuality) {
    const { kept } = sky;
    // After every XUltra size failed, validate new allocations at the restored level too.
    if (!q.finish && !skipPhotoXUltra) { kept.clearErrors = kept.check = kept.smaller = null; return; }
    if (q.finish) kept.sun.castShadow = true;
    sky.sharp = Math.min(q.shadow, ceiling);
    kept.clearErrors = clearErrors;
    kept.check = gl => {
      const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
      return !clearErrors(gl) && status === gl.FRAMEBUFFER_COMPLETE;
    };
    // Change the level after the current picture. Photo mode keeps the player's saved choice.
    function fallback() {
      const { state, ui } = game;
      kept.sun.castShadow = true;
      const selected = state.quality === 'xultra', level = selected ? previousQuality(state.beforeTrial?.quality) : 'ultra';
      if (selected) {
        game.set('quality', level);
        const row = ui.p?.querySelector('[data-v="xultra"]')?.parentElement;
        row?.querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', b.dataset.v === level));
      } else applyQuality();
      ui.hint(`No room for XUltra shadows. Back to ${level[0].toUpperCase() + level.slice(1)}.`);
    }
    kept.smaller = s => {
      const size = s.mapSize.x;
      do {
        if (sky.sharp <= 512) {
          // Photo mode should not immediately borrow the level that just failed.
          kept.sun.castShadow = false; ceiling = Infinity;
          // If even the restored level cannot allocate a pair, stop here until an explicit retry.
          if (q.finish) { skipPhotoXUltra = true; queueMicrotask(fallback); }
          return false;
        }
        sky.sharp /= 2; ceiling = sky.sharp;
      } while (sky.dots() >= size);
      const n = sky.dots(); s.mapSize.set(n, n);
      return true;
    };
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
  // A tile can arrive last even when it holds the nearest lamp. For a longer view let the lists grow
  // to fit the objects actually in range. Pool allocates in small steps as items arrive.
  const limits = new Map();
  function room({ scatter, marina, gardens, porches }, factor) {
    if (porches) porches.at[0] = 1e9;      // porches use cells, nearest first, with no list limit
    if (!(factor > 1)) {
      for (const [p, cap] of limits) p.cap = cap;
      limits.clear(); return;
    }
    const pools = [...Object.values(scatter.pools).flatMap(l => l.pools), ...scatter.cars.flat(), scatter.panes, scatter.contact];
    if (marina) pools.push(...marina.pools, marina.edges, marina.rails, marina.lines);
    if (gardens) pools.push(...Object.values(gardens.pools));
    for (const p of pools) if (!limits.has(p)) { limits.set(p, p.cap); p.cap = Infinity; }
  }
  // Keep the ground and walls under the player while a destination loads. A second tap takes
  // over the same wait, including the original position, until the map closes or a jump succeeds.
  let waiting;
  async function prepare({ city, ui }, x, y) {
    const job = waiting = { home: waiting?.home || city.eye, watch: waiting ? waiting.watch : city.watch };
    const map = ui.mapEl, until = performance.now() + 5000;
    city.watch = job.home;
    let ready = false;
    try {
      while (waiting === job && map === ui.mapEl) {
        city.update(x, y);
        const r = city.buildings;
        if (performance.now() >= until || city.ready(x, y, r) === 1 && city.near(x, y, r).every(t => t.ref.full || !city.close(t.ref, r))) {
          ready = true; return true;
        }
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      return false;
    } finally {
      if (waiting === job) {
        waiting = null; city.watch = job.watch;
        if (!ready && job.home) city.update(job.home[0], job.home[1], 0, 0, job.home[2]);
        else city.look?.(job.watch);
      }
    }
  }
  // The component in the direction of travel, with the same shelter as the wind on the water.
  function weather(s, rider, crowd) {
    const wind = rider.wind;
    const along = s.windSpeed == null ? null : p => wind.mean * wind.shelter(p.x, p.y) * Math.cos(wind.toward - p.a);
    rider.tailwind = along;
    if (crowd) crowd.people.tailwind = along;
  }
  function change({ state: s, drive, rider, crowd }, k, v, recount, redraw) {
    if (k === 'quality' && v === 'xultra') skipPhotoXUltra = false;
    if (trying(k, v) && s[k] !== v) s.beforeTrial = { ...s.beforeTrial, [k]: s[k] };
    if (k === 'experimental') {
      const reset = !v && (s.quality === 'xultra' || s.distance);
      s.experimental = v; restore(s, false);
      if (!v) { cars(drive, false); weather(s, rider, crowd); if (reset) redraw(); else recount(); }
    }
    if (k === 'weather') delete s.rainAmount;
    if (k === 'wind') delete s.windSpeed;
    if (k === 'windSpeed') s.windSpeed = v;
    if (k === 'windSpeed' || k === 'wind') weather(s, rider, crowd);
    if (k === 'traffic') cars(drive, v === 'chaotic');
    if (k === 'people') { s.people = v; recount(); }
    if (k === 'distance') { s.distance = v; redraw(); }
  }
  return { phone, max, allowed, restore, switching, switchPace, detail, shadows, count, cars, room, prepare, weather, change };
}
