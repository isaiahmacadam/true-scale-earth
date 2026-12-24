// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { Pace } from './core/steady.js';
import { watch } from './core/watch.js';
import * as THREE from 'three';
import { U } from './core/shared.js';
import { load, EXT } from './city/format.js';
import { Terrain } from './city/terrain.js';
import { City } from './world/city.js';
import { FlyIn } from './play/flyin.js';
import { intro } from './intro/intro.js';
import { Tour } from './intro/tour.js';
import { area, measure, landscape } from './ui/screen.js';
import { raceDay } from './life/races.js';
import { KEY as REST, OFFER, Quiet } from './play/quiet.js';
import { Seats } from './play/seats.js';
import { Autopilot } from './play/autopilot.js';
import { dateOf, dayOfYear, daylight, daysIn, local } from './life/calendar.js';
import { Passersby } from './world/passersby.js';
import { Gulls } from './world/gulls.js';
import { Sky } from './world/sky.js';
import { Finish, TOUCH } from './world/finish.js';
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
import { Helicopter } from './play/helicopter.js'; import { free } from './play/hover.js'; import { Garage } from './play/garage.js'; import { Planes } from './play/planes.js';
import { SWITCH, BOOST, FOOT, VIEW } from './settings.js';
import { Skyline } from './world/skyline.js';
import { Seaplane } from './play/seaplane.js';
import { Chase } from './play/chase.js';
import { Wind } from './world/wind.js';
import { Engine } from './play/engine.js';
import { rescue } from './play/flight.js';
import { parkedShare } from './life/day.js';
import { Rider } from './play/rider.js';
import { Streets } from './play/streets.js';
import { Input, hold } from './play/input.js'; import { Pad } from './play/pad.js';
import { Head } from './play/camera.js';
import { Sound } from './play/sound.js';
import { MUTED, apple } from './sound/unlock.js';
import { Around } from './sound/around.js';
import { capture, dry, latest, refuge, resume, stands } from './play/resume.js';
import { UI } from './ui/ui.js';
import { drawSurfaces } from './core/surfaces.js';
import { Splash } from './world/splash.js';
import { CityMap } from './ui/map.js';
import { Drive } from './world/drive.js';
import { Shops } from './world/shops.js';
import { Moments } from './play/moments.js';

