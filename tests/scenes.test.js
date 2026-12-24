// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The small scenes of the city, played without a screen: they start near you, keep to their hours and weather, and end when you leave.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js';
import { around, man } from './world.js';
import { Network } from '../src/life/network.js';
import { People } from '../src/life/people.js';
import { Footwork } from '../src/life/footwork.js';

const read = (name) => { const b = gunzipSync(readFileSync(new URL(`../public/data/vancouver/${name}.bin`, import.meta.url))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const place = JSON.parse(readFileSync(new URL('../cities/vancouver/people.json', import.meta.url))), net = new Network(read('network'));
const visit = async (site, reach = 60) => { const [x, y] = site.at, W = await around({ x, y }, [], reach); W.city.near = () => [...W.city.tiles.values()]; for (const w of net.walks) w.done = w.ok = false; const P = new People({ net, city: W.city, terrain: W.T, skyline: W.sky, streets: W.streets, place: { ...place, scenes: [site] }, man, seed: 7 }); P.feet = new Footwork(P); P.set('light'); const you = { x: x + 9, y, z: W.T.ground(x + 9, y), a: 0, look: 0, v: 0, walk: true, high: 0 }; return { ...W, P, you, run: (s, now = {}) => { for (let i = 0; i < s * 30; i++) P.update(1 / 30, you, { hour: 14, day: 200, rain: 0, ...now }); } }; };
const S = (what) => place.scenes.filter((s) => s.what === what);

test('somebody plays the guitar, a few people listen and clap between two songs', async () => {
  for (const site of S('music')) {
    const { P, run, city, sky } = await visit(site); run(2); const s = P.scenes.on[0]; assert.ok(s, `nobody plays at ${site.name}`); assert.ok(s.cast.length >= 3 && s.cast.length <= 6);
    for (const p of s.cast) { assert.ok(P.free(p.x, p.y, p.z, .3) && city.step(p.x, p.y) !== 0 && sky.water(p.x, p.y) === null, `${site.name}: badly placed`); assert.ok(Math.abs(p.z - s.player.z) < .8); }
    let clapped = false; for (let i = 0; i < 130 && !clapped; i++) { run(1); clapped = s.cast.some((p) => p.clip === 'clap'); } assert.ok(clapped); assert.equal(s.player.clip, 'strumRest');
  }
});
test('a scene waits for its hours and dry weather, and ends when you go away', async () => {
  const { P, run, you } = await visit(S('music')[0]); run(2, { hour: 4 }); assert.equal(P.scenes.on.length, 0); run(2, { rain: 1 }); assert.equal(P.scenes.on.length, 0); P.clear(); run(2); assert.equal(P.scenes.on.length, 1);
  you.x += 190; run(3); assert.equal(P.scenes.on.length, 0); assert.ok(!P.list.some((p) => p.stay));
});
test('a dog runs after the frisbee, catches most of them and brings them back, inside a real off-leash area', async () => {
  for (const site of S('frisbee')) {
    const { P, run, sky } = await visit(site); const hour = site.hours[0][0] + 1; run(1, { hour }); const s = P.scenes.on[0]; assert.ok(s, `nobody at ${site.name}`); const seen = {}; let caught = 0, was = '', jump = 0, x = s.dog.x, y = s.dog.y, z = s.dog.z, fast = 0;
    for (let i = 0; i < 90 * 30; i++) { run(1 / 30, { hour }); const { dog: d, disc: o } = s; if (s.state !== was) { seen[s.state] = (seen[s.state] || 0) + 1; if (was === 'fly' && s.state === 'back') caught++; was = s.state; } jump = Math.max(jump, Math.hypot(d.x - x, d.y - y, d.z - z)); fast = Math.max(fast, d.v); [x, y, z] = [d.x, d.y, d.z]; assert.ok(Number.isFinite(d.x + d.y + d.z + d.a + o.x + o.y + o.z)); assert.ok(Math.hypot(d.x - site.at[0], d.y - site.at[1]) < 34 && sky.water(d.x, d.y) === null, `${site.name}: the dog ran off`); }
    assert.ok(seen.give >= 5, `${site.name}: ${JSON.stringify(seen)}`); assert.ok(caught >= 3, `${site.name}: caught ${caught}, ${JSON.stringify(seen)}`); assert.ok(jump < .6, `${site.name}: a jump of ${jump.toFixed(2)}`); assert.ok(fast < 11);
  }
});
test('two against two keep a volleyball in the air, over the net and inside the court', async () => {
  const site = { what: 'volleyball', name: 'a test court', at: [-2340, -990], a: 1.1 }, { P, run } = await visit(site); run(1); const s = P.scenes.on[0]; assert.ok(s); let attacks = 0, crossed = 0, low = 0, rallies = 0, was = s.state, last = null, jump = 0, w = null, wide = 0;
  for (let i = 0; i < 30 * 240; i++) {
    const n = s.touches; run(1 / 30); const b = s.ball, [u] = s.court(b.x, b.y); assert.ok(Number.isFinite(b.x + b.y + b.z)); if (n === 2 && s.touches === 0 && s.state === 'rally') attacks++; if (s.state === 'down' && was !== 'down') rallies++; was = s.state;
    if (w && s.state === 'rally') { if (last * u < 0) { crossed++; if (b.z < s.floor + 2.43) low++; } jump = Math.max(jump, Math.hypot(b.x - w[0], b.y - w[1], b.z - w[2])); } last = u; w = [b.x, b.y, b.z];
    for (const p of s.cast) { const [a, c] = s.court(p.x, p.y); if (a * p.side < .15) wide++; assert.ok(Math.abs(a) < 11 && Math.abs(c) < 7); }
  }
  if (process.env.SHOW) console.log({ rallies, crossed, attacks, jump });
  assert.ok(rallies >= 8, `${rallies} rallies`); assert.ok(crossed > rallies * 1.5, `${crossed} times over the net in ${rallies} rallies`); assert.equal(low, 0, 'through the net'); assert.ok(attacks >= rallies * .5, `${attacks} attacks`); assert.equal(wide, 0, 'on the wrong side of the net'); assert.ok(jump < 1.2, `the ball jumps ${jump}`);
});
test('a warm day at the beach: dry towels, swimmers near the shore and out of the way of boats and planes, children by the water', async () => {
  const { Way } = await import('../src/life/air.js'), { Ferries } = await import('../src/life/ferries.js'), { plan } = await import('../cities/vancouver/models/false-creek-ferries.js'), air = (await import('../cities/vancouver/models/air-traffic.js')).plan, { swell } = await import('../src/world/swell.js');
  const lanes = [...new Ferries(plan, .35).boats.flatMap((b) => b.legs.map((w) => w.p)), ...[air.harbour.come, air.harbour.go].map((w) => w.filter((p) => p[2] < 30).map((p) => p.slice(0, 2)))].map((w) => new Way(w, 6)), clear = (x, y) => Math.min(...lanes.map((w) => { let d = 1e9; for (let s = 0; s < w.length; s += 5) { const p = w.at(s); d = Math.min(d, Math.hypot(p.x - x, p.y - y)); } return d; }));
  for (const site of S('beach')) {
    const { P, run, city, sky, T } = await visit(site, 120), low = (x, y) => T.shore(x, y) ?? T.ground(x, y); run(4, { day: 200, hour: 14 }); const s = P.scenes.on[0]; assert.ok(s, `nobody at ${site.name}`); const towels = s.things.filter((t) => t.kind === 'towel').length; if (process.env.SHOW) console.log(site.name, { all: s.cast.length, towels, castle: !!s.castle, kids: s.kids.length, swimmers: s.swimmers.length, edge: s.line.map((v) => v.toFixed(0)).join(' ') });
    assert.ok(towels >= 3, `${towels} towels at ${site.name}`); assert.ok(s.swimmers.length >= 3); assert.ok(s.kids.length === 2 && s.cast.length <= 30);
    for (const p of s.cast) if (!s.swimmers.includes(p) && !s.kids.includes(p)) { assert.ok(low(p.x, p.y) > sky.sea && city.step(p.x, p.y) !== 0, `${site.name}: ${p.clip} in the water`); assert.ok(Math.abs(p.z - T.surface(p.x, p.y, p.z + .5)) < .1); }
    for (let v = -site.wide; v <= site.wide; v += 4) { const [x, y] = s.map(-1.5, v); assert.ok(T.shore(x, y) !== null, `${site.name}: the sand is not drawn down to the water at ${v}`); }
    let jump = 0, swam = 0, was = new Map(); for (let i = 0; i < 30 * 90; i++) { run(1 / 30, { day: 200, hour: 14 }); for (const p of [...s.swimmers, ...s.kids]) { const w = was.get(p); if (w) jump = Math.max(jump, Math.hypot(p.x - w[0], p.y - w[1])); was.set(p, [p.x, p.y]); } if (i % 90) continue;
      for (const p of s.swimmers) { swam += p.fast; assert.ok(low(p.x, p.y) < sky.sea - .4, `${site.name}: swims on the sand`); assert.ok(sky.water(p.x, p.y) !== null && Math.abs(p.z - sky.sea) < .6); let shore = false; for (let k = 0; k < 24 && !shore; k++) shore = low(p.x + Math.cos(k * .262) * 30, p.y + Math.sin(k * .262) * 30) > sky.sea; assert.ok(shore, `${site.name}: too far out`); }
      for (const p of s.kids) assert.ok(low(p.x, p.y) > sky.sea - .75, `${site.name}: a child in deep water`); }
    assert.ok(swam > 5 && jump < .3, `${site.name}: ${swam} ${jump}`); for (const p of s.swimmers) assert.ok(clear(p.x, p.y) > 60, `${site.name}: ${clear(p.x, p.y).toFixed(0)} m from a boat or a plane`);
    // you cannot walk over anybody, and nothing stays behind
    const n = [...city.walls.values()].flat().filter((w) => w.id === s).length; assert.ok(n >= towels); P.clear(); assert.equal([...city.walls.values()].flat().filter((w) => w.id === s).length, 0);
    run(2, { day: 20, hour: 14 }); assert.equal(P.scenes.on.length, 0, 'on the beach in January'); run(2, { day: 257, hour: 14 }); assert.equal(P.scenes.on[0]?.swimmers.length ?? 0, 0, 'swimmers without lifeguards');
  }
});
