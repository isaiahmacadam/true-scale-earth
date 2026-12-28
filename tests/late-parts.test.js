// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Parts of the program that come after the start put themselves into what is there already. Nothing may be missing until then, and nothing may be lost when they come.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs'; import { execFile } from 'node:child_process'; import { promisify } from 'node:util'; import { registerHooks } from 'node:module'; import { gunzipSync } from 'node:zlib';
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
  const { plane, fly } = await import('./tests/bay.js'), r = plane(-1900, 800), t = fly(r, 40, { go: 1, fast: true }, () => r.fl.up); console.log(JSON.stringify({ lost, t }));`;
test('in whatever order the parts come, no number of a vehicle is lost, and the plane takes off by itself without the nose', async () => {
  const run = promisify(execFile), got = await Promise.all([['flight', 'hover', 'boating'], ['boating', 'hover', 'flight'], ['hover', 'flight']].map(async (o) => JSON.parse((await run(process.execPath, ['--input-type=module', '-e', TAKEOFF.replace('ORDER', JSON.stringify(o))], { cwd: new URL('..', import.meta.url) })).stdout)));
  for (const { lost, t } of got) { assert.deepEqual(lost, []); assert.ok(t > 5 && t < 13, `up after ${t.toFixed(1)} s`); } assert.equal(got[1].t, got[0].t); assert.equal(got[2].t, got[0].t);
});

test('until the streets of the network and their traffic have come, no car is there and nothing asks for one; then they drive', async () => {
  const { Drive } = await import('../src/world/drive.js'), { parse } = await import('../src/city/format.js'), b = gunzipSync(readFileSync(new URL('../public/data/vancouver/network.bin', import.meta.url))), T = { ground: () => 0, surface: () => 0 }, d = Object.assign(Object.create(Drive.prototype), { t: null, terrain: T, version: 5 });
  assert.deepEqual(d.cars, []); d.update(1 / 60, {}, {}); d.set('heavy'); assert.equal(d.net, undefined, 'it came with the start');
  for (const _ of d.start(parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), await import('../src/life/traffic.js'))); assert.ok(d.net.walks.length > 1000); assert.equal(d.t.net, d.net); assert.equal(d.version, -1, 'the lights are looked for anew');
  d.set('heavy'); const me = { x: 330, y: 430, a: 0, v: 0 }; for (let i = 0; i < 60; i++) d.t.update(1 / 30, me, i / 30); assert.ok(d.cars.length > 5);
  assert.match(read('main.js'), /Promise\.all\(\[load\(`\$\{BASE\}network\.\$\{EXT\}`\), import\('\.\/life\/traffic\.js'\)\]\)/, 'asked for beside the data, so that nobody waits for it');
});

test('until the music is there, what stands in for it has all that anybody reads, and an engine can be heard', () => {
  const text = read('play/sound.js').match(/^  music = (\{.*?\});/m)[1], stand = new Function(`return ${text}`)(), asked = new Set(); for (const f of all.filter((f) => f !== 'sound/music.js')) for (const [, k] of read(f).matchAll(/\b(?:sound|s|this)\??\.music\??\.(\w+)/g)) asked.add(k);
  assert.ok(asked.has('level') && asked.has('playing') && asked.size > 3, [...asked].join()); for (const k of asked) assert.ok(k in stand, `music.${k}`);
  const heard = [], node = () => new Proxy({ context: c }, { get: (o, k) => k === 'context' ? c : o[k] ??= /^(gain|frequency|Q)$/.test(k) ? {} : () => node(), set: (o, k, v) => { o[k] = v; return true; } }), c = { currentTime: 1 }; for (const k of ['createGain', 'createOscillator', 'createBiquadFilter', 'createBufferSource']) c[k] = node;
  const e = new Engine({ c, out: node(), hiss: {}, music: stand, to: (p, v) => heard.push(v) }); for (const heli of [false, true]) e.update(true, .8, 40, true, false, { heli }); assert.ok(heard.length > 20 && heard.every(Number.isFinite), heard.join());
});

test('Backspace and its button bring the seaplane back out of trouble', async () => {
  // key() and recover() as they stand in the game. Everything else that they name does nothing
  const main = read('main.js'), take = (n) => main.match(new RegExp(`^  function ${n}\\([^\\n]*`, 'm'))[0].replace(/\s*\/\/ .*$/, ''), { plane } = await import('./bay.js'), r = plane(-1900, 800), dunked = []; r.walk = false; const none = new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => '' : none, apply: () => undefined });
  const known = { rider: r, flying: () => true, dunk: (l) => dunked.push(l), fly: null, quiet: { key: () => false }, choose: { key: () => false }, tells: null, photo: null, paused: false, mapOpen: false, playing: true, under: 0, course: null, swim: null, SWITCH: {}, String, Math, Number }, world = new Proxy(known, { has: () => true, get: (o, k) => k === Symbol.unscopables ? undefined : k in o ? o[k] : none });
  const { key, recover } = new Function('world', `with (world) { ${take('key')}\n${take('recover')}\nreturn { key, recover }; }`)(world);
  for (const press of [() => key('Backspace'), recover]) { r.lost = null; dunked.length = 0; press(); assert.ok(r.lost && dunked[0] === r.lost, 'it stays where it is'); } r.lost = null; key('KeyR'); assert.equal(r.lost, null, 'R is for something else');
  assert.match(main, /recover: \(\) => recover\(\)/); assert.match(read('ui/ui.js'), /q\('\.home'\)\.onclick = \(\) => this\.on\.recover\(\)/);
});

test('music that did not come is asked for again when somebody switches it on, also while other sounds play', async (t) => {
  registerHooks({ resolve: (n, c, next) => n.endsWith('?worker') ? { url: 'data:text/javascript,export default class {}', shortCircuit: true } : next(n, c) }); const { Sound } = await import('../src/play/sound.js'); t.mock.timers.enable({ apis: ['setTimeout'] });
  const s = new Sound(), own = s.band, settle = async () => { for (let i = 0; i < 20; i++) await null; }; let asked = 0, net = false; const music = await import('../src/sound/music.js'); s.band = () => own.call(s, async () => { asked++; if (!net) throw new Error('no net'); return music; });
  const wait = async () => { for (let i = 0; i < 90; i++) { await settle(); t.mock.timers.tick(1000); } await settle(); }; s.band(); await wait(); assert.equal(asked, 4); await wait(); assert.equal(asked, 4, 'then it is quiet');
  Object.assign(s, { c: { state: 'running', currentTime: 1 }, level() {}, looked: performance.now(), ticked: performance.now() }); const main = read('main.js'), tune = new Function('sound', `${main.match(/let tuned = false; const tune = .*?return tuned; \};/)[0]} return tune;`)(s), set = new Function('sound', 'k', 'v', main.match(/if \(k === 'music'\) \{[^}]*\}/)[0]);
  tune(); await wait(); assert.equal(asked, 8, 'the button on the title screen'); tune(); await wait(); assert.equal(asked, 8, 'not when it is switched off'); set(s, 'music', false); await wait(); assert.equal(asked, 8); net = true; set(s, 'music', true); await settle(); assert.equal(asked, 9, 'the switch in the settings'); assert.ok(s.music instanceof music.Quietly && s.music.on); tune(); await wait(); assert.equal(asked, 9, 'it is here');
});
