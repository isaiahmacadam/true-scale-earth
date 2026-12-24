// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Special moments happen in the world and leave the player alone: on foot, riding or flying, the view, the vehicle, the place and the controls stay theirs.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs'; import { registerHooks } from 'node:module';
const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8'), json = (f) => JSON.parse(read(f)), CITIES = readdirSync(new URL('../cities/', import.meta.url)).filter((c) => { try { return !!json(`../cities/${c}/special.json`); } catch { return false; } });
globalThis.cityFiles = Object.fromEntries(CITIES.map((c) => [`../../cities/${c}/special.json`, async () => ({ default: json(`../cities/${c}/special.json`) })]));
registerHooks({ load: (u, c, next) => u.endsWith('/play/moments.js') ? { format: 'module', shortCircuit: true, source: read('../src/play/moments.js').replace(/import\.meta\.glob\([^)]*\)/, 'globalThis.cityFiles') } : next(u, c) });
const { Moments } = await import('../src/play/moments.js');
const make = async (city, at) => { const said = [], state = { hour: 12, day: 100, motion: 'gentle' }, m = new Moments({ add() {} }, city, { state, set: (k, v) => { state[k] = v; }, year: 2026, place: { lat: 49.28, lon: -123.12, zone: 'America/Vancouver' }, at: () => at, sea: 0, hint: (t) => said.push(t) }); await new Promise((r) => setTimeout(r, 20)); m.show.start = () => { m.show.on = true; }; return { m, state, said }; };

test('picking any special moment changes the time and the weather at most, and says where to look', async () => {
  for (const city of CITIES) { const { m, state, said } = await make(city, [250, 600]); m.starters.orcas = () => true; assert.ok(m.rows().length); for (const { id } of m.rows()) { said.length = 0; m.show.on = false; m.visit(id); assert.equal(said.length, 1); if (m.list.some((f) => f.id === id)) { assert.ok(m.on, id); assert.match(said[0], /\d (k?m) (north|south|east|west)\w* of you$/); } }
    assert.deepEqual(Object.keys(state).sort(), ['day', 'hour', 'motion', 'weather'], 'nothing else of the game is changed'); m.show.on = false; m.now(); assert.ok(m.on && /of you$/.test(said.at(-1))); }
});
test('where to look is right', async () => { const { m } = await make('vancouver', [0, 0]); m.sites = { a: { at: [0, 900] }, b: { at: [-2000, 0] }, c: { at: [1000, -1000] }, d: { at: [20, 0] } }; assert.deepEqual(['a', 'b', 'c', 'd'].map((s) => m.where(s)), ['900 m north of you', '2 km west of you', '1.4 km southeast of you', '100 m east of you']); });
test('a moment that cannot happen near the player says so and changes nothing', async () => { const { m, state, said } = await make('vancouver', [900, -3000]); m.starters.orcas = () => false; const was = { ...state }; m.visit('orcas'); assert.deepEqual(state, was); assert.match(said[0], /^Not from here.*Third Beach/); });
test('nothing that starts by itself can get at the player: fireworks, lights, sea life, races, music, planes and ships', () => {
  const FILES = ['play/moments.js', 'life/special.js', 'world/fireworks.js', 'world/fireshow.js', 'world/show.js', 'world/sealife.js', 'world/course.js', 'world/raceway.js', 'sound/music.js', 'sound/around.js', ...readdirSync(new URL('../src/life/', import.meta.url)).map((f) => `life/${f}`)];
  for (const f of new Set(FILES)) { if (!f.endsWith('.js')) continue; const t = read(`../src/${f}`).replace(/\/\/.*$/gm, ''); assert.doesNotMatch(t, /from '[^']*\/(camera|chase|garage|input|pad|rider|resume|quiet|autopilot|ui|flyin)\.js'/, f); assert.doesNotMatch(t, /\b(rider|head|input|garage|camera|quiet|pilot)\.\w+(\.\w+)?\s*([-+*/]?=)(?!=)|\b(rider\.place|head\.(look|reset)|garage\.(use|quit)|travel)\(/, f); }
  const [, given] = read('../src/main.js').match(/new Moments\((.*?)\);/); assert.doesNotMatch(given.replace('at: () => [rider.x, rider.y]', ''), /rider|head|garage|input|camera|travel|quiet/, 'the game hands them no more than where the player is');
});
test('fireworks are loaded for the first show, and what was asked last counts', async () => {
  const { Fireworks } = await import('../src/world/fireworks.js'), site = { at: [0, 0] }, wait = async (f) => { for (let i = 0; i < 100 && !f.show; i++) await new Promise((r) => setTimeout(r, 10)); };
  const a = new Fireworks({ add() {} }); a.update(.1, {}); assert.equal(a.show, null); a.moor(site); a.start(site, { seconds: 20, seed: 1, wait: 0 }); assert.ok(a.on); await wait(a); a.update(.1, { px: 900 }); assert.ok(a.on && a.show.list.length > 3);
  a.stop(); for (let i = 0; i < 200; i++) a.update(.1, { px: 900 }); assert.ok(!a.on, 'it ends');
  const b = new Fireworks({ add() {} }); b.start(site, { seconds: 20, seed: 1 }); b.stop(); assert.ok(!b.on); await wait(b); b.update(.1, {}); assert.ok(!b.on, 'stopped before it was there');
});
