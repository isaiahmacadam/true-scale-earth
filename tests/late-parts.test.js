// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Parts of the program that come after the start put themselves into what is there already. Nothing may be missing until then, and nothing may be lost when they come.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs'; import { execFile } from 'node:child_process'; import { promisify } from 'node:util';
import { VEHICLES } from '../src/play/vehicles.js'; import { Garage } from '../src/play/garage.js'; import { Rider } from '../src/play/rider.js'; import { Engine } from '../src/play/engine.js';

const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), all = readdirSync(new URL('../src/', import.meta.url), { recursive: true }).filter((f) => f.endsWith('.js'));
const garage = () => { const r = new Rider({ man: {}, wallsNear: () => [], near: () => [] }, { surface: () => .97, ground: () => -10 }); r.walk = true; r.x = 340.6; r.y = 709.5; r.z = .97; r.sky = { sea: 0 }; r.berth = { x: 341, y: 713, a: 0, gate: [340.6, 709.5], name: 'East dock' }; return [new Garage({ bike: { g: {}, pose() {} }, scooter: { g: {}, pose() {} } }, r, 'bike'), r]; };

test('at the dock nobody is offered a seaplane before it can fly, and one that was left somewhere is still remembered', async () => {
  const s = VEHICLES.seaplane, [g, r] = garage(); assert.equal(s.move, undefined, 'it came with the start'); assert.equal(g.offer(), null); assert.ok(!g.fitting().includes('seaplane')); assert.equal(s.fits(r), false); assert.ok(s.leave, 'resume() keeps the place only of what can be left');
  // the plane itself comes from hangar.js alone, and that file has how it flies ready before it runs
  assert.deepEqual(all.filter((f) => /new Seaplane\(/.test(read(f))), ['play/hangar.js']); assert.match(read('play/hangar.js'), /^import '\.\/flight\.js';/m);
  await import('../src/play/flight.js'); g.join('seaplane', { g: {}, pose() {}, stays: true }); assert.equal(g.offer(), 'seaplane'); for (const k of ['move', 'put', 'fits', 'board', 'leave', 'again']) assert.equal(typeof s[k], 'function', k);
});

// each order in a program of its own, because a part puts itself in only once
const TAKEOFF = `const { VEHICLES: V } = await import('./src/play/vehicles.js'), was = Object.fromEntries(Object.entries(V).map(([k, v]) => [k, { ...v }])); for (const f of ORDER) await import('./src/play/' + f + '.js');
  const lost = Object.entries(was).flatMap(([k, v]) => Object.keys(v).filter((n) => typeof v[n] !== 'function' && v[n] !== V[k][n]).map((n) => k + '.' + n));
  const { plane, fly } = await import('./tests/bay.js'), r = plane(-1900, 800), t = fly(r, 40, { go: 1, fast: true }, () => r.fl.up); r.lost = null; (V.seaplane.rescue || V.seaplane.free)(r); console.log(JSON.stringify({ lost, t, v: r.v, back: !!r.lost }));`;
test('in whatever order the parts come, no number of a vehicle is lost, and the plane takes off by itself without the nose', async () => {
  const run = promisify(execFile), got = await Promise.all([['flight', 'hover', 'boating'], ['boating', 'hover', 'flight'], ['hover', 'flight']].map(async (o) => JSON.parse((await run(process.execPath, ['--input-type=module', '-e', TAKEOFF.replace('ORDER', JSON.stringify(o))], { cwd: new URL('..', import.meta.url) })).stdout)));
  for (const { lost, t, back } of got) { assert.deepEqual(lost, []); assert.ok(t > 5 && t < 13, `up after ${t.toFixed(1)} s`); assert.ok(back, 'R brings it back out of trouble'); } assert.equal(got[1].t, got[0].t); assert.equal(got[2].t, got[0].t);
});

test('until the music is there, what stands in for it has all that anybody reads, and an engine can be heard', () => {
  const text = read('play/sound.js').match(/^  music = (\{.*?\});/m)[1], stand = new Function(`return ${text}`)(), asked = new Set(); for (const f of all.filter((f) => f !== 'sound/music.js')) for (const [, k] of read(f).matchAll(/\b(?:sound|s|this)\??\.music\??\.(\w+)/g)) asked.add(k);
  assert.ok(asked.has('level') && asked.has('playing') && asked.size > 3, [...asked].join()); for (const k of asked) assert.ok(k in stand, `music.${k}`);
  const heard = [], node = () => new Proxy({ context: c }, { get: (o, k) => k === 'context' ? c : o[k] ??= /^(gain|frequency|Q)$/.test(k) ? {} : () => node(), set: (o, k, v) => { o[k] = v; return true; } }), c = { currentTime: 1 }; for (const k of ['createGain', 'createOscillator', 'createBiquadFilter', 'createBufferSource']) c[k] = node;
  const e = new Engine({ c, out: node(), hiss: {}, music: stand, to: (p, v) => heard.push(v) }); for (const heli of [false, true]) e.update(true, .8, 40, true, false, { heli }); assert.ok(heard.length > 20 && heard.every(Number.isFinite), heard.join());
});
