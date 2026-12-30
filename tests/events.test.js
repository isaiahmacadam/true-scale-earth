// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Community events (life/events.js), played without a screen: each city's list can be read, an event comes by luck on its own days,
// everybody stays on dry land and off the roads, steps aside for you, and nobody jumps.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js';
import { around, man } from './world.js';
import { Network } from '../src/life/network.js';
import { People } from '../src/life/people.js';
import { Footwork } from '../src/life/footwork.js';
import { Chatter, answers } from '../src/life/chatter.js';
import { Events, KIND, SHIRTS, Way, dayFor, happens, luck } from '../src/life/events.js';
import { dayOfYear, daysIn } from '../src/life/calendar.js';

const root = new URL('../', import.meta.url), json = (f) => JSON.parse(readFileSync(new URL(f, root))), read = (name) => { const b = gunzipSync(readFileSync(new URL(`public/data/vancouver/${name}.bin`, root))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const place = json('cities/vancouver/people.json'), list = json('cities/vancouver/events.json').events, LINES = json('cities/vancouver/lines.json'), net = new Network(read('network')), YEAR = 2027, { hypot, max, min, abs, floor } = Math;
const visit = async (event, spot, { off = 12, reach = 170, max: most = 30, hour = event.hours[0][0] + .5, rain = 0, temp = 18, ahead = 0 } = {}) => {
  const [x, y] = spot.at, W = await around({ x, y }, [], reach); W.city.near = () => [...W.city.tiles.values()]; for (const w of net.walks) w.done = w.ok = false; const P = new People({ net, city: W.city, terrain: W.T, skyline: W.sky, streets: W.streets, place: { ...place, scenes: [] }, man, seed: 7 }); P.feet = new Footwork(P); P.set('light'); P.max = most;
  const E = P.scenes.events = new Events(P.scenes, { events: [{ ...event, places: [{ ...spot }] }] }, YEAR); let day = 1; while (day <= daysIn(YEAR) && !happens(event, spot, YEAR, { day, hour, rain, temp })) day++; assert.ok(day <= daysIn(YEAR), `${event.name} never happens at ${spot.name}`);
  const you = { x: x + off, y, z: W.T.surface(x + off, y, W.T.ground(x + off, y) + 1), a: 0, look: 0, v: 0, walk: true, high: 0 }, now = { hour, day, rain, temp }; return { ...W, P, E, you, now, step: (n = 1) => { for (let i = 0; i < n; i++) P.update(1 / 30, you, now); } };
};
const each = (what, f) => Promise.all([]).then(async () => { for (const e of list) if (e.what === what) for (const s of e.places) await f(e, s); });

test('every city lists its events in a way that the game can read', () => {
  for (const c of readdirSync(new URL('cities/', root))) { if (!existsSync(new URL(`cities/${c}/events.json`, root))) continue;
    for (const e of json(`cities/${c}/events.json`).events) {
      assert.ok(KIND[e.what], `${c}: unknown kind ${e.what}`); assert.ok(e.name && e.source, `${c}: ${e.name} needs a name and a source`); for (const p of e.places) for (const [a, b] of p.hours || e.hours) assert.ok(a >= 0 && a < b && b <= 24, e.name); assert.ok((e.chance ?? 1) > 0 && (e.chance ?? 1) <= 1); assert.ok(e.people[0] >= 3 && e.people[0] <= e.people[1] && e.people[1] <= 24, `${e.name}: 3 to 24 people`);
      assert.ok(!e.weekdays || e.weekdays.every((d) => d >= 0 && d < 7)); assert.ok(e.places.length && e.places.every((p) => p.name && p.at.length === 2 && p.at.every(Number.isFinite)), e.name); for (const l of [e.lines, e.behind, e.lost, e.watching].flat().flatMap((q) => q?.say ? [q.say, ...answers(q)] : [q])) if (l) assert.ok(l.length < 70, `too long to read in passing: ${l}`);
    } }
});
test('an event comes by luck, but the same for everybody that day, and only on its days', () => {
  const run = list[0], days = Array.from({ length: 365 }, (_, i) => i + 1), at = run.places[0], on = days.filter((d) => dayFor(run, YEAR, d)), yes = on.filter((day) => happens(run, at, YEAR, { day, hour: 18 })); assert.ok(on.length > 100 && on.length < 108); assert.ok(yes.length > on.length * .5 && yes.length < on.length * .9, `${yes.length} of ${on.length}`);
  assert.equal(luck('a'), luck('a')); assert.ok(!yes.some((day) => happens(run, at, YEAR, { day, hour: 12 }))); const swim = list.find((e) => e.what === 'swim'); assert.deepEqual(days.filter((d) => dayFor(swim, YEAR, d)), [1]);
  const wrap = { season: [[11, 1], [2, 28]] }; assert.ok(dayFor(wrap, YEAR, dayOfYear(YEAR, 12, 24)) && dayFor(wrap, YEAR, 40) && !dayFor(wrap, YEAR, 150));
});
test('the run club runs past in a loose pack, off the roads and round you, with somebody always a bit behind', async () => {
  for (const [most, least] of [[30, 10], [120, 17]]) await each('run', async (e, spot) => {
    if (e.town) return; const { P, E, you, step, city, sky, T } = await visit(e, spot, { off: 0, max: most }); step(45); const s = E.on, at = `${e.name}, ${spot.name}`; assert.ok(s, `${at}: nobody runs`); assert.ok(s.cast.length >= least && s.cast.length <= e.people[1], `${at}: ${s.cast.length} runners`); const tail = s.cast.at(-1), last = new Map(); let jump = 0, near = 99, sink = 0, lag = [99, 0], road = 0, n = 0, closest = 99, crowd = 0;
    for (let i = 0; i < 30 * 150 && E.on === s; i++) {
      step(); if (i % 2) continue; if (i > 90) crowd = max(crowd, P.list.length); if (s.cast[0].gap === 0 && tail.run > 10 && s.cast.length >= least) { const back = s.cast[0].run - tail.run; lag = [min(lag[0], back), max(lag[1], back)]; } closest = min(closest, s.away(you));
      for (const p of s.cast) { const q = last.get(p); if (q) jump = max(jump, hypot(p.x - q[0], p.y - q[1])); last.set(p, [p.x, p.y]); if (p.grow < .5) continue; n++; near = min(near, hypot(p.x + p.ox - you.x, p.y + p.oy - you.y)); if (city.step(p.x, p.y) === 0 || (sky.water(p.x, p.y) !== null && p.z < P.skyline.sea + .3)) road++; sink = max(sink, abs(p.z - T.surface(p.x, p.y, p.z + .7))); }
    }
    assert.ok(E.on !== s, `${at}: they never leave`); assert.ok(closest < 9, `${at}: they don't come past`); assert.ok(near > .9, `${at}: ${near.toFixed(2)} m from you`); assert.ok(lag[0] > 12 && lag[1] < 62, `${at}: the last one is ${lag.map((v) => v.toFixed(0))} m behind`); assert.ok(jump < .45, `${at}: a jump of ${jump.toFixed(2)}`); assert.ok(sink < .25, `${at}: ${sink.toFixed(2)} m off the ground`); assert.ok(road < n * .003, `${at}: ${road} of ${n} on a road or in the water`);
    assert.ok(crowd <= most + 6, `${at}: ${crowd} people, the level allows ${most}`); step(60); assert.ok(!E.on, `${at}: straight back again`); assert.ok(!P.list.some((p) => p.run !== undefined));
  });
});
test('through town the run club keeps to the sidewalk, runs on the spot at a red light and crosses together when it may', async () => {
  let red = 0, rested = 0, across = 0; await each('run', async (e, spot) => {
    if (!e.town) return; const { P, E, you, step, city, T } = await visit(e, spot, { off: 1.5, reach: 200, max: 120, rain: spot === e.places[1] ? 1 : 0 }); let bad = 0; const may = P.may.bind(P); P.may = (w, x, y) => { const ok = may(w, x, y); if (ok && w.ctrl >= 0 && P.net.light(w.ctrl, w.phase, P.time)[0]) bad++; return ok; };
    step(45); const s = E.on, at = `${e.name}, ${spot.name}`; assert.ok(s, `${at}: nobody runs`); assert.ok(s.cast.length >= 14 && s.way.L > 250 && s.way.gates.length, `${at}: ${s.cast.length} runners, ${s.way.L.toFixed(0)} m, ${s.way.gates.length} crossings`); const last = new Map(); let jump = 0, near = 99, sink = 0, road = 0, stood = 0, n = 0, tight = 0, closest = 99, passed = 0;
    for (let i = 0; i < 30 * 260 && E.on === s; i++) {
      step(); if (i % 2) continue; closest = min(closest, s.away(you)); if (s.cast[0].run > s.way.L - 2) passed = max(passed, s.cast.length); if (s.cast.every((p) => p.held)) red++; if (s.cast.at(-1).clip === 'winded') rested++;
      for (const p of s.cast) {
        const q = last.get(p); if (q) jump = max(jump, hypot(p.x - q[0], p.y - q[1])); last.set(p, [p.x, p.y]); if (p.grow < .5) continue; n++; near = min(near, hypot(p.x + p.ox - you.x, p.y + p.oy - you.y)); sink = max(sink, abs(p.z - T.surface(p.x, p.y, p.z + .7)));
        if (city.step(p.x, p.y) === 0) { if (p.v < .3) stood++; if (!s.way.gates.some((g) => p.run > g.from - 1.5 && p.run < g.to + 1.5)) road++; else across++; } for (const o of s.cast) if (o.n > p.n && hypot(o.x - p.x, o.y - p.y) < .4) tight++;
      }
    }
    assert.ok(E.on !== s, `${at}: they never leave`); assert.ok(closest < 9 && near > .9, `${at}: ${closest.toFixed(1)} m away, ${near.toFixed(2)} m from you`); assert.ok(jump < .45, `${at}: a jump of ${jump.toFixed(2)}`); assert.ok(sink < .25, `${at}: ${sink.toFixed(2)} m off the ground`); assert.equal(stood, 0, `${at}: somebody stands on the road`); assert.ok(road < n * .006, `${at}: ${road} of ${n} on the road`); assert.ok(tight < n * .01, `${at}: ${tight} of ${n} stand in each other`); assert.equal(bad, 0, `${at}: across at a red light`); assert.ok(passed >= 12, `${at}: only ${passed} arrive`);
    if (spot === e.places[1]) assert.equal([...last.keys()].filter((p) => p.holds === 'umbrella').length, 1, 'one of them has an umbrella');
  }); assert.ok(red > 300, 'they never wait together'); assert.ok(rested > 100, 'the last one never gets a rest'); assert.ok(across > 1000);
});
test('every runner of a club wears a shirt of another color, in town and by the water', async () => {
  await each('run', async (e, spot) => {
    if (spot !== e.places[0]) return; const { E, step } = await visit(e, spot, { off: 0, max: 120 }); step(45); const tops = E.on.cast.map((p) => p.tone[2]), apart = (a, b) => hypot(...[16, 8, 0].map((k) => (a >> k & 255) - (b >> k & 255))); assert.ok(tops.every((c) => SHIRTS.includes(c)), e.name); assert.ok(new Set(tops).size >= min(tops.length, SHIRTS.length), `${e.name}: ${new Set(tops).size} colors for ${tops.length} runners`);
    tops.forEach((c, i) => { for (let k = 1; k < 5 && i + k < tops.length; k++) assert.ok(apart(c, tops[i + k]) > 60, `${e.name}: runners ${i} and ${i + k} look alike`); });
  });
});
// what is said while a club goes past. you: 'foot' stands beside the way, 'path' on it, 'bike' comes up from behind; chant: they sing this time
const listen = async (e, spot, how, { rain = 0, chant = false, said = [], turn = 0, warns, draw } = {}) => {
  const w = await visit(e, spot, { off: 0, reach: 200, max: 120, rain }), { P, E, you, step } = w, o = {}, out = [], room = []; P.chatter = new Chatter(P, LINES, { year: YEAR, said, keep: (l) => { out.kept = [...l]; } }); step(10); const s = E.on, { way, cast } = s, tail = cast.at(-1), sh = P.chatter.shouts; let was = null, ride = 0; sh.chant = chant; if (warns !== undefined) sh.warns = warns; if (how !== 'path') sh.seen = true; if (draw !== undefined) { step(); const { rnd } = P; P.rnd = () => draw; try { return { picks: cast.slice(0, -1).map((p) => sh.pick(p, 'pack', you, { hour: 18, day: P.day ?? 5 })?.say) }; } finally { P.rnd = rnd; } }
  for (let i = 0; i < turn; i++) P.rnd();
  if (how !== 'bike') { way.at(way.L / 2, how === 'foot' ? 2.2 : 0, o); you.x = o.x; you.y = o.y; }
  for (let i = 0; i < 30 * 75 && E.on === s; i++) {
    if (how === 'bike') { if (!ride && tail.run > 45) { ride = tail.run - 38; you.walk = false; you.craft = 'e-bike'; you.v = 6; } if (ride) { ride += .2; if (ride > cast[0].run + 6 || ride > way.L - 3) break; way.at(ride, .3, o); Object.assign(you, { x: o.x, y: o.y, z: o.z, a: o.a, look: o.a }); } } else { const q = cast.filter((p) => !p.last && p.d > 1.2).sort((a, b) => a.d - b.d)[0], p = !q || q.d > 20 ? tail : q; you.look = Math.atan2(p.y - you.y, p.x - you.x); }
    step(); if (ride) for (const p of cast) { const c = Math.cos(you.a), n = Math.sin(you.a), x = p.x - you.x, y = p.y - you.y; if (abs(x * c + y * n) < .15) room.push(abs(x * n - y * c)); } if (P.says && P.says !== was && P.says.p.run !== undefined) out.push({ text: P.says.text, p: P.says.p, at: i / 30, i: cast.indexOf(P.says.p) }); was = P.says;
  } return { out, room, w };
};
test('a run club calls out as it passes: one or two lines, the last one late, and nothing twice', async () => {
  const club = list.filter((e) => e.what === 'run'), say = (t) => [...LINES.lines, ...club.flatMap((e) => e.lines)].find((l) => l.say === t); let talked = 0, late = 0, said = []; const heard = [];
  for (const e of club) for (const spot of e.places.slice(0, 3)) { const { out } = await listen(e, spot, 'foot', { said, rain: spot === e.places[1] ? 1 : 0 }), at = `${e.name}, ${spot.name}`; said = out.kept || said; assert.ok(out.length <= 2, `${at}: ${out.map((s) => s.text).join(' / ')}`); if (out.length) talked++; heard.push(...out.map((s) => s.text)); const [a, b] = out; if (b) { late++; if (say(a.text)?.beside) assert.ok(!a.p.last && !b.p.last && a.p !== b.p && b.at - a.at < 6, `${at}: somebody next to them answers`); else assert.ok(!a.p.last && b.p.last && b.at - a.at > 4, `${at}: the last one answers late`); if (say(a.text)?.then) assert.equal(b.text, say(a.text).then); } }
  assert.ok(talked >= 8, `they call out ${talked} times of 12`); assert.ok(late >= 4); assert.equal(new Set(heard).size, heard.length, `twice: ${heard.join(' / ')}`);
});
test('Tuesdays Run Club meets on Mondays, and says so', async () => {
  const e = list.find((q) => q.name === 'Tuesdays Run Club'), days = Array.from({ length: 365 }, (_, i) => i + 1).filter((d) => dayFor(e, YEAR, d)); assert.ok(days.length > 50 && days.every((d) => new Date(Date.UTC(YEAR, 0, d)).getUTCDay() === 1));
  const own = new Map(e.lines.map((l) => [l.say, l.then])), own_ = new Set(); let said = [];
  for (let turn = 0; turn < 12; turn++) { const { out } = await listen(e, e.places[turn % 3], 'foot', { said, turn }); said = out.kept || said; out.forEach((s, k) => { if (!own.has(s.text)) return; assert.ok(!own_.has(s.text), `twice: ${s.text}`); own_.add(s.text); if (out[k + 1]) assert.equal(out[k + 1].text, own.get(s.text)); }); }
  assert.equal(own_.size, own.size, `${own_.size} of its ${own.size} own lines in 12 passes`);      // which one comes first is drawn anew with every map
  for (const spot of e.places) { const { picks } = await listen(e, spot, 'foot', { draw: .59 }); assert.ok(picks.length > 5 && picks.every((t) => own.has(t)), `${spot.name}: ${picks}`); }      // six times out of ten the club says something of its own
});
test('now and then one of them calls, the pack answers, and the last one too late', async () => {
  const e = list[0], { out } = await listen(e, e.places[2], 'foot', { chant: true }), l = LINES.lines.find((q) => q.say === out[0].text); assert.ok(answers(l).length > 1); assert.deepEqual(out.map((s) => s.text), [l.say, ...answers(l)]); assert.notEqual(out[0].p, out[1].p); assert.ok(!out[1].p.last && out[2].p.last && out[2].at - out[1].at > 4);
});
test('"Walker!" goes down the line when somebody is in their way, "Bike back!" up the line when a bike comes, and they make room', async () => {
  let walker = 0, ahead = 0, tries = 1; for (const e of list.filter((q) => q.what === 'run')) for (const spot of e.places.slice(0, 3)) { const warns = tries % 2 === 1, { out, w } = await listen(e, spot, 'path', { turn: tries++, warns }), c = out.filter((s) => s.text === 'Walker!'); if (w.P.chatter.shouts.seen && warns) ahead++; if (!warns) assert.equal(c.length, 0, `${e.name}, ${spot.name}: this time they say something else`); if (c.length > 1) { walker++; assert.ok(c.length <= 4 && c.every((s, i) => !i || (s.i > c[i - 1].i && s.at - c[i - 1].at < 5)), 'from the front to the back'); } } assert.ok(walker >= 2 && walker <= 8, `${walker} times of 9`); assert.ok(walker >= ahead - 1, `${walker} calls for ${ahead} people in their way`);
  for (const spot of list[0].places) { const { out, room } = await listen(list[0], spot, 'bike'), c = out.filter((s) => s.text === 'Bike back!'); assert.ok(c.length > 1 && c.length <= 4, `${spot.name}: ${c.length} calls`); assert.ok(c.every((s, i) => !i || s.i < c[i - 1].i), 'from the back to the front'); room.sort((a, b) => a - b); assert.ok(room.length > 10 && room[0] > .8 && room[floor(room.length / 2)] > 1.05, `${spot.name}: ${room[0]?.toFixed(2)}, ${room[floor(room.length / 2)]?.toFixed(2)} m from the bike`); }
});
for (const [what, name, reach] of [['dogs', 'dog walkers talk while their dogs chase each other around them', 8.6], ['taichi', 'tai chi in the park, slowly', 8], ['yoga', 'yoga on the grass, one of them asleep', 8]]) test(name, async () => {
  await each(what, async (e, spot) => {
    const { P, E, you, step, city, sky, T } = await visit(e, spot, { off: 10, reach: 70, max: 120, hour: (spot.hours || e.hours)[0][0] + .5 }); step(45); const s = E.on, at = `${e.name}, ${spot.name}`; assert.ok(s, `${at}: nobody there`); assert.ok(s.cast.length >= e.people[1] - 2, `${at}: only ${s.cast.length}`); const last = new Map(), clips = new Set(), lift = what === 'yoga' ? .12 : .08; let jump = 0;
    for (let i = 0; i < 30 * 110; i++) { if (i === 1500) { you.x = spot.at[0] + 3.4; you.y = spot.at[1] + 1; step(2); last.clear(); } step(); for (const p of [...s.cast, ...(s.dogs || [])]) {
      const q = last.get(p); if (q) jump = max(jump, hypot(p.x - q[0], p.y - q[1])); last.set(p, [p.x, p.y]); assert.ok(hypot(p.x - spot.at[0], p.y - spot.at[1]) < reach + (i > 1500 ? 1 : 0), `${at}: too far`); assert.ok(city.step(p.x, p.y) !== 0 && sky.water(p.x, p.y) === null, `${at}: on a road or in the water`); assert.ok(abs(p.z - T.surface(p.x, p.y, p.z + .7)) < lift, `${at}: not on the ground`); if (p.clip) clips.add(p.clip); if (p.size && i > 1530) assert.ok(hypot(p.x - you.x, p.y - you.y) > .7, `${at}: a dog runs through you`);
    } } assert.ok(jump < .4, `${at}: a jump of ${jump.toFixed(2)}`); assert.ok(clips.size >= 4, `${at}: ${[...clips]}`); if (what === 'dogs') assert.ok(s.dogs.length >= 5 && s.dogs[0].size < .45); else assert.ok(s.cast.some((p) => p.lost)); if (what === 'yoga') assert.ok(s.cast.some((p) => p.sleeps));
    you.x += 220; step(60); assert.ok(!E.on && !P.dogs.some((d) => s.dogs?.includes(d)) && !P.list.some((p) => s.cast.includes(p)), `${at}: it doesn't end`);
  });
});
test("on New Year's Day they run into the sea together and back out, and on no other day", async () => {
  await each('swim', async (e, spot) => {
    const { P, E, you, now, step, sky } = await visit(e, spot, { off: 14, reach: 90, max: 120, rain: 1, temp: 4 }); step(45); const s = E.on; assert.ok(s, 'nobody swims'); assert.ok(s.runners.length >= 18, `${s.runners.length} swimmers`); const last = new Map(), seen = new Set(); let jump = 0, most = 0, dry = 0, deep = 0;
    for (let i = 0; i < 30 * 110; i++) { step(); seen.add(s.state); let wet = 0; for (const p of s.runners) { const q = last.get(p); if (q) jump = max(jump, hypot(p.x - q[0], p.y - q[1])); last.set(p, [p.x, p.y]); if (p.z < P.skyline.sea - .08) wet++; deep = max(deep, P.skyline.sea - p.z); assert.ok(hypot(p.x - you.x, p.y - you.y) > .7); } most = max(most, wet); if (s.state === 'wait' && s.t < 5 && wet) dry++; }
    assert.deepEqual([...seen].sort(), ['in', 'out', 'ready', 'splash', 'wait']); assert.ok(most >= s.runners.length * .5, `only ${most} get wet`); assert.equal(dry, 0, 'somebody stays in the water'); assert.ok(deep < 1.05, `${deep.toFixed(2)} m deep`); assert.ok(jump < .3, `a jump of ${jump.toFixed(2)}`); assert.ok(sky.water(s.old.x, s.old.y) !== null); P.clear(); now.day = 2; step(90); assert.ok(!E.on);
  });
});
test('nobody in an event adds a sound, and an event takes the place of a small scene beside it', async () => {
  const e = list.find((o) => o.what === 'dogs'), spot = e.places[0], { P, E, now, step } = await visit(e, spot, { reach: 70 }), site = place.scenes.find((s) => s.what === 'frisbee' && hypot(s.at[0] - spot.at[0], s.at[1] - spot.at[1]) < 40); step(45); assert.ok(E.on.cast.every((p) => p.hush) && E.on.dogs.every((d) => d.hush)); P.list = [...E.on.cast]; P.max = 0; step(); assert.equal(P.voices.near, 0); assert.equal(P.voices.chatting, 0); assert.equal(P.steps.length, 0);
  assert.ok(site && E.takes(site, now)); assert.ok(!E.takes({ at: [spot.at[0] + 90, spot.at[1]] }, now)); assert.ok(!E.takes(site, { ...now, hour: 13 }));
});
