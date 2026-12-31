// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { solidFirst } from './core/order.js'; import { sendWhole } from './core/numbers.js';
import { onlySeen } from './core/seen.js'; import { after, gently, picture, soon } from './core/bits.js';
import { Front } from './core/front.js';
import { Pace, begin as defaults, named, rates, resolutions } from './core/steady.js';
import { watch, cut, ending, lighter, startLight, riding } from './core/watch.js';
import * as THREE from 'three';
import { U, firm, together } from './core/shared.js';
import { onto, piece } from './core/piece.js';
import { fileOf, load, news, EXT } from './city/format.js';
import { take, BASE, CITY } from './core/ahead.js'; import { ownOf } from './city/own.js';
import { way } from './intro/way.js';
import { raising } from './world/raising.js';
import { again, lost } from './core/patient.js';
import { Terrain } from './city/terrain.js';
import { City } from './world/city.js';
import { FlyIn } from './play/flyin.js';
import { intro } from './intro/intro.js';
import { counts, opened, play as counted, ride } from './core/count.js';
import { area, measure, landscape } from './ui/screen.js';
import { raceDay } from './life/races.js';
import { KEY as REST, OFFER, Quiet } from './play/quiet.js';
import { Seats } from './play/seats.js';
import { clock, clockForm, dateOf, dayOfYear, firstDay, daylight, daysIn, local, advanceClock } from './life/calendar.js';
import { stow } from './world/small.js'; import { lookMost } from './world/slim.js';
import { Gulls } from './world/gulls.js';
import { Sky } from './world/sky.js';
import { Finish, TOUCH } from './world/finish.js'; import { Past } from './world/past.js';
import { Drift, stir } from './world/drift.js';
import { Shade } from './world/shade.js';
import { Trees } from './world/trees.js';
import { Scatter } from './world/scatter.js';
import { Fleet, readBoats } from './world/fleet.js';
import { Marina } from './world/marina.js';
import { breeze, chart, fill, flow, listen, swell, waterMeshes } from './world/water.js';
import { exposed, sea } from './world/swell.js';
import { Ripples } from './world/ripples.js';
import { farScene } from './world/far.js';
import { standIn } from './world/standin.js';
import { Lamps } from './world/lamps.js';
import { Tones } from './world/tones.js';
import { Glints } from './world/glints.js';
import { Rain } from './world/rain.js';
import { Bike } from './play/bike.js';
import { Scooter } from './play/scooter.js';
import { Garage, grounded } from './play/garage.js'; import { VEHICLES } from './play/vehicles.js'; import { Planes } from './play/planes.js';
import { SWITCH, BOOST, FOOT, VIEW } from './settings.js'; import { claim } from './ui/behind.js'; import { Pick } from './play/pick.js';
import { Skyline } from './world/skyline.js';
import { lookOut } from './world/behind.js';
import { Views } from './world/views.js';
import { Chase } from './play/chase.js';
import { Wind } from './world/wind.js';
import { parkedShare } from './life/day.js';
import { Rider } from './play/rider.js';
import { Streets } from './play/streets.js';
import { Input, hold } from './play/input.js'; import { Pad } from './play/pad.js'; import { eyes, Reach, MEANT } from './play/mouse.js';
import { Head } from './play/camera.js';
import { Sound } from './play/sound.js';
import { HUSHED, apple } from './sound/unlock.js';
import { capture, deckAt, dry, latest, refuge, resume, stands } from './play/resume.js';
import { UI } from './ui/ui.js';
import { drawSurfaces } from './core/surfaces.js';
import { Splash } from './world/splash.js';
import { CityMap } from './ui/map.js';
import { Drive } from './world/drive.js';
import { Shops } from './world/shops.js';

