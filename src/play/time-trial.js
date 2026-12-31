// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { signs, tint } from './trial-signs.js';
import { Trial, courses, records } from './trial.js';
import { VEHICLES } from './vehicles.js';
import { BOOST } from '../settings.js';
import { clock, choices } from '../ui/trials.js';

// Keep time of day, season and the player's input aids. These overrides live only in
// memory. The regular settings and resume writers stay out of a timed attempt.
const conditions = { weather: 'clear', cycle: false, wind: 'calm', windSpeed: null, traffic: 'none', people: 'none', planes: false, auto: false, fps: false };
export function prepare(game, vehicle, mode) {
  const { rider: r, city, garage, state, sky, trees, U } = game;
  game.seats?.stand();
  const save = (obj, names) => {
    const before = new Map(names.map(k => [k, obj[k]])), own = new Set(Object.keys(obj));
    return () => { for (const [k, v] of before) { if (own.has(k)) obj[k] = v; else delete obj[k]; } };
  };
  const settings = save(state, [...Object.keys(conditions), 'mode']), light = save(sky, ['rain', 'wet', 'fog', 'cloud']);
  const parked = city.parked, { tailwind } = r;
  Object.assign(state, conditions, { mode });
  Object.assign(sky, { rain: 0, wet: 0, fog: 0, cloud: .3 }); sky.update(0, true);
  trees.litter.any = false; trees.fell = null; U.uLitterAt.value.w &= ~1;
  city.parked = 0; city.news();
  garage.use(vehicle); r.spec = VEHICLES.bike; r.tailwind = null; r.wet = 0; r.obstacles = [];
  // The race is over: the city is as you had it before, and you ride on from where you are. Nobody
  // appears beside you. People and cars come in from afar, and the picture comes back from a short dark.
  return () => {
    settings(); light(); sky.update(0); trees.litter.on(state.day); trees.fell = null;
    city.parked = parked; city.news();
    r.spec = VEHICLES[vehicle]; r.tailwind = tailwind;
    game.crowd?.people.back(state.people, r); game.drive?.t?.back(state.traffic, r);
    if (state.motion !== 'off') game.ui.cut();
  };
}

function put({ rider: r, head, garage, ui, chase }, gate) {
  const { x, y, dx, dy } = gate;
  const wet = r.swims; r.walk = false; r.left = r.pitch = r.spin = r.sharp = r.slide = r.lean = r.bump = r.under = 0;
  r.lost = r.raft = null; r.place(x, y, [x + dx, y + dy]);
  r.good = [r.x, r.y, r.a, r.z]; head.reset(r.a); chase.reset();
  if (wet) { garage.show(garage.last); ui.ways(garage, true); }
}

// Keep the pressure supplied by the controls, including the analogue brake.
// Compute the thumb/trigger speed governor at the physics rate too.
export function roll(r, dt, input, hold, mode) {
  const go = input.go;
  hold(input, r.v, mode);
  r.limit = input.fast && input.go > 0 ? BOOST[mode] : mode;
  r.tailwind = null; r.update(dt, input); input.go = go;
}