const CITY = new URLSearchParams(location.search).get('city')?.replace(/[^a-z0-9-]/g, '') || 'vancouver', BASE = `./data/${CITY}/`;
const FILM = new URLSearchParams(location.search).has('film');       // only for making films: nothing is remembered, see intro/film.js
const store = FILM ? { get: (k, d) => d, set() {} } : { get(k, d) { try { return JSON.parse(localStorage.getItem('tsc.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('tsc.' + k, JSON.stringify(v)); } catch { /* private mode */ } } };
// How much is drawn on each level. `dots`: the millions of dots the picture starts with (core/steady.js finds the right number). Ultra has no such
// limit and starts with every dot of the screen. Somebody who wants to keep them all picks a fixed resolution (state.sharp). Auto picks `phone` by itself where even Low is too much.
const QUALITY = { phone: { dots: 1, far: 6000, dpr: 2, shadow: 1024, reach: .42, range: 90, rain: 1200, people: [2, 6, 30] }, low: { dots: 1.3, far: 8000, dpr: 2, shadow: 1024, reach: .53, range: 110, rain: 1800, people: [2, 8, 40] }, medium: { dots: 1.8, far: 17000, dpr: 2, shadow: 1536, reach: .8, range: 150, rain: 3600, people: [3, 13, 80] }, high: { dots: 2.2, far: 1e6, dpr: 2, shadow: 2048, reach: 1, range: 170, rain: 5200, people: [4, 18, 120] }, ultra: { far: 1e6, dpr: 4, shadow: 4096, reach: 1.5, range: 170, rain: 7000, people: [5, 26, 160] } };
const MIRROR = { phone: 0, low: 0, medium: 1, high: 1, ultra: 2 };      // how well glass and wet streets mirror the city, see core/glass.js

// How open the sky is, roof heights and tree heights, 2 m a cell. Sky and treetops come twice: at 4 m for the start, and at 2 m once the ride can begin.
// Small: 4 m a cell for a phone, which saves 32 MB of its graphics memory; the highest of four roofs counts, so that none gets lost.
function cityMaps({ sky, roof: roofs, tree, meta: { w: W, h: H, open: coarse, treecell = 2 } }, small) {
  const fine = small ? 2 : 1, side = 2 * fine, w = W / fine | 0, h = H / fine | 0, roof = small ? new Uint8Array(w * h) : roofs;
  if (small) for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) { const o = 2 * (j * W + i); roof[k] = Math.max(roofs[o], roofs[o + 1], roofs[o + W], roofs[o + W + 1]); }
  const d = new Uint8Array(w * h * 4), t = new THREE.DataTexture(d, w, h); t.magFilter = t.minFilter = THREE.LinearFilter; for (let k = 0; k < w * h; k++) d[k * 4 + 1] = roof[k];
  t.leaves = (v, cell) => { const s = cell / side, n = w / s | 0; for (let j = 0, k = 0; j < h; j++) for (let i = 0, o = (j / s | 0) * n; i < w; i++, k++) d[k * 4 + 2] = v[o + (i / s | 0)]; };
  t.open = (v, { w: n, full, cell }) => {               // each number is the change against its neighbours to the left and below
    for (let j = 0, k = 0; k < v.length; j++) for (let i = 0, run = 0; i < n; i++, k++) { run += v[k]; v[k] = run + (j ? v[k - n] : 0); }
    const s = cell / side; for (let j = 0, k = 0; j < h; j++) for (let i = 0, o = (j / s | 0) * n; i < w; i++, k++) d[k * 4] = v[o + (i / s | 0)] * 255 / full; t.needsUpdate = true;
  };
  const release = () => { t.onUpdate = () => { t.image = { data: null, width: w, height: h }; t.onUpdate = t.leaves = t.open = t.last = null; }; };
  t.leaves(tree, treecell); t.open(sky, coarse); if (small) release(); else t.last = (v, leaves, m) => { t.leaves(leaves, m.cell); t.open(v, m); release(); }; return t;      // from then on only the graphics card holds it
}

async function main() {
  const canvas = document.getElementById('view'), phone = matchMedia('(pointer: coarse)').matches, small = phone && Math.min(screen.width, screen.height) < 500; if (phone) document.body.classList.add('is-touch');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: phone, powerPreference: 'high-performance', reversedDepthBuffer: true }); renderer.toneMapping = THREE.AgXToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = false; const finish = phone ? null : new Finish(renderer);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(66, 1, .06, 90000);
  const place = await fetch('./places.json', { cache: 'no-cache' }).then((r) => r.json()).then((all) => all[CITY]).catch(() => null);
  if (place?.show === 'hidden') throw Object.assign(new Error('hidden'), { say: 'This place is being corrected. Please come back later.' });
  const man = await (await fetch(`${BASE}city.json`)).json(), halls = import.meta.glob('../cities/*/rooms.json')[`../cities/${man.id}/rooms.json`]; man.rooms = halls ? (await halls()).default.rooms : [];      // rooms to walk into, see world/rooms.js
  // the date and the clocks of the city, wherever the player is
  const place_ = man.where || { lat: 49.28, lon: -123.12, tz: 'America/Vancouver' }, now_ = local(Date.now(), place_.tz), today = dayOfYear(now_.year, now_.month, now_.date), dusk = daylight(now_.year, today, place_).set ?? 18;
  const state = { hour: Math.min(16.2, dusk - 1.6), cycle: false, weather: 'clear', mode: 30, foot: 'walk', traffic: 'light', people: 'light', words: true, planes: true, ride: 'bike', stick: 'up', quality: 'auto', sharp: 0, sound: true, volAll: .8, volRide: .8, volCity: .8, volNature: .8, music: true, tilt: false, fps: false, lamp: true, thumb: true, auto: !matchMedia('(prefers-reduced-motion: reduce)').matches, motion: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'off' : 'gentle', ...store.get('state', {}), day: today }; let playing = false, mapOpen = false;
  const ui = new UI(document.getElementById('ui'), man, { state, date: { year: now_.year, today, days: daysIn(now_.year), of: (d) => dateOf(now_.year, d), light: (d) => daylight(now_.year, d, place_) }, start: () => start(), map: (on) => showMap(on), pause: (on) => pause(on), panel: () => { cursor(true); }, bell: () => sound.bell(), jump: () => rider.jump(), extras: () => extras, go: (kind) => go(typeof kind === 'string' ? kind : undefined), chime: () => { sound.set(true); sound.start(); sound.wake(); sound.chime(); }, deaf: () => !(sound.alive ?? sound.c?.state === 'running'), mode: () => nextMode(), boost: (on) => { input.boost = on; }, hop: (on) => { input.hopping = on; }, lever: (v) => { input.lever = v ?? (inHeli() ? null : input.lever); }, look: (dx, dy) => look(dx, dy), recover: () => recover(), view: () => seat(), light: () => light(), rest: () => rest(), touching: () => input.touch, pad: () => pad.state(), lineUp: () => lineUp(), moments: () => moments, races: () => (course?.races || []).map((r) => [r.id, r.name, dateOf(now_.year, raceDay(now_.year, r))]), set });
  ui.progress(.08); const [terr, maps, st, far, fronts, docks] = await Promise.all([load(`${BASE}terrain.${EXT}`), load(`${BASE}maps.${EXT}`), load(`${BASE}streets.${EXT}`), load(`${BASE}far.${EXT}`), load(`${BASE}shops.${EXT}`).catch(() => null), load(`${BASE}marinas.${EXT}`).catch(() => null)]); if (docks) Object.assign(man, readBoats(docks));
  ui.progress(.3); const surf = drawSurfaces(renderer); U.uMaps.value = cityMaps(maps, small); U.uSurf.value = surf.color; U.uSurfN.value = surf.relief; U.uExt.value.set(...man.extent); if (man.warmLamps) U.uOldLamps.value.set(...man.warmLamps);
  const terrain = new Terrain(terr, man.extent), streets = new Streets(st), sky = new Sky(renderer, scene, { ...place_, year: now_.year, day: state.day, size: +new URLSearchParams(location.search).get('sky') || (phone ? 512 : 1024) }), shade = new Shade(renderer, terrain, man.extent), lamps = new Lamps(renderer, scene, man, terrain, small ? 5 : 3), trees = new Trees(renderer, scene), city = new City(scene, man, BASE, terrain.parts(), trees, fronts, renderer.getContext()), shops = new Shops(city); trees.city = city; city.terrain = terrain; terrain.step = (x, y) => city.step(x, y); terrain.pier = (x, y) => city.pier(x, y); terrain.shore = (x, y) => city.shore(x, y); city.onTile = (t) => lamps.addTile(t);
  const tones = new Tones(terrain, man.extent); city.onWalls = (d) => tones.add(d);
  trees.every = !!state.trees;
  // race courses: around their dates by themselves, and at any date when picked on the map
  let course = null; const races = () => { if (!course) return; course.set(now_.year, state.day, state.race); map.courses = course.now; };
  const drift = phone ? null : new Drift(scene), scatter = new Scatter(scene, city, terrain), fleet = new Fleet(scene, man), rain = new Rain(scene, renderer), splash = new Splash(scene), fs = farScene(far, man, (x, y) => terrain.ground(x, y)), water = waterMeshes(man), marina = docks && new Marina(scene, docks, man, terrain); if (marina) { lamps.add(marina.lights(), scene); city.addWalls(marina.walls(), 'marina', 2); } const early = standIn(man, city, terrain, fs.land.material); city.stand = early.userData.show; scene.add(fs.land, early, fs.blocks, ...water);
  for (const [x, y, z, r] of man.domes) import('./world/dome.js').then((m) => scene.add(m.dome(x, y, z, r)));
  for (const t of man.tents || []) import('./world/tent.js').then((m) => scene.add(m.tents(t)));
  const files = import.meta.glob('../cities/*/{models,private}/*.js'), model = (name) => files[`../cities/${man.id}/private/${name}.js`] || files[`../cities/${man.id}/models/${name}.js`],    // a private folder is never shared, see .gitignore
     models = {}, extras = [], laid = [], moving = [], shrubs = []; let ground = null, undergrowth;
  const loaded = Promise.all((man.models || []).map(async (name) => {
    const { build, optional } = await model(name)(), { Site } = await import('./world/site.js'), site = new Site(terrain); build(site); scene.add(models[name] = site.finish()); lamps.add(site.lamps, models[name]); if (optional) { extras.push([name, optional]); models[name].visible = state.away !== name; } city.addWalls(new Float32Array(site.walls), 'model', 0); city.addWalls(new Float32Array(site.rails), 'model', 2); city.addRoofs(new Float32Array(site.roofs), 'model'); city.plant(site.planted); undergrowth ? undergrowth.add(site.shrubs) : shrubs.push(...site.shrubs); for (const f of site.afloat) skyline.stamp(...f); if (site.planes.length) planes.add(site.planes, site.spare); for (const [kind, b] of site.berths) { rider.stall(kind).home = b; if (rider.walk || garage.last !== kind) garage.settle(kind); } if (site.tiles.length) { terrain.addLand(site.tiles); city.resettle(); laid.push(site.tiles); ground?.(site.tiles); } for (const f of site.floors) terrain.addFloor(f); sound.around.halls.push(...site.halls); moving.push(...site.moving);
  })).catch((e) => console.error('landmark', e));
  loaded.then(() => import('./world/later.js')).then(({ together }) => { const all = together(Object.keys(models).filter((n) => !extras.some(([e]) => e === n)).map((n) => models[n])); if (all) scene.add(all); }).catch((e) => console.error('streets', e));
  if (!small) loaded.then(() => load(`${BASE}sky.${EXT}`)).then((f) => U.uMaps.value.last(f.sky, f.tree, f.meta)).catch(() => {});
  loaded.then(() => fetch(`${BASE}races.json`)).then((r) => r.ok ? r.json() : { races: [] }).then(async (d) => { const { Course } = await import('./world/course.js'); course = new Course(scene, city, terrain, streets); course.races = d.races; races(); }).catch(() => {});
  let beach; const sands = import.meta.glob('../cities/*/beaches.json'); loaded.then(() => Promise.all([import('./world/beach.js'), load(`${BASE}beaches.${EXT}`), sands[`../cities/${man.id}/beaches.json`]?.()])).then(([{ Beach, beaches }, d, set]) => { const map = beaches(d); chart(map); game.beach = beach = new Beach(scene, city, terrain, map, scatter, set?.default); beach.reach = QUALITY[quality].reach; }).catch((e) => console.error('beach', e));
  const rider = new Rider(city, terrain), skyline = rider.sky = new Skyline(terrain, maps, man, far), plane = new Seaplane(scene), copter = new Helicopter(scene), garage = new Garage({ bike: new Bike(scene), scooter: new Scooter(scene), seaplane: plane, helicopter: copter }, rider, state.ride), sound = new Sound(), engine = new Engine(sound), map = new CityMap(man, streets), ripples = plane.wake.ripples = copter.wake.ripples = new Ripples(skyline), planes = new Planes(rider, plane); fill(skyline, ripples, man.water); rider.wind = new Wind(skyline); rider.wind.chart(); listen((w) => sound.wave?.(w)); skyline.wave = (x, y) => swell(x, y) + ripples.height(x, y); skyline.chop = (x, y) => sea.size * sea.rough * exposed(x, y); map.found = new Set(store.get('found.' + man.id, [])); rider.place(...man.spawn.xy, man.spawn.look); rider.limit = state.mode; ground = (t) => map.ground(t); laid.forEach(ground);
  const VOLUME = { volAll: 'all', volRide: 'ride', volCity: 'city', volNature: 'nature' }; for (const k in VOLUME) sound.setVolume(VOLUME[k], state[k]); sound.music.on = state.music; sound.around = new Around(sound, { city, terrain, skyline, streets, man, shift: man.seasonShift || 0 });
  const flying = () => !rider.walk && !!rider.spec.move, inHeli = () => flying() && garage.last === 'helicopter';       // in the seaplane or the helicopter, on the water or in the air
  const head = new Head(camera), look = (dx, dy) => { if (!playing || mapOpen) return; head.look(dx, dy, rider); if (input.touch) ui.thumbs(1); }; head.motion = state.motion; const chase = head.outside = new Chase(skyline); chase.first = !!state.seat;
  let learned = store.get('ridden', false);              // whether a left thumb has ever ridden here: until then its words stay
  const input = new Input(canvas, { key, look, stick: (s) => { ui.stick(playing ? s : null); if (s?.dy < -.3 && playing) { ui.thumbs(0); if (!learned) store.set('ridden', learned = true); } }, touch: () => ui.touch(), }); input.flip = state.stick === 'down'; input.thumb = state.thumb;
  // A controller, for as long as it is the last thing touched. Its buttons take the place of the keys and of the touch controls in every hint, see by()
  const pad = input.pad = new Pad({ key, look, menu: ui.steps, start: () => { if (!quiet.end() && playing) ui.steps.start(); }, awake: () => hands(), used: () => { ui.pad(true); if (!playing) return; if (flying()) return ui.card(cardOf()); ui.hint('Controller: left stick goes, right stick looks, A jumps, Y changes vehicle, Menu for the rest', 7000); }, gone: () => { ui.pad(false); if (playing) ui.hint('The controller is gone. Press a button on it to bring it back.', 5000); } }), by = (keys, thumbs, buttons) => pad.using ? buttons : input.touch ? thumbs : keys;
  pad.calm = state.motion === 'off'; const aside = () => { if (pad.using) { pad.using = false; ui.pad(false); ui.steps.go(null); } }; for (const n of ['keydown', 'touchstart', 'pointerdown']) addEventListener(n, aside, { capture: true, passive: true });
  const drive = new Drive(scene, city, terrain, scatter), roads = loaded.then(() => load(`${BASE}network.${EXT}`)).then((d) => { drive.start(d); fetch(`${BASE}wires.json`).then((r) => r.json()).then((w) => drive.hang(w)).catch(() => {}); return drive.net; }), pilot = new Autopilot(rider, man, () => roads); let paused = false, crowd = null;      // rides on alone when nobody is at the controls
  let porches = null; loaded.then(() => load(`${BASE}porches.${EXT}`)).then((d) => import('./world/porches.js').then((m) => { porches = game.porches = new m.Porches(city, terrain, d); applyQuality(); })).catch(() => {});      // front doors, stairs and dormers of houses
  const glints = new Glints(lamps, drive);
  // taking in the view: on foot, on a stopped vehicle, or in a plane that lies on the water
  let idle = 0; const gulls = new Gulls(scene, { city, terrain, sky: skyline }), seats = new Seats(rider, city, terrain), quiet = new Quiet((on) => { ui.quiet(on); if (!on) { seats.rise(); hands(); } }); sound.around.flock = gulls.flock;
  function rest() { if (quiet.on) return quiet.end(); if (!playing || paused || mapOpen || under > 0 || (flying() && (rider.fl.up || rider.v > 3))) return; hands(); ui.panel(null); ui.offer(false); const s = flying() || Math.abs(rider.v) > 3 ? null : seats.find(); if (s) { if (!rider.walk) go('walk'); seats.sit(s, state.motion === 'off'); } quiet.start(); cursor(false); }
  const moments = new Moments(scene, man.id, { state, set, year: now_.year, place: place_, at: () => [rider.x, rider.y], sea: man.seaLevel, hint: (t, ms) => ui.hint(t, ms) });
  function hands() { idle = 0; if (pilot.touch()) { ui.pilot(false); ui.hint('You have the controls', 1800); head.reset(rider.a); } }
  let quality, dpr = 1, screenDots;

  // a phone has few points and many pixels: at one pixel a point it would look coarse
  const pace = new Pace(QUALITY, { first: phone ? 'low' : 'high', floor: phone ? 1.2 : .9, most: phone ? 2 : 4, store });
  function applyQuality(at) {
    const { w, h } = measure(); dpr = pace.use(state.quality, w, h, screenDots = devicePixelRatio || 1, at, state.sharp); quality = pace.name; finish?.set(TOUCH[quality] || TOUCH.low); const q = QUALITY[quality], s = sky.sun.shadow; if (s.mapSize.x !== q.shadow) { s.mapSize.set(q.shadow, q.shadow); s.map?.dispose(); s.map = null; } if (porches) porches.reach = q.reach; trees.reach = scatter.reach = fleet.reach = drive.reach = shops.reach = q.reach; shops.at = [1e9, 0, 0]; fleet.at = [1e9, 0, 0]; if (marina) { marina.reach = q.reach; marina.at = [1e9, 0]; } trees.at = [1e9, 0]; scatter.at = [1e9, 0]; rain.m.geometry.instanceCount = q.rain; fs.most(q.far); crowd?.limit(q.people); if (sealife) sealife.reach = q.reach; resize();
    U.uLevel.value = MIRROR[quality];
  }
  let fov = 64, fits = false; const size = [0, 0];
  function resize() { const { w, h } = measure(); size[0] = w; size[1] = h; fits = false; camera.aspect = w / h; fov = w > h ? Math.min(64, 2 * Math.atan(1.19 * h / w) * 57.3) : 82;       // a very wide screen sees 100 degrees across, not more
     camera.fov = fov + head.fov; camera.updateProjectionMatrix(); lamps.update(lamps.px = h * dpr / (2 * Math.tan(fov * Math.PI / 360))); }
  addEventListener('resize', () => { if (screenDots !== (devicePixelRatio || 1)) applyQuality(); else { const was = size[0] * size[1]; resize(); const at = pace.view(size[0] * size[1] / was); if (at !== dpr) { dpr = at; resize(); } } if (paused) draw(); if (mapOpen) ui.redraw?.(); });

  function set(k, v) {
    state[k] = v; if (tour && (k === 'hour' || k === 'day' || k === 'weather' || k === 'motion')) home(); if (k === 'away') for (const [n] of extras) models[n].visible = n !== v; if (k === 'mode') { rider.limit = v; ui.mode(v); } if (k === 'motion') { head.motion = v; pad.calm = v === 'off'; } if (k === 'trees') { trees.every = v; city.redrawTrees(); } if (k === 'quality' || k === 'sharp') applyQuality(); if (k === 'music') sound.music.on = v; if (k === 'sound') { sound.set(v); if (v && playing) sound.start(); } if (VOLUME[k]) sound.setVolume(VOLUME[k], v); if (k === 'tilt') return input.enableTilt(v).then((ok) => { if (!ok && v) { state.tilt = false; ui.hint('This device did not allow motion access.'); return false; } });
    if (k === 'stick') input.flip = v === 'down'; if (k === 'thumb') input.thumb = v; if (k === 'sound') ui.noise(); if (k === 'fps' && !v) fpsEl?.remove(), fpsEl = null; if (k === 'day' || k === 'race') races(); const { tilt, day, race, ...keep } = state; store.set('state', keep);
  }
  const RIDE = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight']);
  const cursor = (on) => { canvas.style.cursor = on ? '' : 'none'; };         // the pointer is out of the way while riding by keyboard
  let mx = 0, my = 0; addEventListener('mousemove', (e) => { if (Math.hypot(e.screenX - mx, e.screenY - my) > 12) { mx = e.screenX; my = e.screenY; cursor(true); } });      // it comes back as soon as you reach for the mouse
  function key(c) { hands(); if (fly?.on) return fly.skip(); if (quiet.key(c)) return; if (paused) { if (c === 'KeyP' || c === 'Escape' || c === 'Enter' || c === 'Space' || c === 'Pad') pause(false); if (c === VIEW) seat(); return; } if (c === 'KeyP' && playing) return pause(true); if (playing && !mapOpen && RIDE.has(c)) { cursor(false); } if (c === 'Escape') cursor(true); if (!playing) { if ((c === 'Enter' || c === 'Pad') && !ui.go.disabled) start(); return; } if (c === 'KeyM') showMap(!mapOpen); if (c === 'Escape') { if (mapOpen) showMap(false); else if (ui.open) ui.panel(null); else pause(true); } if (mapOpen) return; if (c === 'Space' || c === 'Pad') rider.jump(); if (c === SWITCH.walk) go(rider.walk ? garage.last : 'walk'); if (c === SWITCH.key) go(); if (c === VIEW) seat(); if (c === 'KeyL') light(); if (c === 'KeyB') sound.bell(); if (c === 'Backspace') recover(); if (c === REST) return rest(); if (c === 'KeyN') set('hour', (state.hour + 1) % 24); if (c === 'Digit1') pick(0); if (c === 'Digit2') pick(1); if (c === 'KeyR') nextMode(); }
  // the slower and the faster mode, on a vehicle or on foot
  function pick(i) { if (rider.walk) set('foot', Object.keys(FOOT)[i]); else set('mode', [30, 45][i]); }
  function nextMode() { pick(rider.walk ? +(state.foot === 'walk') : +(state.mode === 30)); }
  // the flight that ends in the saddle; any key or tap hurries it along
  let fly = null; const been = !!store.get('been', false), aloft = () => { if (state.motion !== 'off' && !playing) fly = new FlyIn(skyline, rider, { again: been }); };
  // Sound may only start with a tap, and a call, a locked phone or another app can stop it: any tap wakes it again
  for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, () => { if (state.sound && !paused && (playing || sound.c)) sound.wake(); }, { capture: true, passive: true });
  // Until somebody presses start, the camera visits places near by, see intro/tour.js. The settings of the player are left alone.
  let tour = null; const lists = import.meta.glob('../cities/*/shots.json');
  function visit() { const f = lists[`../cities/${man.id}/shots.json`]; if (f && !playing) f().then(({ default: { shots } }) => { if (!playing && !wanted) { tour = game.tour = new Tour(shots, rider, { still: state.motion === 'off' }); if (state.sound && state.music) ui.tune(tune); } }).catch((e) => console.error('places', e)); }
  function relight({ hour, day, weather } = state) { sky.hour = hour; sky.day = day; trees.on(day); sky.rain = weather === 'rain' ? 1 : 0; sky.cloud = weather === 'rain' ? 1 : weather === 'cloudy' ? .86 : .3; sky.update(0, true); }
  let tuned = false; const tune = () => { tuned = !tuned; sound.set(tuned); if (tuned) { sound.music.wait = .6; sound.wake(); } return tuned; };      // quiet music for the title screen, once somebody asks for it: a browser stays silent before the first tap
  function home() { const was = tour?.shot; tour = game.tour = null; if (!was) return ui.fade(0); ui.cut(); city.look(null); relight(); }
  function wander(dt) { if (intro.on || fly?.on || ui.open) return; if (tour.step(dt, (x, y) => city.ready(x, y, 700) === 1)) { relight(tour.when); const { at } = tour.view; city.look([at[0], at[1], Math.max(0, at[2] - 60)]); } ui.fade(tour.dark); }
  // the shore across the harbour in full, from the moment somebody plays; a city without such a file keeps its coarse land
  let shore = null; const across = () => shore ??= Promise.all([load(`${BASE}across.${EXT}`).catch(() => null), import('./world/across.js'), model('far-shore')?.(), loaded]).then(([d, m, more]) => d && m.across(d, { far: fs, trees, sky: skyline, sea: man.seaLevel, phone, more })).then(async (g) => { if (!g) return; await renderer.compileAsync(g, camera, scene).catch(() => {}); g.ready(); scene.add(g); }).catch((e) => console.error('shore', e));
  function start() { across(); if (tour) home(); if (state.sound) { sound.set(true); sound.wake(); } landscape(); if (intro.covers) { wanted = true; return ui.leave(); } if (!fly || fly.on || state.motion === 'off') return begin(); if (city.ready(rider.x, rider.y, 1200) < .97) fly.hurry(); ui.leave(); canvas.focus?.(); fly.go(); }
  addEventListener('pointerdown', () => { hands(); if (fly?.t > .02) fly.skip(); }, true); addEventListener('pointermove', () => { if (!pilot.on) pilot.idle = idle = 0; });
  let tap = null; addEventListener('pointerdown', (e) => { tap = quiet.on ? [e.clientX, e.clientY] : null; }, true); addEventListener('pointerup', (e) => { if (tap && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) < 12) quiet.end(); });      // a tap brings the controls back, a drag looks around
  // The drawing of the city stays up until the real one can take its place without a jump: enough of it is there and every
  // surface is ready to be drawn. Until then nothing is drawn underneath, which leaves the time to the loading.
  let wanted = false, since = 0, unveiling = null;
  function unveil(now) {
    if (fly || arrived) intro.look(camera); if (!arrived || unveiling) return; since ||= now; const wait = now - since; if (wait < 1300 || (!playing && now < 12000 && wait < (wanted ? 2500 : 7000) && city.ready(rider.x, rider.y, 1200) < .97)) return;      // never later than twelve seconds after the page was opened, if the start itself is there
    unveiling = Promise.race([renderer.compileAsync(scene, camera), new Promise((go) => setTimeout(go, 2500))]).catch((e) => console.error('surfaces', e)).then(() => { draw(); dpr = pace.trial(probe); resize(); draw(); requestAnimationFrame(() => { intro.reveal(); if (wanted) start(); else visit(); }); });
  }
  function begin() { fly = null; if (state.sound && apple() && !store.get('silent', false)) { store.set('silent', true); setTimeout(() => { if (playing && !paused) ui.hint(MUTED, 9000); }, 15000); } store.set('been', true); playing = true; ui.playing(true); document.activeElement?.blur?.(); if (state.sound) { sound.set(true); sound.start(); } canvas.focus?.(); if (flying()) { ui.card(cardOf()); return ui.hint(rider.fl.up ? 'Flying on from where you were' : `Back in the ${garage.label(garage.now).toLowerCase()}`, 5000); } if (input.touch && !pad.using) return learned ? undefined : ui.thumbs(); ui.hint(by('Hold W to pedal, A and D to steer. Arrow keys look around, Space jumps.', '', 'Left stick goes and steers, right stick looks around, A jumps, Menu for the rest.'), 7000); if (pad.using && state.sound) setTimeout(() => { if (playing && ui.on.deaf()) ui.hint('For sound, tap the screen or press a key once', 6000); }, 7500); }
  // Everything stands still, in the air too, and only your head turns. The line of numbers says exactly where a picture was taken.
  function pause(on) { if (!playing || on === paused) return; quiet.end(); paused = head.still = on; cursor(on); ui.panel(null); if (on) { if (mapOpen) showMap(false); note(); sound.c?.suspend(); } else if (state.sound) sound.c?.resume(); ui.pause(on && [streets.where(rider.x, rider.y)[0], hood(rider.x, rider.y), `x ${rider.x.toFixed(1)}  y ${rider.y.toFixed(1)}`, `${rider.z.toFixed(1)} m high`, `heading ${Math.round(((90 - rider.a * 57.29578) % 360 + 360) % 360)}°`, `${String(Math.floor(state.hour)).padStart(2, '0')}:${String(Math.floor(state.hour % 1 * 60)).padStart(2, '0')}, ${state.weather}, ${quality}`].filter(Boolean)); }
  // to the start line of the race picked on the map, a few steps behind the arch
  function lineUp() { const s = course?.now[0]?.spots.find((s) => s[0] === 'start') || course.now[0]?.spots[0]; if (!s) return; showMap(false); travel(s[2] - Math.cos(s[4]) * 14, s[3] - Math.sin(s[4]) * 14); rider.a = s[4]; head.reset(s[4]); ui.hint(`${course.now[0].name}, ${course.now[0].km} km. Follow the arrows.`, 3600); }
  function showMap(on) { mapOpen = on; if (on) { cursor(true); } ui.panel(null); ui.map(on, map, rider, (x, y) => { travel(x, y); showMap(false); }); }
  // the flashlight on foot and the lamp of the bike or scooter: one key, and only after dark
  let torch = false, dark = false;
  function light() { if (flying()) return; if (!dark) return ui.hint('Your light is for after dark', 1800); if (rider.walk) torch = !torch; else set('lamp', !state.lamp); ui.hint(rider.walk ? torch ? 'Flashlight on' : 'Flashlight off' : state.lamp ? 'Lamp on' : 'Lamp off', 1200); }
  function nightfall() {
    const now = U.uNight.value > (dark ? .1 : .2); if (now === dark) return dark; dark = now; ui.dark(dark); if (!dark) torch = false;
    else if (playing && rider.walk && !moments.on && !quiet.on && !store.get('torch', false)) { store.set('torch', true); ui.hint(by('It is getting dark. Press L for a flashlight.', 'It is getting dark. The round vehicle button has a flashlight.', 'It is getting dark. D-pad up is a flashlight.'), 5000); } return dark;
  }
  function seat() { if (!flying()) return; chase.first = !chase.first; chase.reset(); set('seat', chase.first); ui.hint(chase.first ? 'Pilot\'s seat' : 'From behind', 1600); }
  function travel(x, y) { const n = dry(rider, streets, x, y); if (!n) return; if (flying()) { garage.quit(); ui.ways(garage, true); ui.card(null); } rider.place(n.x, n.y); rider.a = n.a; rider.good = [n.x, n.y, n.a, rider.z]; planes.sync(); head.reset(n.a); ui.hint(streets.where(rider.x, rider.y)[0] || 'Here you are', 2200); }
  function recover() { if (flying()) { inHeli() ? free(rider) : rescue(rider); dunk(rider.lost); } else travel(rider.x, rider.y); }
  // the next way of getting around, or the one named
  function go(kind) {
    if (rooms?.inside && rider.walk && kind !== 'walk') return ui.hint('Your ride waits outside', 2400);
    if (under > 0) return; const was = rider.walk, flew = flying(); if (!was) rider.a += head.yawTo * (kind === 'walk'); const now = kind ? garage.use(kind) : garage.next(); planes.sync(); ui.aboard(null); if (now !== 'walk') set('ride', garage.land); chase.reset(); if (flew && inHeli()) return ui.hint(rider.fl.up ? `Set it down first: ${by('hold S', 'pull the lever down', 'hold LT')}, on any flat spot` : rider.fl.wet === null ? 'No room to step out here' : 'Come closer to a dock or the shore to get out', 3600); if (flew && flying()) return ui.hint(rider.fl.up ? `Land first: slow down with ${by('S', 'the lever', 'LT')} over open water` : Math.abs(rider.v) > 4 ? `Slow down first: ${by('hold S', 'pull the lever down', 'hold LT')}` : 'Come closer to a dock or the shore to get out', 3600);
    head.yaw = head.yawTo = head.pitchTo = 0; if (was !== rider.walk) head.a = rider.a; input.lever = input.touch && !pad.using && flying() && !inHeli() ? .1 : null; ui.ways(garage); ui.q('.note').classList.add('off'); ui.card(flying() ? cardOf() : null); if (inHeli()) return ui.hint(by('Hold W to lift off. Let go of everything, and it hovers.', 'Push the lever up to lift off', 'Hold RT to lift off. Let go of everything, and it hovers.'), 6000); if (flying()) return ui.hint(by('Hold W for the run, then the up arrow to take off', 'Push the lever up, then raise the nose', 'Hold RT for the run, then push the left stick up to take off'), 6000); if (now === 'walk') ui.hint(by(`${FOOT[state.foot].label}ing. Arrow keys turn you, R switches walk and run, Shift goes faster.`.replace('Runing', 'Running'), 'On foot. The further you push, the faster you go.', 'On foot. The further you push the left stick, the faster you go. RB sprints.'), 3600);
  }
  function hood(x, y) { let b = '', d = 1e9; for (const [n, a, c] of man.neighbourhoods) { const q = Math.hypot(a - x, c - y); if (q < d) { d = q; b = n; } } return b; }
  // Vehicles that stand in the city are things you come across. Once you have, their place is marked on your map.
  const known = new Set(store.get('known.' + man.id, []));
  function finds() {
    map.berths = []; for (const kind in rider.stalls) {
      const { home: b, left } = rider.stall(kind); if (!b) continue; if (!known.has(kind) && (Math.hypot(b.x - rider.x, b.y - rider.y) < 60 || (kind === 'seaplane' && planes.near()))) { known.add(kind); store.set('known.' + man.id, [...known]); if (!flying()) { ui.note(`You found the ${garage.label(kind).toLowerCase()}`, 'Anyone can fly it. Its place is on your map now.', ''); sound.chime(); } } if (known.has(kind)) map.berths.push({ kind, ...b, ...left });
    }
    if (flying() && rider.fl.up) return; man.finds.forEach((f, i) => { if (map.found.has(i) || Math.hypot(f[1] - rider.x, f[2] - rider.y) > (f[4] || 42)) return; map.found.add(i); store.set('found.' + man.id, [...map.found]); ui.note(f[0], f[3], `${map.found.size} of ${man.finds.length} places found`); sound.chime(); });
  }

  const dir = new THREE.Vector3(), vel = new THREE.Vector3(); let bumped = false, slow = 0, titleT = 0, fpsEl = null, frames = 0, fpsT = 0;
  function view(dt) {
    if (!playing) { titleT += dt; if (!fly) head.yawTo = .10 * Math.sin(titleT * .07); head.idle = 0; }
    head.update(dt, rider, { base: fov, dragging: !!input.drag, glance: playing && !mapOpen ? input.glance : undefined }); if (fly?.update(dt, camera)) begin();
    const v = !playing && tour?.view; if (v) { camera.position.set(v.at[0], v.at[2], -v.at[1]); camera.up.set(0, 1, 0); camera.lookAt(v.to[0], v.to[2], -v.to[1]); if (Math.abs(camera.fov - v.fov) > .001) { camera.fov = v.fov; camera.updateProjectionMatrix(); } }
  }
  // Off the edge and into the water: a splash, a short fade, then back on the nearest dry spot, facing inland.
  let under = 0, back2land = null;
  function dunk({ from, wet, ...to }) { back2land = to; if (!wet) { under = to.say ? .5 : .01; return; } under = 1.1; rider.v = rider.wx = rider.wy = 0; splash.at(...from); ripples.follow(from[0], from[1]); ripples.knock(from[0], from[1], .8, -4); ripples.churn(from[0], from[1], 1.4, .7); sound.splash?.(); input.rumble(.8); }
  function dive(dt) {
    rider.z -= dt * .5 * !back2land.say; under -= dt; ui.fade(under < .55 ? 1 : 0); if (under > 0) return;
    rider.place(back2land.x, back2land.y, null, back2land.z); rider.a = back2land.a; head.reset(back2land.a); ui.fade(0); if (flying() && input.lever !== null) input.lever = .1; ui.hint(back2land.say || 'Back on dry land', 2200); chase.reset(); under = 0;
  }
  // Where you are is written down every second and whenever the page goes away, so that you can carry on after a reload. A place
  // that has stopped the game from starting twice in a row is given up, and you begin at the usual spot.
  const AT = 'at.' + man.id, hot = globalThis.claude?.hot; let noted = 0, calm = 0, placed = false, arrived = false, boots = store.get('boots.' + man.id, 0) + 1; store.set('boots.' + man.id, boots);
  const back = boots > 3 ? null : latest([hot?.data, store.get(AT, null)]), snap = () => under > 0 ? null : capture(rider, garage, { hour: state.hour, weather: state.weather, playing });
  function note() { noted = 0; const s = playing && snap(); if (s) store.set(AT, s); }
  const broke = watch(canvas, store, note);
  function put() { const how = resume(rider, garage, streets, back); if (!how) { garage.quit(); rider.walk = false; rider.place(...man.spawn.xy, man.spawn.look); } head.reset(rider.a); chase.reset(); ui.ways(garage, true); return how; }
  rider.refuge = (x, y) => { const n = dry(rider, streets, x, y); return n && [n.x, n.y, n.a]; };
  // The people come once the city stands, so that they never hold up the start.
  const folks = import.meta.glob('../cities/*/people.json'); function meet() { const f = folks[`../cities/${man.id}/people.json`]; Promise.all([roads, f ? f() : { default: {} }]).then(([net, { default: place }]) => { sound.net = net; crowd = game.crowd = new Passersby(scene, { net, city, terrain, skyline, streets, place, man }); crowd.limit(QUALITY[quality].people); seats.taken = (s) => crowd.people.list.filter((p) => p.key === s.key).map((p) => p.along); crowd.people.signal = (w) => net.mayWalk(w, U.uTime.value); }).catch((e) => console.error('people', e)); }
  // and so do the animals along the water, in cities that have a list of them
  const shores = import.meta.glob('../cities/*/wildlife.json'); let sealife; function wildlife() { const f = shores[`../cities/${man.id}/wildlife.json`]; if (f) Promise.all([import('./world/sealife.js'), f()]).then(([{ SeaLife }, { default: place }]) => { sealife = game.sealife = new SeaLife(scene, { city, terrain, sky: skyline, sound }, place); sealife.reach = QUALITY[quality].reach; if (game.moments) game.moments.starters.orcas = () => sealife.call('orcas'); }).catch((e) => console.error('sealife', e)); }
  let gardens, planted; const plants = () => planted ||= import('./world/gardens.js').then(({ Gardens }) => new Gardens(scene, { city, terrain, man, low: phone }).load(`${BASE}gardens.${EXT}`)).then((g) => { gardens = game.gardens = g; }).catch((e) => console.warn('gardens', e));      // hedges, fences and lanes
  let seawall, walled; const stones = () => walled ||= Promise.all([import('./world/undergrowth.js').then(({ Undergrowth }) => { undergrowth = game.undergrowth = new Undergrowth(scene, city, terrain); undergrowth.add(shrubs); }),
    import('./world/seawall.js').then(async ({ Seawall }) => { seawall = game.seawall = new Seawall(scene, await load(`${BASE}seawall.${EXT}`), { city, terrain }); })]).catch((e) => console.warn('seawall', e));
  let parks, fielded; const fields = () => fielded ||= import('./world/parks.js').then(({ Parks }) => new Parks(scene, { city, terrain, low: phone }).load(`${BASE}parks.json`)).then((p) => { parks = game.parks = p; }).catch((e) => console.warn('parks', e));      // courts, fields and playgrounds
  // The city around you is there: check the place against docks, walls and landmarks, then go. A reload in the middle of a ride carries on by itself.
  function arrive() {
    arrived = true; meet(); wildlife(); indoors(); plants(); fields(); stones(); const how = back ? put() : 'same'; if (!back && !stands(rider, rider.x, rider.y, rider.z)) refuge(rider, streets, rider.x, rider.y); if (flying()) garage.ride.pose(rider, 0); garage.settleAll();
    head.reset(rider.a); chase.reset(); if (back?.playing && Date.now() - back.when < 120e3 && document.hasFocus()) { begin(); if (how === 'moved' && !flying()) ui.hint('Back on dry land', 3000); } else if (!back) aloft();
  }
  // Rooms to walk into: nothing of them is loaded before the city stands, and each one only when you come near.
  let rooms = null; const indoors = () => import('./world/rooms.js').then(({ Rooms }) => { rooms = game.rooms = new Rooms({ scene, camera, renderer, city, terrain, lamps, seats, sound, rider, man, crowd: () => crowd, hint: (...a) => ui.hint(...a), touch: () => input.touch, files: import.meta.glob('../cities/*/rooms/*.js') }); moving.push((dt, w) => rooms.update(dt, w)); }).catch((e) => console.error('rooms', e));
  Promise.race([loaded, new Promise((go) => setTimeout(go, 12000))]).then(() => { placed = true; });
  // what the co-pilot is doing, in a few words, and an invitation at the dock
  const TELL = { short: 'Not enough water ahead to land. Turn, or fly on a little.', ahead: 'Something is in the way: climb or turn', edge: 'End of the map, turning back', room: 'Turn to open water to take off', bump: 'Careful, that was close', slow: 'Too slow to fly: W, or nose down', lift: 'Fast enough: hold the up arrow to take off' }, TELL_THUMB = { slow: 'Too slow to fly: lever up, or nose down', lift: 'Fast enough: nose up with your thumb' }, TELL_PAD = { slow: 'Too slow to fly: RT, or nose down', lift: 'Fast enough: left stick up to take off' }; let told = 0, lastNote = '', beep = 0, soared = false;
  const PLANE_KEYS = [[['↑', '↓'], 'nose up and down'], [['W', 'S'], 'throttle, stays where you leave it'], [['A', 'D'], 'turn'], [['Q', 'E'], 'steep turn, steepest with A or D'], [['←', '→'], 'look around'], [['Shift'], 'much faster'], [['C'], 'change the view'], [['V'], 'get out']], PLANE_THUMB = [[['Left thumb'], 'nose and turns'], [['Lever'], 'throttle, stays put'], [['Boost'], 'much faster']], PLANE_PAD = [[['Left stick'], 'nose and turns'], [['RT', 'LT'], 'throttle, stays where you leave it'], [['Right stick'], 'look around'], [['RB'], 'much faster'], [['press right stick'], 'change the view'], [['Y'], 'get out']];
  const HELI_KEYS = [[['W', 'S'], 'up and down, let go to hover'], [['↑', '↓'], 'fly ahead and back'], [['A', 'D'], 'turn'], [['Q', 'E'], 'bank and slide, steepest with A or D'], [['←', '→'], 'look around'], [['Shift'], 'much faster'], [['Space'], 'bolder turns and stops'], [['C'], 'change the view'], [['V'], 'get out, once it stands']], HELI_THUMB = [[['Left thumb'], 'fly ahead and back, turn'], [['Lever'], 'up and down, or hover'], [['Boost'], 'much faster'], [['Bold'], 'bolder turns and stops']],
    HELI_PAD = [[['RT', 'LT'], 'up and down, let go to hover'], [['Left stick'], 'fly ahead and back, turn'], [['LB', 'Left stick'], 'bank and slide'], [['Right stick'], 'look around'], [['RB'], 'much faster'], [['A'], 'bolder turns and stops'], [['press right stick'], 'change the view'], [['Y'], 'get out, once it stands']],
    cardOf = () => inHeli() ? by(HELI_KEYS, HELI_THUMB, HELI_PAD) : by(PLANE_KEYS, PLANE_THUMB, PLANE_PAD);
  let aground = false, hovered = false;
  function copilot(dt) {
    told -= dt; beep -= dt; if (!flying()) return; const n = rider.note; if (TELL[n] && (told <= 0 || n !== lastNote)) { told = 7; lastNote = n; ui.hint(by(null, TELL_THUMB, TELL_PAD)?.[n] || TELL[n], n === 'ahead' ? 1600 : 2600); } if (n === 'ahead' && beep <= 0) { beep = 1.1; sound.warn(); }
    if (inHeli()) { if (rider.fl.up && !hovered && rider.z - (rider.sky.water(rider.x, rider.y) ?? rider.t.ground(rider.x, rider.y)) > 9) { hovered = true; told = 6; ui.hint(by('Now the up arrow flies ahead, and the down arrow slows it. Let go and it drifts on.', 'Now push your thumb up to fly ahead, and pull it back to slow down', 'Now push the left stick up to fly ahead, and pull it back to slow down'), 6500); } return; }
    if (rider.fl.ground !== aground) { aground = rider.fl.ground; if (aground) { told = 7; ui.hint(by('On the ground. W moves you on, V gets out. From grass, Shift with the up arrow takes off.', 'On the ground. Push the lever up to move on. From grass, take off with Boost and the nose up.', 'On the ground. RT moves you on, Y gets out. From grass, RB with the left stick up takes off.'), 6000); } }
    if (rider.fl.up && !soared) { soared = true; if (told < 5) { told = 5; ui.hint(by('Let go and it flies level. To land, hold S low over open water.', 'Let go and it flies level. To land, pull the lever down low over open water.', 'Let go and it flies level. To land, hold LT low over open water.'), 6500); } }
  }
  function invite() { planes.sync(); const k = under > 0 || quiet.on ? null : garage.offer(); ui.aboard(k, k && `Board the ${garage.label(k).toLowerCase()}`); }
  // what the sound needs to know: you, your ears, and the hour and weather
  const you = {}, ears = {}, gale = {}, air = { light: daylight(now_.year, state.day, place_), of: state.day };
  function hear(dt) {
    if (air.of !== state.day) { air.of = state.day; air.light = daylight(now_.year, state.day, place_); } air.hour = (tour?.when || state).hour; air.day = state.day; air.rain = sky.rain; air.wet = sky.wet; air.traffic = state.traffic; air.playing = playing; air.calm = playing ? flying() || quiet.on : tuned; air.wind = rider.wind.at(rider.x, rider.y, 2, gale).v;
    you.x = rider.x; you.y = rider.y; you.z = rider.z; you.v = rider.v; you.walk = rider.walk; you.fly = flying(); you.up = you.fly && rider.fl.up; you.air = rider.air; you.drive = rider.drive; you.dist = rider.dist; you.kind = garage.now; camera.getWorldDirection(dir); ears.x = camera.position.x; ears.y = -camera.position.z; ears.z = camera.position.y; ears.a = Math.atan2(-dir.z, dir.x); sound.update(dt, you, ears, air);
  }
  function step(dt) {
    if (paused) { input.read(dt, rider.walk, false); view(dt); camera.updateMatrixWorld(); U.uEye.value.copy(camera.position); flow(renderer, U.uTime.value, ripples, camera.position.x, -camera.position.z, water.fine); return; }
    U.uTime.value += dt; rider.wind.blow(dt, state.weather, U.uNight.value); stir(rider.wind, dt); drift?.update(); if (state.cycle) { state.hour += dt / 60; if (state.hour >= 24) { state.hour -= 24; state.day = state.day % daysIn(now_.year) + 1; } } if (tour && !playing) wander(dt); const now = tour?.when || state; sky.hour = now.hour; if (sky.day !== now.day) races(); sky.day = now.day; trees.on(now.day); const w = now.weather, tr = w === 'rain' ? 1 : 0, tc = w === 'rain' ? 1 : w === 'cloudy' ? .86 : .3, k = Math.min(1, dt * .6); sky.rain += (tr - sky.rain) * k; sky.cloud += (tc - sky.cloud) * k; if (Math.abs(tr - sky.rain) < .01) sky.rain = tr;
    if (arrived && (calm += dt) > 5 && boots) store.set('boots.' + man.id, boots = 0); if (playing && (noted += dt) > 1) note();
    rider.wet = sky.wet; input.read(dt, rider.walk, flying() && rider.fl); if (!rider.walk && !flying()) hold(input, rider.v, state.mode); if (playing && !mapOpen) { if (input.go || input.turn || input.pitch || input.glance[0] || input.glance[1] || input.fast || input.drag || input.stick || ui.open) hands(); else if (!quiet.on) { idle += dt; if (state.auto && state.motion !== 'off' && !moments.on && under <= 0 && !sound.music.playing && pilot.rest(dt)) { ui.pilot(true); input.lever = null; } } quiet.step(dt, input, rider); const free = !quiet.on && !ui.boards && !pilot.on && !flying() && !seats.on, seat_ = free && seats.look(dt); ui.offer(free && (!!seat_ || (idle > OFFER && idle < 120)), !!seat_); const boost = input.fast && input.go > 0, gait = FOOT[state.foot]; rider.limit = boost ? BOOST[state.mode] : state.mode; rider.pace = boost ? gait.boost : input.pace ?? gait.go; ui.mode(rider.walk ? boost ? gait.fast : gait.label : boost ? `Boost ${rider.limit}` : `Mode ${state.mode}`, boost); if (under > 0) dive(dt); else if (city.here(rider.x, rider.y, flying() ? rider.z : 0)) { if (pilot.on) { rider.limit = state.mode; if (pilot.drive(dt, input) === 'lost') travel(rider.x, rider.y); } if (seats.on) seats.step(dt); else rider.update(dt, input); if (rider.lost) dunk(rider.lost); } if (rider.landed) { sound.land?.(rider.landed); if (rider.landed > 1) input.rumble(rider.landed / 7); } const hits = rider.fl?.sprays; if (hits?.length) { let hard = 0; for (const [x, y, z, k, u, v] of hits) { garage.ride.wake?.burst(x, y, z, k, u, v); hard = Math.max(hard, k); } hits.length = 0; if (hard > .25) sound.splash?.(hard); } if (rider.bump > .35 && !bumped) input.rumble(rider.bump); bumped = rider.bump > .35; } for (const k of ['seaplane', 'helicopter']) { const ride = garage.rides[k], mine = flying() && garage.last === k; ride.view(mine && chase.seated); if (!mine) ride.rest(dt); } if (!rider.walk) garage.ride.pose(rider, dt); if (arrived) drive.update(dt, rider, { level: state.traffic, hour: state.hour, aloft: flying(), px: lamps.px }); sound.traffic?.(drive.cars, U.uTime.value); garage.tidy(dt); copilot(dt); view(dt); vel.set(Math.cos(rider.a) * rider.v, 0, -Math.sin(rider.a) * rider.v);
    slow -= dt; if (slow <= 0) { slow = .25; const share = parkedShare(state.traffic, state.hour); if (share !== city.parked) { city.parked = share; city.version++; } city.update(rider.x, rider.y, vel.x, -vel.z, flying() ? rider.z : 0); if (playing) { ui.where(flying() && rider.fl.up ? ['', ''] : streets.where(rider.x, rider.y), hood(rider.x, rider.y)); finds(); invite(); } if (!arrived) { const p = city.ready(rider.x, rider.y, 260) * (placed ? 1 : .98); if (p >= 1) arrive(); ui.progress(.3 + .7 * p); } if (intro.covers) intro.progress(city.ready(rider.x, rider.y, 1200)); if (state.cycle) ui.tick?.(); lamps.update(lamps.px); course?.update(rider.x, rider.y); }
    camera.updateMatrixWorld(); { const { x, y: up, z } = camera.position; trees.update(x, -z, up); undergrowth?.update(x, -z, up); beach?.update(x, -z, up, sky.day); porches?.update(x, -z, up); gardens?.update(x, -z, up, sky.day, QUALITY[quality].reach); parks?.update(x, -z, up, QUALITY[quality].reach); seawall?.update(x, -z, up, QUALITY[quality].reach); scatter.update(x, -z, up); shops.update(x, -z, up, sky.hour); fleet.update(x, -z, up); marina?.update(x, -z, city); } sky.update(dt); shade.update(sky.shadeDir); garage.ride.display(rider.walk ? 0 : rider.v * 3.6, rider.limit, U.uNight.value > .4, rider); if (playing) { ui.speed(Math.abs(rider.v) * 3.6); ui.height(flying() ? Math.max(0, rider.z - (rider.fl.wet ?? skyline.sea)) : null, inHeli() ? rider.fl.gas : rider.fl?.up ? input.fast && !rider.fl.home ? 1.12 : rider.fl.gas : null); if (flying() && input.touch) ui.lever(rider.fl.up || inHeli() ? rider.fl.gas : input.lever ?? .1); map.mini(ui.miniCv, rider.x, rider.y, rider.a); } hear(dt); engine.update(playing && flying(), rider.fl?.power, rider.v, !rider.fl?.up && !rider.fl?.ground && !rider.fl?.body, chase.seated, { shake: rider.fl?.up && !rider.fl.body ? rider.fl.shake : 0, gust: rider.fl?.up ? rider.fl.gust : 0, scrape: rider.fl?.up && !rider.fl.heli ? 0 : rider.scrape, heli: !!rider.fl?.heli, lift: rider.fl?.gas, hard: Math.abs(rider.lean), soft: rider.fl?.soft });
    camera.getWorldDirection(dir); U.uEye.value.copy(camera.position); const a = rider.a + rider.steer * .6, night = nightfall(); if (rider.walk) { U.uBeam.value.set(camera.position.x - dir.z * .22, camera.position.y - .3, camera.position.z + dir.x * .22, torch ? 2.4 : 0); U.uBeamDir.value.copy(dir); U.uBeamDir.value.y -= .09; U.uBeamDir.value.normalize(); } else { U.uBeam.value.set(rider.x + Math.cos(a) * .9, rider.z + .9, -rider.y - Math.sin(a) * .9, night && !flying() && state.lamp ? 1 : 0); U.uBeamDir.value.set(Math.cos(a), -.10, -Math.sin(a)).normalize(); if (night && flying()) garage.ride.beam(rider, U.uBeam.value, U.uBeamDir.value); } sky.dome.position.set(0, 0, 0); if (arrived) gulls.update(dt, rider, { x: camera.position.x, y: -camera.position.z, z: camera.position.y }, { hour: state.hour, rain: sky.rain }); sealife?.update(dt, rider, { x: camera.position.x, y: -camera.position.z, z: camera.position.y, fx: dir.x, fy: -dir.z }, { hour: state.hour, month: dateOf(now_.year, state.day).month }); if (crowd) { crowd.update(dt, rider, camera, size[1] * dpr / (2 * Math.tan(camera.fov * Math.PI / 360)), { hour: state.hour, day: state.day, month: dateOf(now_.year, state.day).month, rain: sky.rain, sky: state.weather, level: state.people, cars: drive.cars, flying: flying(), words: state.words && playing && !mapOpen && !quiet.on }); drive.people = crowd.people.crossing; crowd.people.mine = seats.on?.s.key; crowd.hear(sound); crowd.stir(ripples, dt); } rain.update(vel); splash.update(dt); if (flying() || ripples.awake > 0) ripples.follow(rider.x, rider.y); ripples.update(dt); if (rider.wind) breeze(rider.wind.mean); flow(renderer, U.uTime.value, ripples, camera.position.x, -camera.position.z, water.fine); moments.update(dt, { playing, sound, px: size[1] * dpr / (2 * Math.tan(camera.fov * Math.PI / 360)) }); for (const f of moving) f(dt, { day: sky.day, afloat: sealife?.boats, x: rider.x, y: rider.y, z: rider.z, hour: sky.hour, night: U.uNight.value, wind: state.weather === 'rain' ? 'east' : 'west', on: state.planes, playing, sound, ripples, lamps, sky: skyline, px: size[1] * dpr / (2 * Math.tan(camera.fov * Math.PI / 360)) }); fleet.sway(dt, skyline.wave, rider.wind);
    tones.update(dt); glints.update(dt, camera);
  }
  // A canvas that gets a new size is empty until something is drawn on it. So it gets its size here, right before the drawing, and nowhere else.
  function draw() { if (!fits) { fits = true; renderer.setPixelRatio(dpr); renderer.setSize(...size, false); } renderer.info.reset(); if (finish) finish.draw(scene, camera); else renderer.render(scene, camera); }

  // how long one picture takes at this sharpness: asking for one of its dots waits until the graphics card is done with all of them
  const dot = new Uint8Array(4); function probe(at) { if (dpr !== at || !fits) { dpr = at; resize(); draw(); } const gl = renderer.getContext(), t = performance.now(); draw(); renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); return performance.now() - t; }

  // keep the frame rate steady: sharpness first, then the graphics level. Before drawing, because a new size wipes the picture
  // It also watches while the city around still loads: that takes half a minute, and it is what a first visit looks like.
  function govern(ms, own) { if (!arrived || intro.on) return; const r = pace.frame(ms, own); if (r === 'level') applyQuality(dpr); else if (r) { dpr = r; resize(); } }
  // the controller works in menus, on the map and in a pause too, so it is read here and not in step()
  function pads(dt) { pad.frame(dt, ui.steps.open()); ui.status?.(); }
  let last = performance.now(), spent = 0; function loop(now) { if (game.stop) return; requestAnimationFrame(loop); const ms = now - last, gap = pace.gap(paused, playing && idle > 5 && !document.hasFocus()); if (ms < gap - 4) return; last = now; pads(Math.min(.1, ms / 1000)); if (mapOpen) return; if (!paused) govern(ms, spent + city.spent); const t = performance.now(); step(Math.min(.1, ms / 1000)); spent = performance.now() - t; city.spent = 0; if (intro.on) unveil(now); if (!intro.covers) draw(); frames++; if (now - fpsT > 500) { game.fps = frames * 1000 / (now - fpsT); frames = 0; fpsT = now; if (state.fps) { fpsEl ||= ui.root.appendChild(Object.assign(document.createElement('div'), { style: 'position:absolute;left:50%;top:10px;transform:translateX(-50%);font:600 13px monospace;background:#0008;padding:4px 8px;border-radius:6px;pointer-events:none' })); fpsEl.textContent = `${game.fps.toFixed(0)} fps, ${(renderer.info.render.triangles / 1e6).toFixed(2)} M triangles, ${renderer.info.render.calls} calls, ${quality} ${dpr.toFixed(2)}x${gap ? ', slowed down on purpose' : ''}${broke ? `, last time: ${broke}` : ''}`; } } }
  ui.ways(garage, true); if (!back) aloft();
  // what the tools in tools/ build things with. Named one by one: three as a whole here would keep every unused part of it in the build, 160 KB
  const game = globalThis.game = { rain, plants, fields, stones, finish, sound, THREE: { BoxGeometry: THREE.BoxGeometry, BufferAttribute: THREE.BufferAttribute, FloatType: THREE.FloatType, Mesh: THREE.Mesh, OrthographicCamera: THREE.OrthographicCamera, Scene: THREE.Scene, Vector3: THREE.Vector3, WebGLRenderTarget: THREE.WebGLRenderTarget }, renderer, scene, camera, city, rider, sky, state, set, step, draw, travel, begin, pads, ui, streets, terrain, loaded, U, trees, scatter, drive, shops, fleet, marina, across, ripples, shade, garage, engine, resize, map, head, pilot, get course() { return course; }, pause, get fly() { return fly; }, input, pause, skyline, plane, copter, chase, gulls, moments, fps: 0, stop: false, loop: () => { game.stop = false; last = performance.now(); requestAnimationFrame(loop); } };
  game.glints = glints; game.drift = drift;
  hot?.snapshot?.(() => (playing && snap()) || back); addEventListener('pagehide', () => { note(); if (arrived) store.set('boots.' + man.id, 0); }); if (back) { state.hour = back.hour ?? state.hour; state.weather = back.weather ?? state.weather; put(); ui.again(rider.spec.again && !rider.walk ? 'Fly on' : 'Carry on'); }
  sky.rain = state.weather === 'rain' ? 1 : 0; sky.cloud = state.weather === 'rain' ? 1 : state.weather === 'cloudy' ? .86 : .3; sky.update(0, true); applyQuality(); addEventListener('visibilitychange', () => { last = performance.now(); if (document.hidden) { note(); sound.c?.suspend(); } else if (playing && state.sound) sound.c?.resume(); }); if (FILM) import('./intro/film.js').then((m) => { game.film = m.film(game); }); else if (!new URLSearchParams(location.search).has('hold')) game.loop();
}

main().catch((e) => { console.error(e); intro.reveal(0); const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;display:grid;place-items:center;text-align:center;padding:24px;font-size:17px;line-height:1.5;background:#fff;color:#14181b'; d.textContent = e.say || (/webgl/i.test(String(e)) ? 'This browser could not start 3D graphics. Try a current version of Chrome, Safari, Edge or Firefox with hardware acceleration on.' : 'The city could not load. Check your connection and reload the page.'); document.body.append(d); });