const HOLD = new URLSearchParams(location.search).has('hold');       // for the tools: the game stands still until one of them moves it
const PLAIN = new URLSearchParams(location.search).has('nomirror');       // only for the test website: a phone leaves out its copy of the picture, to compare how much time that takes
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('tsc.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('tsc.' + k, JSON.stringify(v)); } catch { /* private mode */ } } };
// How much is drawn on each level. `dots`: the millions of dots the picture starts with (core/steady.js finds the right number). Ultra has no such
// limit and starts with every dot of the screen. Somebody who wants to keep them all picks a fixed resolution (state.sharp). Auto draws `medium` on a computer and `low` on a phone, and a lighter one where that is too much.
const QUALITY = { phone: { dots: 1, far: 6000, dpr: 2, shadow: 1024, reach: .42, range: 90, rain: 1200, people: [2, 6, 30] }, low: { dots: 1.3, far: 8000, dpr: 2, shadow: 1024, reach: .53, range: 110, rain: 1800, people: [2, 8, 40] }, medium: { dots: 1.8, far: 17000, dpr: 2, shadow: 1536, reach: .8, range: 150, rain: 3600, people: [3, 13, 80] }, high: { dots: 2.2, far: 1e6, dpr: 2, shadow: 2048, reach: 1, range: 170, rain: 5200, people: [4, 18, 120] }, ultra: { far: 1e6, dpr: 4, shadow: 4096, reach: 1.5, range: 170, rain: 7000, people: [5, 26, 160] } };
const AROUND = [[], [500, 800, 1500], [400, 500, 1000]];      // m, how much of the city a phone keeps after it ran out of memory once, and twice: while it loads, which takes the most, once the ride begins, and from a minute later on; further off lies the plain land
const MIRROR = { phone: 0, low: 0, medium: 1, high: 1, ultra: 2 };      // how well glass and wet streets mirror the city, see core/glass.js

// How open the sky is, roof heights and tree heights, 2 m a cell. Sky and treetops come twice: at 4 m for the start, and at 2 m once the ride can begin.
// Small: 4 m a cell for a phone, which saves 32 MB of its graphics memory; the highest of four roofs counts, so that none gets lost.
// The whole map is 60 MB, so it is never put together here: it goes to the graphics card in strips, and of all this only the roofs stay until the finer maps are there.
function cityMaps({ sky, roof: roofs, tree, meta: { w: W, h: H, open: coarse, treecell = 2 } }, small, terrain) {
  const fine = small ? 2 : 1, side = 2 * fine, w = W / fine | 0, h = H / fine | 0, ROWS = 128, t = new THREE.DataTexture(null, w, h); t.magFilter = t.minFilter = THREE.LinearFilter; t.source.dataReady = false; t.needsUpdate = true;
  const roof = (i, j) => { if (!small) return roofs[j * W + i]; const o = 2 * (j * W + i); return Math.max(roofs[o], roofs[o + 1], roofs[o + W], roofs[o + W + 1]); };
  const lay = (v, { w: n, full, cell }, leaves, treecell) => {
    for (let j = 0, k = 0; k < v.length; j++) for (let i = 0, run = 0; i < n; i++, k++) { run += v[k]; v[k] = run + (j ? v[k - n] : 0); }      // each number is the change against its neighbours to the left and below
    const d = new Uint8Array(w * ROWS * 4), s = cell / side, l = treecell / side, m = w / l | 0;
    const step = terrain.cell / side;
    for (let from = 0; from < h; from += ROWS) {
      const rows = Math.min(ROWS, h - from);
      for (let j = from, k = 0; j < from + rows; j++) for (let i = 0, o = (j / s | 0) * n, q = (j / l | 0) * m, g = (j / step | 0) * terrain.w; i < w; i++, k += 4) {
        d[k] = v[o + (i / s | 0)] * 255 / full; d[k + 1] = roof(i, j); d[k + 2] = leaves[q + (i / l | 0)];
        // Spare byte, in steps of two metres: the ground in a deep court. As the street opens, raise the start of
        // the correction out of reach. Above a quarter of the sky the wall keeps its usual light (shared.js).
        const open = Math.max(0, d[k] - 20);      // up to 8% sky, count from the ground
        d[k + 3] = Math.min(255, Math.max(0, Math.round(terrain.cm[g + (i / step | 0)] / 200 - 10)) + open * open / 8);
      }
      piece(t, rows < ROWS ? d.subarray(0, w * rows * 4) : d, w, rows, 0, from);
    }
  };
  lay(sky, coarse, tree, treecell); t.last = small ? null : (v, leaves, m) => { t.last = null; lay(v, m, leaves, m.cell); roofs = null; }; return t;
}

// once the page has been seen as it is now, or soon after where nobody looks
const seen = () => new Promise((go) => { requestAnimationFrame(() => setTimeout(go)); setTimeout(go, document.hidden ? 0 : 1000); });
async function main() {
  await seen();                                        // on a second visit everything below is there at once, and would hold up the start page
  const canvas = document.getElementById('view'), phone = matchMedia('(pointer: coarse)').matches, small = phone && Math.min(screen.width, screen.height) < 500; if (phone) document.body.classList.add('is-touch');
  // What a phone holds in memory decides whether its browser lets the page live. After a crash the next visit is a lighter one: coarser maps and surfaces, only the city around you with plain land beyond it, the lightest level without smooth edges.
  let note = () => {}, was = watch(canvas, store, () => note());
  if (was?.tab && cut(was)) was = await (await import('./experimental.js')).previous(was);
  const spare = Math.max(phone ? lighter(store, was) : 0, +!!globalThis.loading?.light); if (globalThis.loading) loading.last = ending(was);      // or when somebody asked for a lighter city, see public/guard.js
  if (counts() && !navigator.webdriver) import('./core/stops.js').then((m) => opened(m.word(was))).catch(() => {});      // one anonymous word on how the visit before ended
  const chosen = store.get('state', {});
  let extra, recovered = false;
  async function experiments() {
    const m = await import('./experimental.js');
    return extra ||= m.experiments(phone || !!spare);
  }
  if (chosen.experimental || chosen.distance != null || chosen.windSpeed != null || chosen.rainAmount != null || chosen.quality === 'xultra' || chosen.traffic === 'chaotic' || chosen.people === 'chaotic') {
    recovered = (await experiments()).restore(chosen, cut(was));
    store.set('state', chosen);
  }
  const place = await take('places').then((all) => all[CITY]).catch(() => null);
  if (place?.show === 'hidden') throw Object.assign(new Error('hidden'), { say: 'This place is being corrected. Please come back later.' });
  const man = await new Response(await take('city.json')).json(), mine = again(() => ownOf(man.id));      // the list of what only this city has comes while the map does
  // the date and the clocks of the city, wherever the player is
  const place_ = man.where || { lat: 49.28, lon: -123.12, tz: 'America/Vancouver' }; clockForm(place_.clock); const now_ = local(Date.now(), place_.tz), today = dayOfYear(now_.year, now_.month, now_.date), day_ = firstDay(chosen.when, today, man.seasons, place_.lat), link = Number(new URLSearchParams(location.search).get('day'));
  // A city's opening light goes with its date. A chosen day or another city keeps the daylight margin.
  const linked = Number.isInteger(link) && link > 0 && link <= daysIn(now_.year) && chosen.when == null;
  const first = !linked && chosen.when == null && place?.firstVisit;
  const day = first ? dayOfYear(now_.year, first.month, first.date) : linked ? link : day_;
  const hour = first ? first.hour : Math.min(16.2, (daylight(now_.year, day, place_).set ?? 18) - 1.6);
  // A saved running clock without a speed predates real time. Explicit choices below always win.
  const state = { hour, cycle: true, fastTime: chosen.cycle === true, weather: 'clear', wind: 'calm', mode: 30, foot: 'walk', traffic: 'light', people: 'light', words: true, planes: true, starts: true, ride: 'bike', wheel: false, stick: 'up', quality: 'auto', sharp: 0, rate: 'auto', sound: true, volAll: .8, volRide: .8, volCity: .8, volNature: .8, music: true, tilt: false, fps: false, lamp: true, thumb: true, lock: false, arrows: true, auto: !matchMedia('(prefers-reduced-motion: reduce)').matches, motion: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'off' : 'gentle', ...(!phone && { drops: !matchMedia('(prefers-reduced-motion: reduce)').matches }), ...(!phone && { blur: false }), ...chosen, day }, { picked, ...even } = defaults(chosen, store.get('picked', {}), phone); Object.assign(state, even); let playing = false, wanted = false, arrived = false, mapOpen = false, spray = null, lens = null, soften = () => {};
  // Where you are is written down every second and whenever the page goes away, so that you can carry on after a reload. A place
  // that has stopped the game from starting twice in a row is given up, and you begin at the usual spot.
  const AT = 'at.' + man.id, hot = globalThis.claude?.hot; let noted = 0, calm = 0, placed = false, boots = store.get('boots.' + man.id, 0) + 1; store.set('boots.' + man.id, boots);
  const back = boots > 3 ? null : latest([hot?.data, store.get(AT, null)]), sound = new Sound(); if (back?.day) state.day = back.day;
  const ui = new UI(document.getElementById('ui'), man, { state, experiments, get extra() { return extra; }, date: { year: now_.year, today, days: daysIn(now_.year), of: (d) => dateOf(now_.year, d), light: (d) => daylight(now_.year, d, place_) }, start: () => start(), map: (on) => showMap(on), pause: (on) => pause(on), report: () => report(), photo: () => frame(), panel: () => { opens(); cursor(true); }, bell: () => bell(), jump: () => rider.jump(), extras: () => extras, go: (kind) => go(typeof kind === 'string' ? kind : undefined), mark: (i, take) => take ? choose.click(i) : choose.to(i), wakeSound: () => { sound.set(true); sound.start(); sound.wake(); if (silent()) sound.c?.suspend(); }, deaf: () => !(sound.alive ?? sound.c?.state === 'running'), mode: () => nextMode(), boost: (on) => { input.boost = on; }, hop: (on) => { input.hopping = on; }, lever: (v) => { input.lever = v ?? (inHeli() ? null : input.lever); }, look: (dx, dy) => look(dx, dy), recover: () => recover(), view: () => seat(), light: () => light(), rest: () => rest(), touching: () => input.touch, pad: () => pad.state(), timeTrial, lineUp: () => lineUp(), walks: () => (walks?.list || []).map((w) => [w.id, walks.label(w), w === map.walk]), walk: (id) => (map.walk = walks.pick(id)), setOut: () => setOut(), rates, level: () => quality, resolutions: () => { const { w, h } = measure(); return resolutions(w, h, devicePixelRatio || 1, state.sharp); }, moments: () => moments, races: () => (course?.races || []).map((r) => [r.id, r.name, dateOf(now_.year, raceDay(now_.year, r)), r.km]), set });
  // a reload in the middle of a ride carries on by itself
  if (back?.playing && Date.now() - back.when < 120e3 && document.hasFocus()) { wanted = true; ui.leave(true); }
  if (back) ui.again(['seaplane', 'helicopter'].includes(back.kind) ? 'Fly on' : 'Carry on');
  await seen();                                        // the start button works from here on, before the graphics card is asked for anything
  // alpha: false. Leaves and flowers with soft edges leave less than full cover behind, and the browser would let the page shine through there: trees flashed in the page's dark blue while one rode up to them
  const asked = { antialias: phone && !spare, powerPreference: 'high-performance' }, renderer = new THREE.WebGLRenderer({ canvas, context: canvas.getContext('webgl2', { ...asked, alpha: false, stencil: false }) || undefined, ...asked, reversedDepthBuffer: true }); renderer.toneMapping = THREE.AgXToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = false; sendWhole(renderer.getContext()); onto(renderer); renderer.setOpaqueSort(solidFirst); renderer.debug.checkShaderErrors = HOLD;      // asking for errors makes the page wait for the graphics card, one material after the other
  const soft = !HOLD && ((gl, x) => /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)))(renderer.getContext(), renderer.getContext().getExtension('WEBGL_debug_renderer_info')); if (soft) globalThis.loading?.slow();      // it draws without a graphics card: every dot costs time
  const finish = phone ? null : new Finish(renderer), past = new Past(renderer, finish);
  const scene = onlySeen(new THREE.Scene()), camera = new THREE.PerspectiveCamera(66, 1, .06, 90000);
  const painted = seen().then(() => drawSurfaces(renderer, soft || spare ? 256 : 512)).then((s) => { U.uSurf.value = s.color; U.uSurfN.value = s.relief; }); painted.catch(() => {}); if (HOLD) await painted;      // nothing else waits for them until the first picture
  const file = (n) => load(`${BASE}${n}.${EXT}`, take(n)), [terr, maps, st, far, fronts, docks, { at: places }, own] = await Promise.all([file('terrain'), file('maps'), file('streets'), file('far'), file('shops').catch(() => null), file('marinas').catch(() => null), take('ahead').catch(() => ({ at: {} })), mine]); man.own = own; man.rooms = own.inside.rooms || []; man.insides = own.inside.buildings || [];      // rooms to walk into, see world/rooms.js
  if (docks) Object.assign(man, readBoats(docks));
  const lay = (share) => { way.set('map', share); return seen(); }; await lay(.85); const terrain = new Terrain(terr, man.extent); U.uMaps.value = cityMaps(maps, small, terrain); U.uExt.value.set(...man.extent); if (man.warmLamps) U.uOldLamps.value.set(...man.warmLamps);
  const streets = new Streets(st), sky = new Sky(renderer, scene, { ...place_, year: now_.year, day: state.day, size: +new URLSearchParams(location.search).get('sky') || (soft ? 256 : phone ? 512 : 1024) }), shade = new Shade(renderer, terrain, man.extent, spare ? 6 : 3), lamps = new Lamps(renderer, scene, man, terrain, spare ? 8 : small ? 5 : 3), trees = new Trees(renderer, scene, spare ? 128 : small ? 192 : 256, !!finish), city = new City(scene, man, BASE, terrain.parts(), trees, fronts, renderer.getContext(), small || spare ? 1 : 3, !phone), shops = new Shops(city); if (small) shops.crisp = 2 / 3; if (spare) city.radius = AROUND[spare][0]; trees.city = city; if (small) city.each = 1; city.terrain = terrain; terrain.step = (x, y) => city.step(x, y); terrain.pier = (x, y) => city.pier(x, y); terrain.shore = (x, y) => city.shore(x, y); city.onTile = (t) => lamps.addTile(t);
  if (import.meta.env?.TEST_SITE) city.onWait = on => { ui.q('.ground-wait').hidden = !on; };      // the words are on trial on the test website
  const front = finish && new Front([city.facades, city.light]); if (front) scene.add(front);
  await lay(.93); const tones = new Tones(terrain, man.extent); city.onWalls = (d) => tones.add(d);
  trees.every = !!state.trees;
  // race courses: around their dates by themselves, and at any date when picked on the map
  let course = null; const races = () => { if (!course) return; course.set(now_.year, state.day, state.race); map.courses = course.now; };
  const drift = phone ? null : new Drift(scene), scatter = new Scatter(scene, city, terrain), fleet = new Fleet(scene, man), rain = new Rain(scene, renderer), splash = new Splash(scene), fs = farScene(far, man, (x, y) => terrain.ground(x, y)), water = waterMeshes(man), marina = docks && new Marina(scene, docks, man, terrain); if (marina) { lamps.add(marina.lights(), scene); city.addWalls(marina.walls(), 'marina', 2); } const early = standIn(man, city, terrain, fs.land.material); city.stand = early.userData.show; scene.add(fs.land, early, fs.blocks, ...water);
  for (const [x, y, z, r] of man.domes) import('./world/dome.js').then((m) => scene.add(m.dome(x, y, z, r)));
  for (const t of man.tents || []) import('./world/tent.js').then((m) => scene.add(m.tents(t)));
  const model = (name) => own(`private/${name}.js`) || own(`models/${name}.js`),    // a private folder is never shared, see .gitignore
     models = {}, extras = [], laid = [], moving = [], shrubs = []; let ground = null, undergrowth, packed;
  await lay(1);
  // puts one landmark into the city, with its lamps, walls, trees and all else that belongs to it
  const raise = (name, [{ build, optional }, { Site }, { mind }]) => {
    const site = new Site(terrain), faces = site.exterior(build); site.afar = !optional; site.packed = packed ||= mind(city, camera, renderer); return function* () {
    const all = yield* site.finishing(); scene.add(models[name] = all); front?.add(all); lamps.add(site.lamps, all); if (optional) { extras.push([name, optional]); models[name].visible = state.away !== name; } city.addPanels(faces); city.addWalls(new Float32Array(site.walls), 'model', 0); city.addWalls(new Float32Array(site.rails), 'model', 2); city.addRoofs(new Float32Array(site.roofs), 'model'); city.insides.push(...site.insides); city.plant(site.planted); undergrowth ? undergrowth.add(site.shrubs) : shrubs.push(...site.shrubs); for (const f of site.afloat) skyline.stamp(...f); if (site.planes.length) planes.add(site.planes, site.spare); for (const [kind, b] of site.berths) { rider.stall(kind).home = b; if (rider.walk || garage.last !== kind) garage.settle(kind); } if (site.tiles.length) { terrain.addLand(site.tiles); city.resettle(site.tiles); ground ? ground(site.tiles) : laid.push(site.tiles); } terrain.addFloors(site.floors); sound.around.halls.push(...site.halls); moving.push(...site.moving); site.over(); };
  }, sites = raising(man.models || [], places, { raise, code: (name) => Promise.all([model(name)(), import('./world/site.js'), import('./world/packed.js')]), reach: () => city.radius, you: () => arrived ? { x: rider.x, y: rider.y, rides: playing } : back || { x: man.spawn.xy[0], y: man.spawn.xy[1] } }), loaded = sites.all;
  loaded.then(() => Promise.all([import('./ui/sheets.js'), import('./ui/pause.js'), sound.band(), map.letter()])).catch(() => {});      // so that the settings and the pause open at once, and the names on the map and the music need nothing from the net any more
  loaded.then(() => import('./world/afar.js')).then(({ distant }) => { for (const all of distant(Object.values(models))) scene.add(all); }).catch((e) => console.error('afar', e));
  loaded.then(() => import('./world/later.js')).then(({ together }) => { for (const all of together(Object.keys(models).filter((n) => !extras.some(([e]) => e === n)).map((n) => models[n]), 65535)) scene.add(all); }).catch((e) => console.error('streets', e));
  // Large files that nobody misses in the first seconds wait until the streets around are there. The tools never wait
  let roomy; const room = HOLD ? Promise.resolve() : new Promise((go) => { roomy = go; });
  if (!small) Promise.all([loaded, room]).then(() => load(`${BASE}sky.${EXT}`)).then((f) => U.uMaps.value.last(f.sky, f.tree, f.meta)).catch(() => {});
  loaded.then(() => fetch(fileOf(`${BASE}races.json`))).then((r) => r.ok ? r.json() : { races: [] }).then(async (d) => { const { Course } = await import('./world/course.js'); course = new Course(scene, city, terrain, streets); course.races = d.races; races(); }).catch(() => {});
  let beach; loaded.then(() => Promise.all([import('./world/beach.js'), load(`${BASE}beaches.${EXT}`), own('beaches.json')?.()])).then(([{ Beach, beaches }, d, set]) => { const map = beaches(d); chart(skyline.surf = map); game.beach = beach = new Beach(scene, city, terrain, map, scatter, set?.default); beach.reach = detail.reach; if (detail.factor > 1) extra.room(game, detail.factor); }).catch((e) => console.error('beach', e));
  const rider = new Rider(city, terrain), skyline = rider.sky = new Skyline(terrain, maps, man, far), garage = new Garage({ bike: new Bike(scene), scooter: new Scooter(scene) }, rider, state.ride), map = new CityMap(man, streets), ripples = new Ripples(skyline), planes = new Planes(rider), hangar = import('./play/hangar.js').then((m) => m.wheelOut({ scene, garage, rider, ripples, planes })).catch((e) => console.error('aircraft', e)); fill(skyline, ripples, man.water); rider.wind = new Wind(skyline); rider.wind.chart(); if (!/[?&]hold\b/.test(location.search)) import('./world/spells.js').then((m) => { rider.wind.fate = m.spell; }); listen((w) => sound.wave?.(w)); skyline.wave = (x, y) => swell(x, y) + ripples.height(x, y); skyline.chop = (x, y) => sea.size * sea.rough * exposed(x, y); map.found = new Set(store.get('found.' + man.id, [])); rider.place(...man.spawn.xy, man.spawn.look); rider.limit = state.mode; ground = (t) => map.ground(t); laid.splice(0).forEach(ground);
  skyline.fords(streets.ways);
  const VOLUME = { volAll: 'all', volRide: 'ride', volCity: 'city', volNature: 'nature' }; for (const k in VOLUME) sound.setVolume(VOLUME[k], state[k]); sound.music.on = state.music; sound.around = { halls: [], update() {}, wave() {}, overSea: () => false };
  import('./sound/around.js').then(({ Around }) => { sound.around = Object.assign(new Around(sound, { city, terrain, skyline, streets, man, shift: man.seasonShift || 0 }), { halls: sound.around.halls, flock: sound.around.flock }); }).catch((e) => console.error('around', e));      // the sounds of the city come a moment later: nobody hears them before the first tap
  const flying = () => !rider.walk && !!rider.spec.move, inHeli = () => flying() && garage.last === 'helicopter', inBoat = () => flying() && !!rider.spec.eyes, craft = () => flying() && !rider.spec.bird && !inBoat();       // in the seaplane or the helicopter, on the water or in the air; a gull flies and a boat swims, but only these two are aircraft
  const head = new Head(camera), look = (dx, dy, direct) => { if (tells) return; if (photo) return photo.look(dx, dy); if (!playing || mapOpen) return; if (choose.open) return choose.slide(dx); if (direct) { if (pilot.on && Math.hypot(dx, dy) < .008) return; hands(); shows(); } head.look(dx, dy, rider, direct); if (input.touch) ui.thumbs(1); }; head.motion = state.motion; const chase = head.outside = new Chase(skyline); chase.first = !!state.seat;
  let learned = store.get('ridden', false);              // whether a left thumb has ever ridden here: until then its words stay
  // The first look around shows what does it, once and never again. In the air the arrows fly, so there it waits
  let looked = store.get('looking', false), reached = 0; function shows() { if (looked || (flying() && !inBoat()) || pad.using || paused || photo || !playing || !ui.q('.note').matches('.off')) return; store.set('looking', looked = true); import('./ui/looks.js').then((m) => m.looks(ui.root, state, input.keys)).catch(() => {}); }
  // is there nothing on the screen that needs the pointer? Then the camera may be locked to the mouse, if the settings say so
  const free = () => !ui.trial?.paused && playing && (photo ? photo.flies : !paused) && !mapOpen && !ui.open && !fly?.on, took = (is) => { cursor(!is); ui.gone(is); };
  const input = new Input(canvas, { key, look, took, stick: (s) => { ui.stick(playing ? s : null); if (s?.dy < -.3 && playing) { ui.thumbs(0); if (!learned) store.set('ridden', learned = true); } }, touch: () => ui.touch(), }); input.flip = state.stick === 'down'; input.thumb = state.thumb; input.mouse.allow(state.lock);
  // A controller, for as long as it is the last thing touched. Its buttons take the place of the keys and of the touch controls in every hint, see by()
  const pad = input.pad = new Pad({ key, look, menu: { read: (...a) => ui.steps.read(...a) }, start: () => { if (photo && !game.drone) pause(false); else if (!quiet.end() && playing) ui.steps.start(); }, awake: () => hands(), used: () => { ui.pad(true); if (!playing) return; if (flying()) return ui.card(cardOf()); ui.hint('Controller: left stick goes, right stick looks, A jumps, Y changes vehicle, Menu for the rest', 7000); }, gone: () => { ui.pad(false); if (playing) ui.hint('The controller is gone. Press a button on it to bring it back.', 5000); } }), by = (keys, thumbs, buttons) => pad.using ? buttons : input.touch ? thumbs : keys;
  input.on.key = pad.on.key = (c) => ui.trial ? ui.trial.key(c) : key(c);      // a race has keys of its own
  ui.learn(); pad.calm = state.motion === 'off'; const aside = () => { if (pad.using) { pad.using = false; ui.pad(false); ui.steps.go(null); } }; for (const n of ['keydown', 'touchstart', 'pointerdown']) addEventListener(n, aside, { capture: true, passive: true });
  const drive = new Drive(scene, city, terrain, scatter), roads = sites.first.then(() => Promise.all([load(`${BASE}network.${EXT}`), import('./life/traffic.js')])).then(([d, m]) => gently(drive.start(d, m))).then(() => { Promise.all([fetch(fileOf(`${BASE}wires.json`)).then((r) => r.json()), import('./world/wires.js')]).then(([w, m]) => gently(drive.hang(w, m))).catch(() => {}); return drive.net; }); let paused = false, pilot = { on: false, touch: () => false, rest: () => false }, crowd = null;      // rides on alone when nobody is at the controls
  if (state.traffic === 'chaotic') extra.cars(drive, true);
  if (state.experimental) extra.weather(state, rider, crowd);
  roads.then((net) => gently(skyline.crossings(net.walks)));
  roads.then(() => import('./play/moments.js')).then(({ Moments }) => { const known = moments.starters; moments = new Moments(scene, own, { state, set, year: now_.year, place: place_, at: () => [rider.x, rider.y], sea: man.seaLevel, world: { city, trees, terrain, lamps, streets, porches: () => porches }, hint: (t, ms) => ui.hint(t, ms) }); moments.starters = known; }).catch((e) => console.error('special moments', e));
  roads.then(() => import('./play/autopilot.js')).then(({ Autopilot }) => { pilot = new Autopilot(rider, man, () => roads, { get cars() { return drive.cars; }, get traffic() { return drive.t; }, get people() { return crowd?.people.list; }, get geese() { return crowd?.people.geese?.list; }, get clock() { return U.uTime.value; } }); }).catch(() => {});
  let porches = null; sites.first.then(() => load(`${BASE}porches.${EXT}`)).then((d) => import('./world/porches.js').then((m) => { porches = game.porches = new m.Porches(city, terrain, d); applyQuality(); })).catch(() => {});      // front doors, stairs and dormers of houses
  const glints = new Glints(lamps, drive);
  // taking in the view: on foot, on a stopped vehicle, or in a plane that lies on the water
  let idle = 0; const gulls = new Gulls(scene, { city, terrain, sky: skyline }, phone), seats = new Seats(rider, city, terrain), quiet = new Quiet((on) => { ui.quiet(on); if (!on) { seats.rise(); hands(); } }); sound.around.flock = gulls;
  function rest() { if (quiet.on) return quiet.end(); if (!playing || paused || mapOpen || under > 0 || (flying() && (rider.fl.up || rider.v > 3))) return; takes(); hands(); ui.panel(null); ui.offer(false); const s = flying() || Math.abs(rider.v) > 3 ? null : seats.find(); if (s) { if (!rider.walk) go('walk'); seats.sit(s, state.motion === 'off'); } quiet.start(); cursor(false); }
  let moments = { on: false, any: false, rows: () => [], starters: {}, update() {} };      // until its part has come, just below
  function hands() { idle = 0; if (pilot.touch()) { ui.pilot(false); ui.hint('You have the controls', 1800); } }
  let quality, detail, dpr = 1, screenDots, best = 0;

  // a phone has few points and many pixels: at one pixel a point it would look coarse
  Object.assign(state, startLight(state, phone, spare && cut(was))); if (phone || spare) store.set('state', { ...store.get('state', {}), quality: state.quality, sharp: state.sharp });
  const makePace = (store) => new Pace(QUALITY, { first: spare || soft ? 'phone' : phone ? 'low' : 'medium', top: spare ? 'phone' : phone ? 'low' : 'medium', floor: phone ? 1.2 : .9, least: phone ? 1.2 : .66, most: phone ? 2 : 4, weak: soft, store });
  let pace = makePace(store); pace.choose(state.rate);
  if (state.sharp > 0 && state.sharp < 1) { const { w, h } = measure(); state.sharp = named(state.sharp, w, h, devicePixelRatio || 1, pace.most); store.set('state', { ...store.get('state', {}), sharp: state.sharp }); }
  firm.on = phone; const unfirm = () => { firm.on = false; scene.traverse((o) => { for (const m of [o.material].flat()) if (m) m.needsUpdate = true; }); };      // somebody picks a heavier level on a phone
  function count() { if (crowd) crowd.limit(state.experimental ? extra.count(state, detail.people) : detail.people); }
  function applyQuality(at) {
    if (extra?.switching(state, best)) {
      pace = game.pace = extra.switchPace(pace, makePace, state, picked);
      if (pace.store) at = pace.chosen === state.quality ? pace.steady.at : undefined;
    }
    const { w, h } = measure(); dpr = pace.use(best || state.quality === 'xultra' ? 'ultra' : state.quality, w, h, screenDots = devicePixelRatio || 1, at, best ? 0 : state.sharp); quality = pace.name;
    const base = QUALITY[quality], before = detail, q = detail = state.experimental ? extra.detail(state, base, !!best) : base;
    if (before?.factor !== q.factor) {
      extra.room(game, q.factor);
      if (beach) { beach.reach = q.reach; beach.at[0] = 1e9; }
      if (trails) trails.side.at[0] = 1e9;
    }
    finish?.set(q.finish || TOUCH[quality] || TOUCH.low); city.distance = q.factor || 1; sky.sharp = q.shadow; if (extra) extra.shadows(sky, q, game, applyQuality); if (porches) porches.reach = q.reach; trees.reach = scatter.reach = fleet.reach = shops.reach = q.reach; drive.reach = base.reach; shops.at = [1e9, 0, 0]; fleet.at = [1e9, 0, 0]; if (marina) { marina.reach = q.reach; marina.at = [1e9, 0]; } trees.version = -1; if (quality === 'ultra' && !phone) import('./world/ultra.js').then((m) => pace.name === 'ultra' && m.ultra(game)).catch((e) => console.error('ultra', e)); scatter.at = [1e9, 0]; rain.m.geometry.instanceCount = q.rain; fs.most(q.far); count(); if (sealife) sealife.reach = q.reach; resize();
    if (firm.on && MIRROR[quality]) unfirm(); U.uLevel.value = MIRROR[quality]; U.uSoft.value = MIRROR[quality] ? .42 : 0;      // metres that the edge of a tower's shadow is wide, not on phones and Low
  }
  // For the photo mode: the highest available level, whatever the settings say, and they stay as they are. sharp: with every dot of the screen, for a camera that rests; otherwise as many as before
  function finest(on, sharp) { if (on !== !!best) { const at = best || dpr; best = on ? at : 0; applyQuality(at); } const to = best ? sharp ? Math.min(screenDots, 4) : Math.min(best, screenDots) : dpr; if (to !== dpr) { dpr = to; resize(); } }
  let fov = 64, fits = false; const size = [0, 0];
  function resize() { const { w, h } = measure(); size[0] = w; size[1] = h; fits = false; camera.aspect = w / h; fov = w > h ? Math.min(64, 2 * Math.atan(1.19 * h / w) * 57.3) : 82;       // a very wide screen sees 100 degrees across, not more
     camera.fov = fov + head.fov; camera.updateProjectionMatrix(); lamps.update(lamps.px = h * dpr / (2 * Math.tan(fov * Math.PI / 360))); }
  addEventListener('resize', () => { if (screenDots !== (devicePixelRatio || 1)) applyQuality(); else { const was = size[0] * size[1]; resize(); const at = pace.view(size[0] * size[1] / was, ...size); if (at !== dpr) { dpr = at; resize(); } } if (paused) draw(); if (mapOpen) ui.redraw?.(); });

  function set(k, v) {
    if (ui.trial) return false;
    if (k === 'experimental' && !extra) return experiments().then(() => set(k, v));
    if (extra) {
      if (!extra.allowed(state, k, v)) return false;
      if (state.experimental || k === 'experimental') extra.change(game, k, v, count, () => applyQuality(dpr));
    } else if (v === 'xultra' || v === 'chaotic' || k === 'distance' || k === 'windSpeed' || k === 'rainAmount') return false;
    if (k === 'when') { state.when = v === today ? 'today' : v; k = 'day'; }      // a date that somebody picked is there on the next visit too, and today stays today
    state[k] = v; if (tour && (k === 'hour' || k === 'day' || k === 'weather' || k === 'rainAmount' || k === 'motion')) home(); if (k === 'away') for (const [n] of extras) models[n].visible = n !== v; if (k === 'mode') { rider.limit = v; ui.mode(v); } if (k === 'motion') { head.motion = v; pad.calm = v === 'off'; game.drone?.f.steady(v === 'off'); } if (k === 'trees') { trees.every = v; city.redrawTrees(); } if (k === 'rate') pace.choose(v); if (k === 'rate' || k === 'sharp') { picked[k] = true; store.set('picked', picked); } if (k === 'quality' || k === 'sharp' || k === 'rate') { applyQuality(); if (state.quality === 'auto' && playing) suit(); } else if (extra?.switching(state, best)) applyQuality(dpr); if (k === 'music') { sound.music.on = v; if (v) sound.band(); } if (k === 'blur') soften(); if (k === 'sound') { sound.set(v); if (v && playing) sound.start(); if (silent()) sound.c?.suspend(); } if (VOLUME[k]) sound.setVolume(VOLUME[k], v); if (k === 'tilt') return input.enableTilt(v).then((ok) => { if (!ok && v) { state.tilt = false; ui.hint('This device did not allow motion access.'); return false; } });
    if (k === 'stick') input.flip = v === 'down'; if (k === 'thumb') input.thumb = v; if (k === 'lock') { input.mouse.allow(v); if (v) store.set('looking', looked = false); } if (k === 'sound') ui.noise(); if (k === 'fps' && !v) counter?.gone?.(), counter = null; if (k === 'day' || k === 'race') races(); if (paused && (k === 'hour' || k === 'day' || k === 'weather' || k === 'rainAmount' || k === 'experimental' && !v)) { if (!photo) import('./play/still.js').then((m) => { if (paused && !photo) frozen ||= new m.Still(game); }); ui.paused?.renew(facts()); } const { tilt, day, race, ...keep } = state; for (const k of ['rate', 'sharp']) if (!picked[k]) delete keep[k]; store.set('state', keep);
  }
  const RIDE = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight']);
  // the pointer is out of the way while you move through the world, also on a ride alone, and while a held button looks around, standing or in a pause too.
  // It is back as soon as somebody reaches for the mouse, lets go of the button or opens something
  let visible = true, lull = 0, grip = 0; const looking = () => playing && !mapOpen && !!input.mouse.held; const cursor = (on) => { lull = 0; if (on !== visible) document.documentElement.classList.toggle('unseen', !(visible = on)); }, hide = (dt) => { if (looking()) { if ((grip += dt) > .15) cursor(false); return; } if (grip) { grip = 0; if (!going()) cursor(true); } if (!free() || choose.open) cursor(true); else if (visible && (photo || Math.abs(rider.v) > .3) && (lull += dt) > .8) cursor(false); };
  const reach = new Reach(), going = () => free() && (Math.abs(rider.v) > .3 || !!input.go); addEventListener('mousemove', (e) => { const on = going(), far = reach.move(e.screenX, e.screenY, e.timeStamp); if (looking()) { reach.still(); grip ||= .01; cursor(false); } else if (far > (on ? MEANT.riding : MEANT.standing)) cursor(true); if (!looked && e.target === canvas && free() && (reached += Math.hypot(e.movementX, e.movementY) || 0) > 240) shows(); });      // it comes back as soon as you reach for the mouse, not while a held button looks around, and whoever moves it over the city wants to look around
  const bell = () => flying() && rider.spec.call ? rider.spec.call() : sound.bell();
  function key(c) { if (tells) { if (c === 'Escape' && tells.loads) tells.back(); return; } if (c === 'Escape' && input.mouse.escape()) return; hands(); if (fly?.on) return fly.skip(); if (quiet.key(c)) return; if (photo) return photo.key(c); if (choose.key(c)) return; if (paused) { if (c === 'Escape' && ui.open) return ui.panel(null); if (c === 'KeyP' || c === 'Escape' || c === 'Enter' || c === 'Space' || c === 'Pad') pause(false); if (c === VIEW) seat(); return; } if (c === 'KeyP' && playing) return pause(true); if (playing && !mapOpen && RIDE.has(c)) { cursor(false); if (state.arrows && c.startsWith('Arrow')) shows(); } if (c === 'Escape') cursor(true); if (!playing) { if ((c === 'Enter' || c === 'Pad') && !ui.go.disabled) start(); return; } if (c === 'KeyM') showMap(!mapOpen); if (c === 'Escape') { if (ui.open) ui.panel(null); else if (mapOpen) showMap(false); else pause(true); } if (mapOpen || (flying() && rider.spec.bird && c === 'KeyR')) return; if (c === 'Space' || c === 'Pad') rider.jump(); if (c === SWITCH.walk) go(rider.walk ? garage.last : 'walk', true); if (c === SWITCH.key) { turn++; ui.picks = false; if (pad.using || swim?.on || under > 0 || (rooms?.inside || rooms?.whole?.here) && rider.walk) go(undefined, true); else choose.press(); } if (c === VIEW) seat(); if (c === 'KeyL') light(); if (c === 'KeyB') bell(); if (c === 'Backspace') recover(); if (c === REST) return rest(); if (c === 'KeyN') set('hour', (state.hour + 1) % 24); if (c === 'KeyG' && ui.choosing) launch(); if (c === 'Digit1') pick(0); if (c === 'Digit2') pick(1); if (c === 'KeyR') nextMode(); }
  // V: a tap takes the next one, held it opens the row to choose from, see play/pick.js. The ride goes on meanwhile. The drone is not in it: F, then G starts that.
  // Fingers and a controller have no such key, for them everything is as without it. Whoever leaves the page with V down has chosen nothing
  const choose = new Pick({ list: () => garage.fitting().filter((k) => k !== 'drone'), now: () => garage.now, next: () => go(undefined, true), take: (k) => go(k), show: (list, mark) => { ui.pick(garage, list, mark); cursor(!!list || !going()); } });
  function choosing(dt) { if (ui.trial || !playing || mapOpen || under > 0) return choose.drop(); choose.step(dt, input.keys.has(SWITCH.key)); if (choose.open) input.glance[0] = 0; }
  for (const n of ['blur', 'pagehide', 'visibilitychange', 'keyup']) addEventListener(n, (e) => { if (n !== 'keyup') takes(); else if (/^Meta/.test(e.code)) choose.drop(); });
  // Whatever takes over the controls comes through here first: a report, the map, a pause and its end, taking in the view, and a page that loses the focus. Nothing that was begun before
  // goes on behind it or after it: every finger, key and button that is down has to be let go and pressed again, so the drone only hovers. The table is in tests/takes.test.js.
  // Another way of getting around, and the water, end only what waits for a choice: the open row, G after F, and a drone about to take off. Who rides on with W goes on riding.
  // Behind a menu, the vehicles on a phone or a sheet of the settings the ride goes on too, so there only the buttons are let go as well. The drone hovers behind them
  let turn = 0; function forget() { turn++; choose.drop(); ui.unpick(); }
  function opens() { if (photo) return takes(); forget(); dispatchEvent(new Event('unpress')); }
  function takes() { forget(); dispatchEvent(new Event('letgo')); pad.drop(); photo?.drop(); }
  // the slower and the faster mode, on a vehicle or on foot
  function pick(i) { if (rider.walk) set('foot', Object.keys(FOOT)[i]); else set('mode', [30, 45][i]); }
  function nextMode() { pick(rider.walk ? +(state.foot === 'walk') : +(state.mode === 30)); }
  // the flight that ends in the saddle; any key or tap hurries it along
  let fly = null; const been = !!store.get('been', false), aloft = () => { if (state.motion !== 'off' && !playing) fly = new FlyIn(skyline, rider, { again: been }); };
  // Sound may only start with a tap, and a call, a locked phone or another app can stop it: any tap wakes it again
  for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, () => { if (state.sound && !paused && !sound.held && (playing || sound.c)) sound.wake(); }, { capture: true, passive: true });
  // Until somebody presses start, the camera visits places near by, see intro/tour.js. The settings of the player are left alone.
  let tour = null;
  function visit() { const f = own('shots.json'); if (f && !playing) Promise.all([f(), import('./intro/tour.js')]).then(([{ default: { shots } }, { Tour }]) => { if (!playing && !wanted) { tour = game.tour = new Tour(shots, rider, { still: state.motion === 'off' }); if (state.sound && state.music) ui.tune(tune); } }).catch((e) => console.error('places', e)); }
  function relight({ hour, day, weather, rainAmount } = state) { sky.hour = hour; sky.day = day; trees.on(day); sky.rain = weather === 'rain' ? rainAmount ?? 1 : 0; sky.cloud = weather === 'rain' ? 1 : weather === 'cloudy' ? .86 : .3; sky.fog = weather === 'fog' ? 1 : 0; sky.update(0, true); }
  let tuned = false; const tune = () => { tuned = !tuned; sound.set(tuned); if (tuned) { sound.music.wait = .6; sound.wake(); } return tuned; };      // quiet music for the title screen, once somebody asks for it: a browser stays silent before the first tap
  function home() { const was = tour?.shot; tour = game.tour = null; if (!was) return ui.fade(0); ui.cut(); city.look(null); relight(); }
  function wander(dt) { if (intro.on || fly?.on || ui.open) return; if (tour.step(dt, (x, y) => city.ready(x, y, 700) === 1)) { relight(tour.when); const { at } = tour.view; city.look([at[0], at[1], Math.max(0, at[2] - 60)]); } ui.fade(tour.dark); }
  // The lightest phones keep the coarse land, so its exposed edge must arrive even without the detailed harbour.
  room.then(() => Promise.all([import('./world/edge-bank.js'), spare ? undefined : own('across.json')?.()])).then(async ([{ edgeBank }, coast]) => {
    const bank = edgeBank(man, terrain, early, fs.land, coast?.default.area);
    await renderer.compileAsync(bank, camera, scene).catch(() => {}); scene.add(bank);
  }).catch((e) => console.error('edge bank', e));
  // the shore across the harbour in full, from the moment somebody plays; a city without such a file keeps its coarse land
  let shore = null; const across = () => shore ??= room.then(() => Promise.all([load(`${BASE}across.${EXT}`).catch(() => null), import('./world/across.js'), model('far-shore')?.(), loaded])).then(([d, m, more]) => d && m.across(d, { far: fs, trees, sky: skyline, sea: man.seaLevel, phone, more })).then(async (g) => { if (!g) return; await renderer.compileAsync(g, camera, scene).catch(() => {}); g.ready(); scene.add(g); }).catch((e) => console.error('shore', e));
  // the mountains with their true ridge lines, after the shore; they take the place of coarse land too
  let range = null; const peaks = () => range ??= Promise.all([load(`${BASE}mountains.${EXT}`).catch(() => null), import('./world/mountains.js'), loaded]).then(([d, m]) => d && m.mountains(d, { far: fs, sky: skyline, light: sky, phone })).then((r) => r?.ready()).catch((e) => console.error('mountains', e));
  // Can be pressed from the first second. If the city isn't there yet, the sheet steps aside for the drawing of it and a line that says what is still missing
  function start() {
    if (playing || wanted && (intro.covers || !arrived)) return; counted(); if (state.sound) { sound.set(true); sound.wake(); } landscape(); if (intro.covers || !arrived) { wanted = true; return ui.leave(true); }
    if (!spare) across().then(peaks); if (tour) home(); if (!fly || fly.on || state.motion === 'off') return begin(); if (city.ready(rider.x, rider.y, 1200) < .97) fly.hurry(); ui.leave(); canvas.focus?.(); fly.go();
  }
  addEventListener('pointerdown', () => { hands(); if (fly?.t > .02) fly.skip(); }, true); addEventListener('pointermove', () => { if (!pilot.on) pilot.idle = idle = 0; });
  let tap = null; addEventListener('pointerdown', (e) => { tap = quiet.on ? [e.clientX, e.clientY] : null; }, true); addEventListener('pointerup', (e) => { if (tap && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) < 12) quiet.end(); });      // a tap brings the controls back, a drag looks around
  // The drawing of the city stays up until the real one can take its place without a jump: enough of it is there and every
  // surface is ready to be drawn. Until then nothing is drawn underneath, which leaves the time to the loading.
  let since = 0, prepared = null, share = 0; const all = () => sites.share === 1 && (playing || city.ready(rider.x, rider.y, 1200) >= .97);
  // Lines that nobody picked may change, before the first picture and during the ride. Those of the photo mode don't
  const fewer = () => state.sharp && !picked.sharp && !best ? (lines) => { state.sharp = lines; } : null;
  // Which level and how sharp, tried in pictures that nobody sees: behind the curtain of the start, or all at once between two pictures of a pause
  function suit() { dpr = pace.settle(probe, () => { applyQuality(); step(.001); }, fewer()); resize(); draw(); }
  let had = 0; function shine() { if (arrived) way.set('light', .15 * (sites.share - had) / (1.001 - had) + .1 * city.ready(rider.x, rider.y, 1200) + .7 * Math.max(share, since && Math.min(.95, (performance.now() - since) / (until() - since)))); }      // when the time is up the city opens, so time counts too
  // What is far away may still come once the ride has begun, so nobody waits for it later than twelve seconds after the page was opened
  const enough = () => { const now = performance.now(), wait = now - since; return wait > 1300 && (now > 12000 || wait > (wanted || playing ? 2500 : 7000) || all()); }, until = () => Math.max(12000, since + 4000), over = () => performance.now() > until();
  function unveil() {
    if (fly || arrived) intro.look(camera); if (!arrived || since) return; since = performance.now(); if (soft) { dpr = .2; resize(); }      // the curtain hides what is prepared, so it may be as coarse as it likes; suit() finds the right size afterwards
    painted.catch(() => {}).then(() => import('./core/warm.js')).then((m) => { prepared = game.prepared = m.preparing({ renderer, scene, camera, draw, bare, ahead: spare ? 3 : undefined }); return prepared.first(enough, over, (k) => { share = k; shine(); }, () => wanted && together.on ? 1 + coming : 0); }).catch((e) => console.error('surfaces', e))
      .then(() => { draw(); return seen(); }).then(() => { suit(); way.set('light', 1); requestAnimationFrame(() => { intro.reveal(); ui.root.classList.remove('waits'); if (wanted) start(); else visit(); prepared?.rest(() => game.stop, () => !photo && (!playing || paused || mapOpen)); }); });
  }
  function begin() { fly = null; riding(); if (spare) { const [, soon, then] = AROUND[spare]; city.radius = Math.max(city.radius, soon); setTimeout(() => { city.radius = then; }, 60e3); } if (game.newer?.came) setTimeout(() => ui.hint('This is the new version of the city', 3000), 2500); if (city.failed) setTimeout(() => ui.hint('Part of the city did not arrive. Reload to get it.', 4500), 2500); if (recovered) setTimeout(() => ui.hint('Experimental settings are off because the game stopped.', 4500), 2500); else if (spare && cut(was)) setTimeout(() => ui.hint('Running lighter after the last stop. Settings changes that.', 4500), 2500); if (state.sound && apple() && !store.get('silent', false)) { store.set('silent', true); setTimeout(() => { if (playing && !paused) ui.hint(HUSHED, 3500); }, 15000); } store.set('been', true); playing = true; if (moved) setTimeout(() => ui.hint('Back on dry land', 3000)); ui.playing(true); document.activeElement?.blur?.(); if (state.sound) { sound.set(true); sound.start(); } canvas.focus?.(); if (flying()) { ui.card(cardOf()); return ui.hint(rider.fl.up ? 'Flying on from where you were' : `Back in the ${garage.label(garage.now).toLowerCase()}`, 3000); } if (input.touch && !pad.using) return learned ? undefined : ui.thumbs(); ui.hint(by(`Hold W to pedal, A and D to steer. ${eyes(state, 'look').replace(/.$/, '$& around, ')}Space jumps.`, '', 'Left stick goes and steers, right stick looks around, A jumps, Menu for the rest.'), 7000); if (pad.using && state.sound) setTimeout(() => { if (playing && ui.on.deaf()) ui.hint('For sound, tap the screen or press a key once', 6000); }, 7500); }
  // Everything stands still, in the air too, and only your head turns. The line of numbers says exactly where a picture was taken.
  const levelName = () => detail?.finish ? 'xultra' : quality;
  let ran = 0; const facts = (d = game.drone, r = d?.f || rider) => ({ street: streets.where(r.x, r.y)[0], hood: hood(r.x, r.y), time: clock(state.hour), weather: state.weather, by: garage.label(d ? 'drone' : garage.now), kmh: (d ? Math.hypot(...r.v) : r.v) * 3.6, fps: ran, level: levelName(), gull: game.seagull?.on && game.seagull, spot: `x ${r.x.toFixed(1)}  y ${r.y.toFixed(1)} · ${r.z.toFixed(1)} m high · heading ${Math.round(((90 - r.a * 57.29578) % 360 + 360) % 360)}° · ${levelName()}` });      // what the sheet of the pause says, and what goes along with a report
  // while everything stands still there is no sound, whatever is switched on or comes back meanwhile
  function silent() { return playing && (sound.held || paused && !photo?.live); }
  // The drone flies while the player stands paused below, so it has a pause of its own, and only pause(false) without one ends the flight
  const holds = (d, on, bare) => { if (!d || d.back || !on && d.flies) return false; if (on === d.flies) { takes(); d.halt(on); cursor(on); ui.panel(null); ui.shutAll(); if (on) ran = game.fps; ui.pause(on && !bare && facts()); } return true; };
  function pause(on, bare) { if (ui.trial) return on ? ui.trial.hold() : ui.trial.resume(); if (holds(game.drone, on, bare)) return; if (!playing || on === paused || !on && photo?.home()) return; takes(); quiet.end(); photo = photo?.end(); if (game.drone) { game.drone = null; garage.up = false; ui.card(null); ui.ways(garage); } paused = head.still = on; frozen = null; if (on) ran = game.fps; cursor(on); ui.panel(null); if (on) { if (mapOpen) showMap(false); note(); sound.c?.suspend(); } else if (state.sound) sound.c?.resume(); ui.pause(on && !bare && facts()); }
  // A note about what is wrong here, or could be better, with a picture of the view: ui/report.js. Everything stands still meanwhile, and then it is as it was before
  // From the moment it is asked for it has all keys, buttons and fingers, also while it loads, and gives them back once. Esc takes it back until then
  let tells = null; function report() {
    if (tells) return; takes(); const was = game.drone ? !game.drone.flies : paused, free = claim(ui.root), me = tells = { loads: true, back: () => { if (tells !== me) return; tells = null; free(); if (!was) pause(false); } }; if (!was) pause(true, true);
    import('./ui/report.js').then((m) => { if (tells !== me) return; me.loads = false; return m.report(game, me.back); }).catch((e) => { console.error('report', e); me.back(); });
  }
  // A new map has gone online under the running game: core/newer.js. A pause waits until it is over, and in the air it waits for the landing, unless the ground is empty.
  if (!/[?&]hold\b/.test(location.search)) import('./core/newer.js').then(({ Newer, renew }) => {
    const newer = game.newer = new Newer({ ...renew(note), news, lost, tell: (t, ms) => ui.hint(t, ms), now: () => [!arrived || document.hidden || !playing ? 'open' : paused || ui.trial || under > 0 ? 'never' : craft() && rider.fl?.up ? 'air' : Math.abs(rider.v) < 1 ? 'calm' : 'busy', city.bare(rider.x, rider.y, 300)] });
    setInterval(() => newer.step(1), 1000);
  }).catch((e) => console.error('newer', e));
  // what goes by the date, for a picture of another one
  function dated(day) { if (sky.day !== day) { sky.day = day; races(); } trees.on(day); course?.update(rider.x, rider.y); }
  // The camera floats a little way off while everything stands still, see play/photo.js
  let photo = null, frozen = null; function frame() { pause(true, true); import('./play/photo.js').then((m) => { if (paused) { photo ||= new m.Photo(game); starts?.update(0); } }); }
  // the drone takes off, see play/drone.js, or says why it can't. Not before the start is over: what grows and stands around the player is only fetched while no camera flies
  function launch(at = turn) { if (at !== turn) return; garage.flown = true; import('./play/drone.js').then(({ Drone }) => { if (at !== turn || !playing || paused || photo || mapOpen || under > 0) return; if (!grown || intro.on) return void setTimeout(launch, 300, at); const no = grounded(game) || Drone.empty(); if (no) return ui.hint(no, 3000); pause(true, true); photo = game.drone = new Drone(game); garage.up = garage.flown = true; garage.waits = () => !!Drone.empty(); ui.ways(garage); photo.tell(by, !store.get('flew', false)); store.set('flew', true); }); }
  // at: which race somebody starts at its line, see play/trial-starts.js. Otherwise it is chosen on the map
  async function timeTrial(panel, tools, at) {
    const here = () => at && !mapOpen && starts.here()?.key === at;
    const start = () => {
      if (!mapOpen && !here() || !playing || under > 0 || document.hidden || game.drone || photo) return false;
      if (mapOpen) showMap(false); if (paused) pause(false); if (paused) return false;
      takes(); hands(); quiet.end(); ui.shutAll(); note(); canvas.focus();
      return true;
    };
    const [m, data] = await Promise.all([import('./play/time-trial.js'), own('trials.json')()]);
    if (at ? here() : mapOpen && ui.p === panel) m.menu(game, data.default, { store, start, hold, tools, takes, cursor, at });
  }
  // to the start line of the race picked on the map, a few steps behind the arch
  async function lineUp() { const race = course?.now[0], s = race?.spots.find((s) => s[0] === 'start') || race?.spots[0]; if (!s) return;
    const x = s[2] - Math.cos(s[4]) * 14, y = s[3] - Math.sin(s[4]) * 14;
    if (state.distance && (!await extra.prepare(game, x, y) || race !== course.now[0])) return;
    showMap(false); travel(x, y); rider.a = s[4]; head.reset(s[4]); ui.hint(`${course.now[0].name}, ${course.now[0].km} km. Follow the arrows.`, 3600); }
  // to the start of the walk picked on the map, on foot
  async function setOut() { const w = map.walk, [[x, y], [u, v]] = w.p;
    if (state.distance && (!await extra.prepare(game, x, y) || w !== map.walk)) return;
    showMap(false); travel(x, y); if (!rider.walk) afoot(); rider.place(x, y); rider.good = [x, y, rider.a = Math.atan2(v - y, u - x), rider.z]; head.reset(rider.a); ui.hint(`${walks.label(w)}. The green line on the small map shows the way.`, 5000); }
  function showMap(on) { if (ui.trial) return ui.trial.hold(); mapOpen = on; if (on) { takes(); cursor(true); } ui.panel(null); ui.map(on, map, rider, async (x, y, b) => { if (state.distance && !await extra.prepare(game, x, y)) return; if (b) meetBoat(b); else travel(x, y); showMap(false); }); }
  // the flashlight on foot and the lamp of the bike or scooter: one key, and only after dark
  let torch = false, dark = false;
  function light() { if (flying()) return; if (!dark) return ui.hint('Your light is for after dark', 1800); if (rider.walk) torch = !torch; else set('lamp', !state.lamp); ui.hint(rider.walk ? torch ? 'Flashlight on' : 'Flashlight off' : state.lamp ? 'Lamp on' : 'Lamp off', 1200); }
  function nightfall() {
    const now = U.uNight.value > (dark ? .1 : .2); if (now === dark) return dark; dark = now; ui.dark(dark); if (!dark) torch = false;
    else if (playing && rider.walk && !moments.on && !quiet.on && !store.get('torch', false)) { store.set('torch', true); ui.hint(by('It is getting dark. Press L for a flashlight.', 'It is getting dark. The vehicle button has a flashlight.', 'It is getting dark. D-pad up is a flashlight.'), 5000); } return dark;
  }
  const chair = () => inBoat() ? 'wheel' : 'seat'; function seat() { if (!craft() && !inBoat()) return; chase.first = !chase.first; chase.reset(); set(chair(), chase.first); ui.hint((rider.spec.views || ['Pilot\'s seat', 'From behind'])[+!chase.first], 1600); }
  function travel(x, y, deck = true) { const n = deck && deckAt(rider, streets, x, y) || dry(rider, streets, x, y); if (!n) return; if (flying()) { garage.quit(); ui.ways(garage, true); ui.card(null); } rider.place(n.x, n.y, null, n.z); rider.a = n.a; rider.good = [n.x, n.y, n.a, rider.z]; planes.sync(); head.reset(n.a); ui.hint(streets.where(rider.x, rider.y)[0] || 'Here you are', 2200); }
  // off whatever you ride, for a place picked on the map: in a pause too, where the buttons and keys for it do nothing
  function afoot() { garage.quit(); garage.use('walk'); ui.ways(garage, true); ui.card(null); }
  // onto the dock where a boat waits, on foot and looking at it
  function meetBoat(b) { const { x, y, z } = garage.rides[b.kind].meet(b.dock); if (!rider.walk) afoot(); rider.place(x, y, [b.x, b.y], z); rider.good = [x, y, rider.a, z]; planes.sync(); head.reset(rider.a); ui.hint(`${b.name} boat dock`, 2200); }
  function recover() { if (flying()) { (rider.spec.rescue || rider.spec.free)(rider); dunk(rider.lost); } else travel(rider.x, rider.y, rider.z > terrain.ground(rider.x, rider.y) + 4); }   // from the water or a path below a bridge not up onto it
  // the next way of getting around, or the one named. In a pause it does nothing. asked: somebody pressed F, V or Y for it, so G may pick the drone from the row
  let shown = false;                                     // how to change the view of the boat, once
  function go(kind, asked) {
    if (paused || ui.trial) return; forget();
    if (kind === 'race' || !kind && ui.boards === 'race') { const s = starts.here(); if (s) return ui.aboard(null), void timeTrial(null, null, s.key).catch((e) => { console.error('race', e); ui.hint('Could not load the race. Try again', 3000); }); if (kind) return; }
    if (swim?.on) return under > 0 || swim.home();
    if ((rooms?.inside || rooms?.whole?.here) && rider.walk && kind !== 'walk') return ui.hint('Your ride waits outside', 2400);
    if (under > 0) return; if ((kind || garage.coming()) === 'drone') return launch(); const was = rider.walk, from = flying() && garage.now; if (!was && !from && kind === 'walk') rider.a += head.yawTo; const now = kind ? garage.use(kind) : garage.next(); planes.sync(); ui.aboard(null); if (now !== 'walk') set('ride', garage.land); chase.reset(); const bird = flying() && rider.spec.bird; if (from === now && bird) return ui.hint(bird.stay(), 2600); if (from === now) return ui.hint(rider.spec.stay(rider, by), 3600);
    head.yaw = head.yawTo = head.pitchTo = 0; if (was !== rider.walk) head.a = rider.a; input.lever = input.touch && !pad.using && craft() && !inHeli() ? .1 : null; if (flying() && !bird) chase.first = !!state[chair()]; ui.ways(garage, false, asked); ui.note(); ui.card(flying() ? cardOf() : null); if (bird) return ui.hint(bird.start(), 7000); if (now === 'motorboat' && !shown) { shown = true; setTimeout(() => inBoat() && ui.hint(by('C changes the view: from behind, or from the helm', 'The View button switches between behind and the helm', 'Press the right stick to change the view: from behind, or from the helm'), 5000), 6300); } if (flying()) return ui.hint(nose(by(...(rider.spec.hello || ['Hold W for the run, then the up arrow to take off', 'Push the lever up, then raise the nose', 'Hold RT for the run, then push the left stick up to take off']))), 6000); if (now === 'walk') ui.hint(by(`${FOOT[state.foot].label}ing. ${eyes(state, 'turn').replace(/.$/, '$& you, ')}R switches walk and run, Shift goes faster.`.replace('Runing', 'Running'), 'Push further to go faster', 'On foot. The further you push the left stick, the faster you go. RB sprints.'), 3600);
  }
  function hood(x, y) { let b = '', d = 1e9; for (const [n, a, c] of man.neighbourhoods) { const q = Math.hypot(a - x, c - y); if (q < d) { d = q; b = n; } } return b; }
  // Vehicles that stand in the city are things you come across. Once you have, their place is marked on your map.
  const known = new Set(store.get('known.' + man.id, []));
  function finds() {
    map.berths = []; for (const kind in rider.stalls) {
      const { home: b, left, all } = rider.stall(kind), { near = 60, title, text, at, mark } = garage.rides[kind]?.found || VEHICLES[kind].found || {}; if (!b) continue; const by = (p, m = near) => Math.hypot(p.x - rider.x, p.y - rider.y) < m, first = () => { if (known.has(kind)) return false; if (!flying()) { ui.note(title || `You found the ${garage.label(kind).toLowerCase()}`, text || 'Anyone can fly it. Its place is on your map now.', ''); } return !!known.add(kind); }, keep = () => store.set('known.' + man.id, [...known]);
      if (at) { const p = at(); if (!p) continue; if (by(p) && !known.has(kind)) { known.add(kind); keep(); } if (known.has(kind)) map.berths.push({ kind, mark, get x() { return p.x; }, get y() { return p.y; } }); continue; }      // it moves about: marked where it is now, also while a drone flies, and without a word
      if (!all) { if (!known.has(kind) && (by(b) || (kind === 'seaplane' && planes.near()))) { first(); keep(); } if (known.has(kind)) map.berths.push({ kind, ...b, ...left }); continue; }
      // one lies at every dock: each is marked on its own, some of them from the start
      for (const h of all) { const p = (h === b ? left : h.left) || h, id = `${kind} ${Math.round(h.x)} ${Math.round(h.y)}`; if (by(p) && !known.has(id)) { if (!first() && !h.open && !flying()) ui.hint('Another boat you can take. It\'s on your map now.', 2600); known.add(id); keep(); } if (h.open || known.has(id)) map.berths.push({ kind, dock: h, x: p.x, y: p.y, name: h.name || hood(h.x, h.y) }); }
    }
    if (flying() && rider.fl.up) return; man.finds.forEach((f, i) => { if (map.found.has(i) || Math.hypot(f[1] - rider.x, f[2] - rider.y) > (f[4] || 42)) return; map.found.add(i); store.set('found.' + man.id, [...map.found]); ui.note(f[0], f[3], `${map.found.size} of ${man.finds.length} places found`); });
  }

  const dir = new THREE.Vector3(), vel = new THREE.Vector3(); let bumped = false, slow = 0, titleT = 0, counter = null, frames = 0, fpsT = 0;
  function view(dt) {
    if (!playing) { titleT += dt; if (!fly) head.yawTo = .10 * Math.sin(titleT * .07); head.idle = 0; }
    head.update(dt, rider, { base: fov, dragging: input.holds, patient: input.mouse.lock, glance: playing && !mapOpen && state.arrows ? input.glance : undefined, alone: pilot.on, air: quiet.air }); if (fly?.update(dt, camera)) begin();
    if (ui.trial) ui.trial.view(camera);
    const v = !playing && tour?.view; if (v) { camera.position.set(v.at[0], v.at[2], -v.at[1]); camera.up.set(0, 1, 0); camera.lookAt(v.to[0], v.to[2], -v.to[1]); if (Math.abs(camera.fov - v.fov) > .001) { camera.fov = v.fov; camera.updateProjectionMatrix(); } }
  }
  // Off the edge and into the water: a splash, a short fade, then back on the nearest dry spot, facing inland.
  let under = 0, back2land = null;
  function dunk({ from, wet, ...to }) { forget(); back2land = to; if (!wet) { under = to.say ? .5 : .01; return; } under = 1.1; rider.v = rider.wx = rider.wy = 0; splash.at(...from); ripples.follow(from[0], from[1]); ripples.knock(from[0], from[1], .8, -4); ripples.churn(from[0], from[1], 1.4, .7); sound.splash?.(); input.rumble(.8); }
  function dive(dt) {
    rider.z -= dt * .5 * !back2land.say; under -= dt; ui.fade(under < .55 ? 1 : 0); if (under > 0) return;
    rider.place(back2land.x, back2land.y, null, back2land.z); rider.a = back2land.a; back2land.then?.(); head.reset(back2land.a); ui.fade(0); if (craft() && input.lever !== null) input.lever = .1; ui.hint(back2land.say || 'Back on dry land', 2200); chase.reset(); under = 0;
  }
  const snap = () => ui.trial || under > 0 ? null : capture(rider, garage, { hour: state.hour, day: state.day, weather: state.weather, playing });
  note = () => { noted = 0; const s = playing && snap(); if (s) store.set(AT, s); };
  function put() { const how = resume(rider, garage, streets, back); if (!how) { garage.quit(); rider.walk = false; rider.place(...man.spawn.xy, man.spawn.look); } head.reset(rider.a); chase.reset(); ui.ways(garage, true); return how; }
  rider.refuge = (x, y) => { const n = dry(rider, streets, x, y); return n && [n.x, n.y, n.a]; };
  // The people come once the city stands, so that they never hold up the start.
  function meet() { const f = own('people.json'); Promise.all([roads, f ? f() : { default: {} }, import('./world/passersby.js'), import('./world/figures.js')]).then(([net, { default: place }, { Passersby }]) => { sound.net = net; crowd = game.crowd = new Passersby(scene, { net, city, terrain, skyline, streets, place, man, renderer, camera, phone, canStreamPeople: () => playing && !spare && renderer.isWebGLRenderer }); count(); if (state.experimental) extra.weather(state, rider, crowd); seats.taken = (s) => crowd.people.list.filter((p) => p.key === s.key).map((p) => p.along); crowd.people.signal = (w) => net.mayWalk(w, U.uTime.value); }).catch((e) => console.error('people', e)); }
  // and so do the animals along the water, in cities that have a list of them
  let sealife; function wildlife() { const f = own('wildlife.json'); if (f) Promise.all([import('./world/sealife.js'), f()]).then(([{ SeaLife }, { default: place }]) => { sealife = game.sealife = new SeaLife(scene, { city, terrain, sky: skyline, sound }, place); sealife.reach = detail.reach; if (game.moments) sealife.starters = Object.assign(game.moments.starters, sealife.starters); }).catch((e) => console.error('sealife', e)); }
  let gardens, planted; const plants = () => planted ||= import('./world/gardens.js').then(({ Gardens }) => new Gardens(scene, { city, terrain, man, low: phone }).load(`${BASE}gardens.${EXT}`)).then((g) => { gardens = game.gardens = g; if (detail.factor > 1) extra.room(game, detail.factor); }).catch((e) => console.warn('gardens', e));      // hedges, fences and lanes
  let seawall, ponds, lawn, rubble, walled; const stones = () => walled ||= Promise.all([import('./world/undergrowth.js').then(({ Undergrowth }) => { undergrowth = game.undergrowth = new Undergrowth(scene, city, terrain); undergrowth.add(shrubs); }),
    import('./world/lawn.js').then(({ Lawn }) => { lawn = game.lawn = new Lawn(scene, city, terrain, phone); return own('flowers.json')?.().then((f) => lawn.plant(f.default)); }), import('./world/rubble.js').then(({ Rubble }) => { rubble = game.rubble = new Rubble(scene, city, terrain); }),
    import('./world/seawall.js').then(async ({ Seawall }) => { seawall = game.seawall = new Seawall(scene, await load(`${BASE}seawall.${EXT}`), { city, terrain }); }),
    import('./world/ponds.js').then(({ Ponds }) => { ponds = game.ponds = new Ponds(scene, man, { city, terrain }); })]).catch((e) => console.warn('seawall', e));
  let parks, fielded; const fields = () => fielded ||= import('./world/parks.js').then(({ Parks }) => new Parks(scene, { city, terrain, low: phone }).load(`${BASE}parks.json`)).then((p) => p.more(`${BASE}sites.json`)).then((p) => { parks = game.parks = p; }).catch((e) => console.warn('parks', e));      // courts, fields and playgrounds
  let rough, dirty; const dirt = () => dirty ||= Promise.all([import('./world/rough.js'), own('rough.json')?.()]).then(([{ Rough }, d]) => { if (d) rough = game.rough = new Rough(scene, { city, terrain, trees, phone }, d.default, own('rough-walls.json')); }).catch((e) => console.warn('rough', e));      // alleys and worn streets
  let trails, trod, walks = null; const paths = () => trod ||= import('./world/trails.js').then(async ({ Trails }) => { await stones(); const here = () => [camera.position.x, -camera.position.z, camera.position.y, detail.reach, sky.day], all = await gently(new Trails().growing(scene, await load(`${BASE}trails.${EXT}`), { terrain, trees, man, city, undergrowth, here, lifted: (floors) => rider.lifted(floors) })); trails = game.trails = all.stand(...here()); const m = await import('./play/walks.js'); walks = game.walks = new m.Walks(trails.walks, { hint: ui.hint.bind(ui), note: ui.note.bind(ui), chime: () => sound.chime() }); walks.label = m.label; }).catch((e) => console.warn('trails', e));      // forest trails and named walks
  // The city around you is there: check the place against docks, walls and landmarks, then go.
  let moved = false, coming = 0; function arrive() {
    if (city.failed && globalThis.loading?.afresh()) return; arrived = true; had = sites.share; way.set('streets', 1); if (!intro.on) way.set('light', 1); meet(); wildlife(); indoors(); if (HOLD) grow(); else if (together.on) { coming = 1; import('./world/soon.js').then((m) => m.soon(scene)).catch(() => {}).then(() => { coming = 0; }); } hatch(); pond(); const how = back ? put() : 'same'; if (!back && !stands(rider, rider.x, rider.y, rider.z)) refuge(rider, streets, rider.x, rider.y); if (flying()) garage.ride.pose(rider, 0); garage.settleAll();
    head.reset(rider.a); chase.reset(); moved = how === 'moved' && !flying(); if (!back) aloft(); if (wanted && !intro.covers) start();
  }
  let grown = false; function grow() { grown = true; roomy?.(); plants(); fields(); stones(); paths(); dirt(); lines(); }      // gardens, courts, the seawall and the walks, once the streets around are there
  // Where races begin. The races themselves come when somebody is about to start one.
  let starts = null; const lines = () => { const f = own('trial-starts.json'); if (f) Promise.all([import('./play/trial-starts.js'), f()]).then(([{ Starts }, { default: list }]) => {
    starts = game.starts = new Starts(game, list, { busy: () => !!(photo || ui.trial || under > 0 || moments.on || swim?.on || flying() || rooms?.inside || rooms?.whole?.here), warm: () => { Promise.all([import('./play/time-trial.js'), own('trials.json')()]).catch(() => {}); } }); moving.push((dt) => starts.update(dt));
  }).catch((e) => console.error('starts', e)); };
  // Being a gull, in cities that say where one waits. It comes when the flock and the streets are there.
  function hatch() { const f = own('gull.json'); if (f) Promise.all([import('./play/seagull.js'), f(), gulls.ready, roads]).then(([{ Seagull }, { default: place }]) => { const s = game.seagull = new Seagull(game, place, { by, store }); moving.push((dt, now) => s.update(dt, now)); }).catch((e) => console.error('gull', e)); }
  // Swimming. Until it is there, whoever falls in is put back on land
  let swim = null; const pond = () => import('./play/swim.js').then((m) => { swim = rider.swim = game.swim = new m.Swimming(game, { by, store, dunk, splash, dry: (x, y) => dry(rider, streets, x, y) }); moving.push((dt) => swim.update(dt, playing, !!photo)); }).catch((e) => console.error('swim', e));
  // Rooms to walk into: nothing of them is loaded before the city stands, and each one only when you come near.
  let rooms = null; const indoors = () => import('./world/rooms.js').then(({ Rooms }) => { rooms = game.rooms = new Rooms({ scene, camera, renderer, city, terrain, lamps, seats, sound, rider, man, crowd: () => crowd, hint: (...a) => ui.hint(...a), touch: () => input.touch }); moving.push((dt, w) => rooms.update(dt, w)); }).catch((e) => console.error('rooms', e));
  // Nobody starts before the landmarks around stand: they are the ground at many places. If some can't be had, the page is opened afresh, but only once,
  // because browsers may remember that a file was missing.
  sites.first.then((lost) => { const was = store.get('afresh', 0); store.set('afresh', lost.length && !was ? 1 : 0); if (store.get('afresh', 0)) location.reload(); else placed = true; });
  // what the co-pilot is doing, in a few words, and an invitation at the dock
  const nose = (t) => t && input.flip && craft() && !inHeli() ? t.replace('up arrow', 'down arrow').replace('push the left stick up', 'pull the left stick back').replace('left stick up', 'left stick back') : t;      // a hint that says how to raise the nose, with the controls inverted
  const TELL = { short: 'Not enough water ahead to land. Turn, or fly on a little.', ahead: 'Something is in the way: climb or turn', edge: 'End of the map, turning back', room: 'Turn to open water to take off', bump: 'Careful, that was close', slow: 'Too slow to fly: W, or nose down', lift: 'Fast enough: hold the up arrow to take off' }, TELL_THUMB = { slow: 'Too slow to fly: lever up, or nose down', lift: 'Fast enough: nose up with your thumb' }, TELL_PAD = { slow: 'Too slow to fly: RT, or nose down', lift: 'Fast enough: left stick up to take off' }; let told = 0, lastNote = '', beep = 0, soared = false;
  const PLANE_KEYS = [[['↑', '↓'], 'nose, much steeper with Space'], [['W', 'S'], 'throttle, stays where you leave it'], [['A', 'D'], 'turn'], [['Q', 'E'], 'steep turn, steepest with A or D'], [['←', '→'], 'look around'], [['Shift'], 'much faster'], [['C'], 'change the view'], [['V'], 'get out']], PLANE_THUMB = [[['Left thumb'], 'nose and turns'], [['Lever'], 'throttle, stays put'], [['Bold'], 'steep climb or dive'], [['Boost'], 'much faster']], PLANE_PAD = [[['Left stick'], 'nose and turns, steeper with A'], [['RT', 'LT'], 'throttle, stays where you leave it'], [['Right stick'], 'look around'], [['RB'], 'much faster'], [['press right stick'], 'change the view'], [['Y'], 'get out']];
  const cardOf = () => (rider.spec.bird ? rider.spec.bird.card() : by(...(rider.spec.card || [PLANE_KEYS, PLANE_THUMB, PLANE_PAD]))).map(([k, t]) => [k[0] === '←' ? [...(state.arrows ? k : []), 'Mouse'] : k, t]).filter(([k]) => k.length);
  let aground = false, hovered = false;
  function copilot(dt) {
    told -= dt; beep -= dt; if (inBoat() && rider.note === 'aground' && told <= 0) { told = 90; ui.hint(by('Aground, and here it stays. V gets you out, Backspace puts you back on the water.', 'Aground, and here it stays. The vehicle button gets you out.', 'Aground, and here it stays. Y gets you out.'), 5000); } if (!craft()) return; const n = rider.note; if (TELL[n] && (told <= 0 || n !== lastNote)) { told = 7; lastNote = n; ui.hint(nose(by(null, TELL_THUMB, TELL_PAD)?.[n] || TELL[n]), n === 'ahead' ? 1600 : 2600); } if (n === 'ahead' && beep <= 0) { beep = 1.1; sound.warn(); }
    if (inHeli()) { if (rider.fl.up && !hovered && rider.z - (rider.sky.water(rider.x, rider.y) ?? rider.t.ground(rider.x, rider.y)) > 9) { hovered = true; told = 6; ui.hint(by('Now the up arrow flies ahead, and the down arrow slows it. Let go and it drifts on.', 'Thumb up flies ahead, back slows down', 'Now push the left stick up to fly ahead, and pull it back to slow down'), 6500); } return; }
    if (rider.fl.ground !== aground) { aground = rider.fl.ground; if (aground) { told = 7; ui.hint(nose(by('On the ground. W moves you on, V gets out. From grass, Shift with the up arrow takes off.', 'Lever up to roll on. From grass, Boost and nose up take off.', 'On the ground. RT moves you on, Y gets out. From grass, RB with the left stick up takes off.')), 6000); } }
    if (rider.fl.up && !soared) { soared = true; if (told < 5) { told = 5; ui.hint(by('Let go and it flies level. To land, hold S low over open water.', 'Let go to fly level. To land, lever down low over open water.', 'Let go and it flies level. To land, hold LT low over open water.'), 6500); } }
  }
  function invite() { planes.sync(); const k = under > 0 || quiet.on ? null : garage.offer(); if (swim?.on) return ui.aboard(swim.deep && under <= 0 && !quiet.on ? 'land' : null, 'Back to land'); ui.aboard(k, k && (garage.rides[k].ask || `Board the ${garage.label(k).toLowerCase()}`), garage.coming() === k); }
  // what the sound needs to know: you, your ears, and the hour and weather
  const you = {}, ears = {}, gale = {}, air = { light: daylight(now_.year, state.day, place_), of: state.day };
  function hear(dt) {
    if (air.of !== state.day) { air.of = state.day; air.light = daylight(now_.year, state.day, place_); } air.hour = (tour?.when || state).hour; air.day = state.day; air.rain = sky.rain; air.wet = sky.wet; air.traffic = state.traffic; air.playing = playing; air.calm = playing ? flying() || quiet.on : tuned; air.wind = rider.wind.at(rider.x, rider.y, 2, gale).v;
    you.x = rider.x; you.y = rider.y; you.z = rider.z; you.v = rider.v; you.a = rider.a; you.walk = rider.walk; you.auto = pilot.on; you.fly = flying(); you.up = you.fly && rider.fl.up; you.air = rider.air || rider.swims; you.drive = rider.drive; you.dist = rider.dist; you.kind = garage.now; camera.getWorldDirection(dir); ears.x = camera.position.x; ears.y = -camera.position.z; ears.z = camera.position.y; ears.a = Math.atan2(-dir.z, dir.x); sound.update(dt, you, ears, air);
  }
  // Everything that is there, or drawn finely, only near the camera. All of it has some metres to spare, so while the game runs it looks round when the picture is on its way (see picture in
  // core/bits.js), but at once after a jump or another graphics setting, and for a photo on Ultra, whose woods end where they get dense: saved, it has to be what is on screen. The blades of grass stand only where one looks, they can't wait.
  const stood = new THREE.Vector3(1e9, 0, 0); let look_ = false, level_; function grass() { lawn?.update(camera, sky.day, QUALITY[quality].reach); }
  function around() { grass(); nearby(); }
  function nearby() { look_ = false; soon.moved(stood.distanceTo(camera.position)); stood.copy(camera.position); level_ = quality; const { x, y: up, z } = camera.position; trees.update(x, -z, up); undergrowth?.update(x, -z, up); beach?.update(x, -z, up, sky.day); rubble?.update(x, -z, up, detail.reach); porches?.update(x, -z, up); gardens?.update(x, -z, up, sky.day, detail.reach); parks?.update(x, -z, up, detail.reach); rough?.update(x, -z, up); seawall?.update(x, -z, up, detail.reach); ponds?.update(x, -z, up, detail.reach); trails?.update(x, -z, up, detail.reach, sky.day); scatter.update(x, -z, up); shops.update(x, -z, up, sky.hour); fleet.update(x, -z, up); marina?.update(x, -z, city); garage.rides.motorboat?.look(camera); garage.rides.seaplane?.look(camera); garage.rides.helicopter?.look(camera); }
  function step(dt) {
    trees.pausedStep = paused ? dt : 0;      // The camera can still travel while the world stands still.
    if (ui.trial?.paused) return;
    // Count the whole frame for the clock, even on a slow phone. Movement still takes at most a tenth of a second.
    if (playing && !mapOpen && !document.hidden) {
      if (!paused || game.drone?.flies) advanceClock(state, dt, now_.year);
      else if (photo?.live) photo.as(() => advanceClock(state, dt, now_.year));
    }
    dt = Math.min(.1, dt);
    if (!paused) return live(dt); input.read(dt, rider.walk, false); if (photo) photo.step(dt); else { view(dt); frozen?.step(dt); } if (photo?.live) return; camera.updateMatrixWorld(); U.uEye.value.copy(camera.position); flow(renderer, U.uTime.value, ripples, camera.position.x, -camera.position.z, water.fine);
  }
  // The city lives on for a moment. In the photo mode too, once somebody lets it play: then the player and the camera are left alone.
  function live(dt) {
    const me = photo?.me || rider, at = photo?.at || rider, away = me !== rider; U.uTime.value += dt; rider.wind.blow(dt, state.weather, U.uNight.value, { day: sky.day, hour: sky.hour, pick: state.windSpeed ?? state.wind, x: camera.position.x, y: -camera.position.z }); stir(rider.wind, dt); drift?.update(); if (tour && !playing) wander(dt); const now = tour?.when || state; sky.hour = now.hour; if (sky.day !== now.day) races(); sky.day = now.day; trees.on(now.day); const w = now.weather, tr = w === 'rain' ? now.rainAmount ?? 1 : 0, tc = w === 'rain' ? 1 : w === 'cloudy' ? .86 : .3, k = Math.min(1, dt * .6); sky.rain += (tr - sky.rain) * k; sky.cloud += (tc - sky.cloud) * k; if (Math.abs(tr - sky.rain) < .01) sky.rain = tr; const tf = w === 'fog' ? 1 : 0; sky.fog += (tf - sky.fog) * k; if (Math.abs(tf - sky.fog) < .01) sky.fog = tf;
    if (arrived && (calm += dt) > 5 && boots) store.set('boots.' + man.id, boots = 0); if (playing && !photo && (noted += dt) > 1) note();
    rider.wet = sky.wet; if (!photo) { input.read(dt, rider.walk, craft() && rider.fl); choosing(dt); } if (ui.trial) ui.trial.frame(last); else if (!photo && !rider.walk && (!flying() || inBoat())) hold(input, rider.v, state.mode); if (playing && !mapOpen && !photo && !ui.trial) { if (input.go || input.turn || input.pitch || input.glance[0] || input.glance[1] || input.fast || input.holds || input.stick || ui.open) hands(); else if (!quiet.on) { idle += dt; if (state.auto && !rider.spec.bird && state.motion !== 'off' && !moments.on && under <= 0 && !inBoat() && !swim?.on && !sound.music.playing && pilot.rest(dt)) { ui.pilot(true); input.lever = null; } } quiet.step(dt, input, rider); const free = !quiet.on && !ui.boards && !pilot.on && !flying() && !seats.on && !swim?.on, seat_ = free && seats.look(dt); ui.offer(free && (!!seat_ || (idle > OFFER && idle < 120)), !!seat_); const boost = input.fast && input.go > 0, gait = FOOT[state.foot]; rider.limit = boost ? inBoat() ? rider.spec.top : BOOST[state.mode] : state.mode; rider.pace = boost ? gait.boost : input.pace ?? gait.go; ui.mode(swim?.on ? swim.word : rider.walk ? boost ? gait.fast : gait.label : boost ? `Boost ${rider.limit}` : `Mode ${state.mode}`, boost); if (under > 0) dive(dt); else if (city.here(rider.x, rider.y, flying() ? rider.z : 0)) { if (pilot.on) { rider.limit = state.mode; if (pilot.drive(dt, input) === 'lost') travel(rider.x, rider.y); } if (seats.on) seats.step(dt); else rider.update(dt, input); if (rider.lost) dunk(rider.lost); } if (rider.landed) { sound.land?.(rider.landed); if (rider.landed > 1) input.rumble(rider.landed / 7); } const hits = rider.fl?.sprays; if (hits?.length) { let hard = 0; for (const [x, y, z, k, u, v] of hits) { garage.ride.wake?.burst(x, y, z, k, u, v); hard = Math.max(hard, k); } hits.length = 0; if (hard > .25) sound.splash?.(hard); } if (rider.bump > .35 && !bumped) input.rumble(rider.bump); bumped = rider.bump > .35; } for (const k of ['seaplane', 'helicopter', 'motorboat']) { const ride = garage.rides[k], mine = flying() && garage.last === k; if (!ride) continue; ride.view(mine && chase.seated); if (!mine) ride.rest(dt); } if (!rider.walk) garage.ride.pose(rider, dt); if (arrived) drive.update(dt, me, { level: state.traffic, hour: state.hour, aloft: away || craft() || (flying() && rider.fl.up), px: lamps.px, eye: away ? { x: camera.position.x, y: -camera.position.z } : me }); sound.traffic?.(drive.cars, U.uTime.value); garage.tidy(dt); if (!photo) { copilot(dt); view(dt); slow -= dt; } vel.set(Math.cos(rider.a) * rider.v, 0, -Math.sin(rider.a) * rider.v);
    if (arrived && !intro.on) globalThis.loading?.done();      // also while a camera floats, or the page would go on saying that it loads
    if (slow <= 0) { slow = .25; const share = ui.trial ? 0 : parkedShare(state.traffic, state.hour); if (share !== city.parked) { city.parked = share; city.news(); } city.update(rider.x, rider.y, vel.x, -vel.z, flying() ? rider.z : 0); if (playing && !ui.trial) { const aloft_ = flying() && rider.fl.up, on_ = aloft_ ? null : walks?.update(rider.x, rider.y, .25), trail_ = aloft_ ? '' : trails?.name(rider.x, rider.y); ui.where(aloft_ ? ['', ''] : on_ ? [on_[0], ''] : trail_ ? [trail_, ''] : streets.where(rider.x, rider.y), on_ ? on_[1] : hood(rider.x, rider.y)); finds(); if (starts && state.starts) map.berths.push(...starts.marks); starts?.invite(quiet.on) || invite(); } if (!arrived) { const p = city.ready(rider.x, rider.y, 260); way.set('streets', .3 * p + .69 * sites.near); if (p >= 1 && placed) arrive(); } if (arrived && !grown && (!intro.covers || city.ready(rider.x, rider.y, 1200) >= .97)) grow(); if (intro.covers) shine(); if (state.cycle) ui.tick?.(); lamps.update(lamps.px); course?.update(rider.x, rider.y); }
    camera.updateMatrixWorld(); grass(); if (after.running() && level_ === quality && !(photo && !photo.flies && quality === 'ultra') && stood.distanceTo(camera.position) < 8) look_ = true; else nearby(); sky.ground = terrain.ground(me.x, me.y); sky.update(dt); if (!photo) shade.update(sky.shadeDir); garage.ride.display(rider.walk ? 0 : rider.v * 3.6, rider.limit, U.uNight.value > .4, rider); if (playing && !photo) { ui.speed(Math.abs(rider.v) * 3.6); ui.height(craft() ? Math.max(0, rider.z - (rider.fl.wet ?? skyline.sea)) : null, inHeli() ? rider.fl.gas : craft() && rider.fl.up ? input.fast && !rider.fl.home ? 1.12 : rider.fl.gas : null); if (craft() && input.touch) ui.lever(rider.fl.up || inHeli() ? rider.fl.gas : input.lever ?? .1); if (!ui.trial) map.mini(ui.miniCv, rider.x, rider.y, rider.a); } hear(dt); sound.engine?.update(playing && craft(), rider.fl?.power, rider.v, !rider.fl?.up && !rider.fl?.ground && !rider.fl?.body, chase.seated, { shake: rider.fl?.up && !rider.fl.body ? rider.fl.shake : 0, gust: rider.fl?.up ? rider.fl.gust : 0, scrape: rider.fl?.up && !rider.fl.heli ? 0 : rider.scrape, heli: !!rider.fl?.heli, lift: rider.fl?.gas, hard: Math.abs(rider.lean), soft: rider.fl?.soft });
    camera.getWorldDirection(dir); U.uEye.value.copy(camera.position); const a = rider.a + rider.steer * .6, night = photo ? dark : nightfall(); if (photo); else if (rider.walk) { U.uBeam.value.set(camera.position.x - dir.z * .22, camera.position.y - .3, camera.position.z + dir.x * .22, torch ? 2.4 : 0); U.uBeamDir.value.copy(dir); U.uBeamDir.value.y -= .09; U.uBeamDir.value.normalize(); } else { U.uBeam.value.set(rider.x + Math.cos(a) * .9, rider.z + .9, -rider.y - Math.sin(a) * .9, night && !flying() && state.lamp ? 1 : 0); U.uBeamDir.value.set(Math.cos(a), -.10, -Math.sin(a)).normalize(); if (night && flying()) garage.ride.beam(rider, U.uBeam.value, U.uBeamDir.value); } sky.dome.position.set(0, 0, 0); const eye_ = { x: camera.position.x, y: -camera.position.z, z: camera.position.y, fx: dir.x, fy: -dir.z }, when_ = { hour: state.hour, month: dateOf(now_.year, state.day).month, rain: sky.rain }; if (arrived) gulls.update(dt, me, eye_, when_); sealife?.update(dt, me, eye_, when_); if (crowd) { { const p = crowd.people; p.geese ??= sealife?.life.geese; p.birds ??= sealife?.birds?.life; p.gulls = gulls.flock; if (sealife) sealife.people = p; } crowd.update(dt, me, camera, size[1] * dpr / (2 * Math.tan(camera.fov * Math.PI / 360)), { hour: state.hour, day: state.day, month: dateOf(now_.year, state.day).month, rain: sky.rain, sky: state.weather, level: state.people, cars: drive.cars, flying: away || flying() && !(inBoat() && rider.fl.load), words: state.words && playing && !photo && !mapOpen && !quiet.on }); drive.people = crowd.people.crossing; crowd.people.mine = seats.on?.s.key; crowd.hear(sound); crowd.stir(ripples, dt); } rain.update(vel); splash.update(dt); if (lens) lens.update(dt, vel, !!rooms?.inside || (flying() && chase.seated), playing && !photo && state.drops && quality !== 'low'); else if (lens === null && finish && playing && state.drops && quality !== 'low') { lens = 0; import('./world/lens.js').then((m) => { lens = game.lens = new m.Lens(renderer, camera, { finish, roof: rain.roof, sky, wind: rider.wind }); }).catch(() => {}); } if (spray) spray.update(dt, camera.position.x, -camera.position.z); else if (spray === null && rider.wind?.mean > 7.5) { spray = 0; import('./world/spray.js').then((m) => { spray = game.spray = new m.Spray(scene, skyline, rider.wind, (x, y) => city.sand(x, y)); }); } if (flying() || ripples.awake > 0) ripples.follow(rider.x, rider.y); ripples.update(dt); if (rider.wind) breeze(rider.wind.mean); flow(renderer, U.uTime.value, ripples, camera.position.x, -camera.position.z, water.fine); moments.update(dt, { playing, sound, day: sky.day, eye: camera.position, px: size[1] * dpr / (2 * Math.tan(camera.fov * Math.PI / 360)) }); for (const f of moving) f(dt, { day: sky.day, afloat: sealife?.boats, x: at.x, y: at.y, z: at.z, hour: sky.hour, night: U.uNight.value, wind: rider.wind.from, on: state.planes, playing, sound, ripples, lamps, sky: skyline, px: size[1] * dpr / (2 * Math.tan(camera.fov * Math.PI / 360)) }); fleet.sway(dt, skyline.wave, rider.wind); marina?.tie(fleet);
    glints.update(dt, camera); stow(renderer, 6e6);
  }
  // The canvas has as many dots as the screen, up to FULL, also when the city is drawn with fewer: world/finish.js fills the rest in.
  const FULL = 6.5e6;
  // A canvas that gets a new size is empty until something is drawn on it. So it gets its size here, right before the drawing, and nowhere else.
  const inSight = new Views(scene);
  // what the slight blur along the movement leaves sharp, see world/blur.js: the handlebars, a cabin around the eyes, or the whole vehicle where it is seen from outside
  const own_ = () => photo || !playing ? null : rider.walk ? swim?.on ? { held: .9 } : null : !flying() ? { held: 1.7 } : chase.seated && !rider.spec.bird ? { held: 4.5 } : { x: rider.x, y: rider.z + 1, z: -rider.y, r: rider.spec.bird ? 1 : (rider.spec.far?.[0] ?? 21) * .42 };
  let blur_ = null; if (finish) { soften = () => { if (finish.blur) finish.blur.on = state.blur; else if (state.blur) blur_ ??= loaded.then(() => import('./world/blur.js')).then((m) => { finish.blur = new m.Blur(finish, own_); finish.blur.on = state.blur; }).catch((e) => { blur_ = null; console.error('blur', e); }); }; soften(); }      // whoever leaves it off never loads it
  const bare = () => { lookOut(camera, null, city); if (finish) finish.draw(scene, camera); else renderer.render(scene, camera); };
  function draw() { if (!fits) { fits = true; const full = finish && TOUCH[quality]?.grow ? Math.max(dpr, Math.min(screenDots, QUALITY[quality].dpr, Math.sqrt(FULL / (size[0] * size[1])))) : dpr; if (finish) finish.share = dpr / full; const now = [full, ...size].join(); if (now !== canvas.shape) { canvas.shape = now; renderer.setPixelRatio(full); renderer.setSize(...size, false); } } lamps.pour(); renderer.info.reset(); inSight.update(camera); lookOut(camera, game.whole ? null : skyline, city); if (finish) finish.draw(scene, camera); else { renderer.render(scene, camera); if (!spare && !PLAIN) past.copy(camera); } if (lens) lens.draw(); }

  // how long one picture takes at this sharpness: asking for one of its dots waits until the graphics card is done with all of them
  const dot = new Uint8Array(4); function probe(at) { if (dpr !== at || !fits) { dpr = at; resize(); draw(); } const gl = renderer.getContext(), t = performance.now(); draw(); renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); return performance.now() - t; }

  // keep the frame rate steady: sharpness first, then the graphics level. Before drawing, because a new size wipes the picture
  // It also watches while the city around still loads: that takes half a minute, and it is what a first visit looks like.
  function govern(ms, own) { if (!arrived || intro.on) return; const less = playing && fewer(), r = pace.frame(ms, own, less && { fewer: less, now: performance.now() }); if (r === 'level') applyQuality(dpr); else if (r) { dpr = r; resize(); } }
  // how smoothly the ride runs, one anonymous word for each visit; a program that visits is no player. Not where nothing may be counted, then it isn't even loaded
  let smooth = null; if (counts() && !navigator.webdriver) loaded.then(() => import('./core/smooth.js')).then((m) => { smooth = new m.Smooth(ride); addEventListener('visibilitychange', () => { if (document.hidden) smooth.end(); }); addEventListener('pagehide', () => smooth.end()); }).catch(() => {});
  // the controller works in menus, on the map and in a pause too, so it is read here and not in step()
  function pads(dt) { pad.frame(dt, ui.steps.open()); ui.status?.(); input.mouse.keep(free()); hide(dt); }
  // shown at 30: has the card drawn the last picture by the tick in between? See Pace.between
  let sent = null; const gl = renderer.getContext(), ask = () => { const done = gl.getSyncParameter(sent, gl.SYNC_STATUS) === gl.SIGNALED; gl.deleteSync(sent); sent = null; return done; };
  let last = performance.now(), spent = 0, still = 0; function loop(now) { if (game.stop) return; requestAnimationFrame(loop); const ms = now - last, gap = intro.covers ? 100 : pace.gap(paused && (photo ? photo === game.drone && photo.rests : !frozen?.busy), playing && idle > 5 && !document.hasFocus());      // behind the drawing the time belongs to the loading
     if (ms < gap - 4) { if (sent && ms > 14) { const done = ask(); pace.between(done && ms < 20); } return; } if (sent) { ask(); pace.between(null); } last = now; pads(Math.min(.1, ms / 1000)); still = paused && !photo?.flies || mapOpen ? still + ms : 0; if (still > 700 && pace.wish) suit(); if (mapOpen) return; if (!paused || photo?.flies) govern(ms, spent + city.spent + after.ms); const t = performance.now(); let given = t; picture(() => { step(ms / 1000); spent = performance.now() - t; city.spent = 0; if (intro.on) unveil(); given = performance.now(); if (!intro.covers) { trees.within(camera.position.x, -camera.position.z, camera.position.y); draw(); } }, () => { if (look_) nearby(); }); if (state.fps) { counter ||= import('./ui/counter.js').then((m) => { if (state.fps && !counter?.gone) counter = new m.Counter(ui.root, gl); }) && {}; counter.frame?.(now, ms, performance.now() - t, given, gap > 30 && state.rate !== 30 ? 'slowed down on purpose' : ''); } if (pace.half && playing && !paused && (sent = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0))) gl.getSyncParameter(sent, gl.SYNC_STATUS); if (smooth && playing && arrived && !paused && !intro.on && !document.hidden) smooth.frame(ms, performance.now() - t, quality, pace.half); frames++; if (now - fpsT > 500) { game.fps = frames * 1000 / (now - fpsT); frames = 0; fpsT = now; if (counter) counter.more = `${(renderer.info.render.triangles / 1e6).toFixed(2)} M triangles, ${renderer.info.render.calls} calls, ${levelName()} ${dpr.toFixed(2)}x${way.took.light ? `, start ${Object.values(way.took).join(' / ')} s` : ''}${ending(was) ? `, last time: ${ending(was)}` : ''}`; } }
  ui.ways(garage, true); if (!back) aloft();
  // what the tools in tools/ build things with. Named one by one: three as a whole here would keep every unused part of it in the build, 160 KB
  const game = globalThis.game = { get detail() { return detail; }, meetBoat, lookOut, rain, plants, fields, stones, paths, dirt, finish, sound, THREE: { BoxGeometry: THREE.BoxGeometry, BufferAttribute: THREE.BufferAttribute, FloatType: THREE.FloatType, Mesh: THREE.Mesh, OrthographicCamera: THREE.OrthographicCamera, Scene: THREE.Scene, Vector3: THREE.Vector3, WebGLRenderTarget: THREE.WebGLRenderTarget }, renderer, scene, camera, city, rider, seats, sky, state, set, step, live, dated, finest, draw, travel, begin, pads, ui, streets, terrain, loaded, U, trees, scatter, drive, shops, fleet, marina, across, peaks, ripples, shade, lamps, moving, around, garage, get engine() { return sound.engine; }, get halted() { return paused ? facts() : null; }, get telling() { return !!tells; }, get looks() { return lookMost(); }, resize, map, head, get pilot() { return pilot; }, get course() { return course; }, pause, get fly() { return fly; }, input, pause, skyline, chase, gulls, get moments() { return moments; }, landmarks: { models, load: (name) => model(name)(), gone: (name) => state.away === name }, fps: 0, stop: false, loop: () => { game.stop = false; last = performance.now(); requestAnimationFrame(loop); } };
  garage.flies = () => !grounded(game); game.front = front; game.forget = forget; game.hood = hood; game.shown = inSight; game.way = way; game.sites = sites; game.pace = pace; game.spare = spare; game.glints = glints; game.drift = drift;
  hot?.snapshot?.(() => (playing && snap()) || back); addEventListener('pagehide', () => { note(); if (arrived) store.set('boots.' + man.id, 0); }); const heli = import('./play/hover.js'), sail = () => Promise.all([import('./play/boating.js'), own('boats.json')?.()]).then(([m, d]) => d && m.moorings({ scene, garage, rider, ripples, moving, sound, scatter }, d.default.berths)).catch((e) => console.error('boat', e)); if (back?.kind === 'helicopter') await heli; if (HOLD || ['seaplane', 'helicopter'].includes(back?.kind)) await hangar; game.boat = back?.kind === 'motorboat' ? await sail() : loaded.then(sail); if (back) { state.hour = back.hour ?? state.hour; state.weather = back.weather ?? state.weather; put(); ui.again(craft() ? 'Fly on' : 'Carry on'); }
  sky.hour = state.hour; sky.rain = state.weather === 'rain' ? state.rainAmount ?? 1 : 0; sky.cloud = state.weather === 'rain' ? 1 : state.weather === 'cloudy' ? .86 : .3; sky.fog = state.weather === 'fog' ? 1 : 0; sky.update(0, true); applyQuality(); addEventListener('visibilitychange', () => { last = performance.now(); if (document.hidden) { note(); sound.c?.suspend(); } else if (playing && state.sound && !silent()) sound.c?.resume(); }); if (!HOLD) game.loop();
}

main().catch((e) => {
  console.error(e); intro.reveal(0); if (!globalThis.loading) return;
  if (e.say) loading.fail(e.say, 0); else if (/webgl/i.test(String(e))) loading.fail('This browser could not start 3D graphics. Closing other tabs and restarting the browser often helps. If not, switch on hardware acceleration in its settings, or try a current version of Chrome, Safari, Edge or Firefox.'); else loading.fail('The city could not load. Check your connection and try again.', 2);
});