export function menu(game, data, { store, start, hold, tools, takes, cursor, at }) {
  const { ui, rider, input, city, sound, state } = game, board = records(store, ui.man.id);
  const all = data.flatMap(d => courses(d).slice(0, d.offered));
  const version = ui.q('.news')?.firstChild?.textContent?.trim() || 'Test';
  const lastKey = 'lastTrial.' + ui.man.id;
  function open(last) {
    const reason = rider.spec.move || rider.swims || rider.lift || rider.air || game.rooms?.inside || game.rooms?.whole?.here || game.moments.on || game.drone;
    choices(ui, tools, { title: data[0].title, picked: store.get(lastKey), all, board, last, mode: state.mode, version, reason, pad: !!input.pad.g, race });
  }
  function race(course, vehicle, mode) {
    if (!start()) return;
    store.set(lastKey, course.key);
    const line = signs(game, course), hud = clock(ui);
    const restore = prepare(game, vehicle, mode);
    ui.ways(game.garage, true);
    const used = new Set(), events = new AbortController(), on = (name, f) => addEventListener(name, f, { signal: events.signal });
    const device = matchMedia('(pointer: coarse)').matches ? Math.min(screen.width, screen.height) < 500 ? 'phone' : 'tablet' : 'laptop';
    let trial, result, finish, slowing = 0, waiting, closePause, buzz = 0, lastReturn;
    on('pointermove', e => { if (!closePause && !result && trial?.ticks && e.pointerType === 'mouse' && (input.mouse.held || input.mouse.lock)) used.add('mouse'); });
    on('blur', freeze); on('pagehide', end); on('visibilitychange', () => { if (document.hidden) freeze(); });
    function end() {
      if (events.signal.aborted) return;
      events.abort(); takes(); trial.settle(reset);
      if (closePause) { closePause(); cursor(false); }
      sound.held = false; ui.trial = null; hud.close(); line.close(); restore();
      if (state.sound && !document.hidden) sound.c?.resume();
      if (result) {
        ui.on.map(true); ui.panel('races');
        ui.p.trialResult = now => { tools ??= now; open({ course, vehicle, mode, result }); };
      }
    }
    function begin() {
      trial = new Trial(course); used.clear(); waiting = null; lastReturn = null;
      reset(course.start); city.update(rider.x, rider.y, 0, 0, 0);
      hud.wait(false); ui.fade(game.state.motion !== 'off');
    }
    function resume(action) {
      if (document.hidden || !document.hasFocus() || !closePause) return;
      closePause?.(); closePause = null; sound.held = false; takes(); cursor(false);
      if (game.state.sound) sound.c?.resume();
      if (action === 'restart') return begin();
      if (action === 'back') trial.back(false);
      if (trial.go != null) countdown(performance.now());
    }
    function countdown(now) { trial.resume(now + 3000); trial.count = 3; }
    function freeze() {
      if (closePause || result) return;
      waiting = null; ui.fade(false);
      takes(); cursor(true); sound.held = true; sound.c?.suspend();
      closePause = hud.pause(resume, end, course.title);
    }
    function toggle() { if (closePause) resume(); else freeze(); }
    const reset = gate => put(game, course.place(gate));
    function rumble(weakMagnitude, strongMagnitude, duration) {
      if (!input.pad.using || game.state.motion === 'off') return;
      try { input.pad.g?.vibrationActuator?.playEffect?.('dual-rumble', { weakMagnitude, strongMagnitude, duration })?.catch?.(() => {}); } catch { /* no actuator */ }
    }
    const brake = { go: -1, turn: 0, brake: 1.1 };
    const advance = dt => roll(rider, dt, input, hold, mode);
    function frame(now) {
      if (closePause) return;
      if (result) {
        if (now - finish >= 1500) return end();
        for (const stop = Math.min(120, Math.floor((now - finish) * .12)); slowing < stop && rider.v > 0; slowing++) rider.update(1 / 120, brake);
        rider.v = Math.max(0, rider.v);
        return;
      }
      if (!city.here(rider.x, rider.y, 0)) {
        waiting ??= now;
        if (now - waiting > 1000) hud.wait(true, trial.go != null);
        return;
      }
      // Ground that comes late never costs time. After a wait that you noticed, count down as after a pause.
      if (trial.go != null && waiting != null) {
        if (now - waiting > 1000) countdown(now); else trial.go += now - waiting;
      }
      if (trial.go == null) { reset(course.start); ui.fade(false); }
      waiting = null;
      if (trial.go != null && now >= trial.go && (input.go || input.turn || input.hop || input.fast)) {
        if (input.pad.using) used.add('controller');
        if (input.keys.size) used.add('keyboard');
        if (input.stick || input.hopping || input.boost || input.tilt) used.add('touch');
      }
      if (trial.go == null || trial.count || trial.returning) rider.want = 0;
      trial.frame(now, rider, advance, reset);
      if (trial.done) {
        takes(); finish = now;
        result = board.finish(trial, { version, device, vehicle, mode, inputs: [...used] });
        hud.finish(trial.ms); return;
      }
      if (trial.returning && trial.returning !== lastReturn) {
        lastReturn = trial.returning; rider.v = 0; rumble(0, .4, 180);
      } else if (trial.danger >= .3 && now >= buzz) {
        rumble(.25 * trial.danger, 0, 150); buzz = now + 160;
      }
      ui.fade(trial.returning && game.state.motion !== 'off');
      line.update(trial); hud.update(trial, rider, tint(trial.danger), boardTime);
    }
    const boardTime = board.best(course, vehicle, mode);
    ui.trial = {
      get trial() { return trial; }, get paused() { return !!closePause; },
      pause: toggle, hold: freeze, resume, frame, view: camera => line.view(camera, trial),
      key(c) {
        if (['Escape', 'KeyP', 'KeyM'].includes(c)) toggle();
        else if (!closePause && !result && !trial.count && ['Space', 'Pad'].includes(c)) rider.jump();
      },
    };
    begin();
  }
  if (at) race(all.find(c => c.key === at), game.garage.now, state.mode); else open();
}
