// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The sounds are arithmetic, so a test can check them without ears: level, silence at both ends, loops that close, direction and distance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RECIPES } from '../src/sound/recipes.js';
import { RATE, cook, dice, rms } from '../src/sound/kitchen.js';
import { Recording, fetched, spare } from '../src/sound/record.js'; import { SONGS } from '../src/sound/songs.js'; import { WHEELS, Wheels } from '../src/sound/wheels.js';
import { Quietly, loaded } from '../src/sound/music.js'; import { SKIES, TUNES, arrange, line } from '../src/sound/tunes.js';
import { Mixer, RESTING, fade, side, treble } from '../src/sound/mixer.js';
import { silence } from '../src/sound/unlock.js';
import { TYPES } from '../src/city/shopfronts.js';
import { Around, groundSound } from '../src/sound/around.js';
import { isSound, wrongSongs, wrongSounds } from '../tools/check-sounds.mjs'; import { policy } from '../tools/policy.mjs';

const db = (v) => 20 * Math.log10(v);
for (const [name, r] of Object.entries(RECIPES)) if (!r.live) test(`the sound "${name}" has its level and no click`, () => {
  const d = cook(name, r); assert.ok(d.every(Number.isFinite)); assert.ok(Math.abs(db(rms(d)) - (r.level ?? -26)) < 2.5, `level ${db(rms(d))}`); let peak = 0, step = 0; for (let i = 0; i < d.length; i++) { peak = Math.max(peak, Math.abs(d[i])); if (i) step = Math.max(step, Math.abs(d[i] - d[i - 1])); } assert.ok(peak < .9, `peak ${peak}`);
  if (r.loop) assert.ok(Math.abs(d[0] - d.at(-1)) <= step, 'the end does not meet the start'); else assert.ok(Math.abs(d[0]) < .002 && Math.abs(d.at(-1)) < .002, 'starts or ends with a jump');
});
test('the same sound is the same every time', () => assert.deepEqual(cook('gull', RECIPES.gull, 2), cook('gull', RECIPES.gull, 2)));
test('sounds fade with distance and are gone at their reach', () => { let last = 2; for (let d = 0; d <= 200; d += 5) { const v = fade(d, 5, 200); assert.ok(v <= last && v >= 0 && v <= 1); last = v; } assert.equal(fade(200, 5, 200), 0); assert.ok(treble(100, 0) > treble(400, 0) && treble(50, 1) < treble(50, 0) * .1); });
test('left is left and right is right, whichever way you look', () => { const at = (a, x, y) => side({ x: 0, y: 0, a }, x, y, {}); assert.ok(at(Math.PI / 2, 20, 0).pan > .8); assert.ok(at(Math.PI / 2, -20, 0).pan < -.8); assert.ok(at(0, 0, 20).pan < -.8); assert.ok(at(Math.PI, 0, 20).pan > .8); assert.ok(Math.abs(at(0, 20, 0).pan) < 1e-9); assert.ok(at(0, -20, 0).back > .9); });
test('sounds can be asked for before the player has tapped, and unknown ones do no harm', () => { const m = new Mixer(); assert.equal(m.play('gull', { x: 0, y: 0 }), null); m.voice('car', { x: 1, y: 2, z: 3 }).set(4, 5, 6, { gain: .5 }).stop(); m.voice('no such sound', { x: 0, y: 0 }).set(1, 1, 1).stop(); m.setVolume('all', 3); assert.equal(m.volume.all, 1); m.setVolume('city', 'x'); assert.equal(m.volume.city, 0); });
test('a building in between hides a sound, open space and a low wall do not', () => {
  const w = 100, roof = new Uint8Array(w * w); for (let j = 0; j < w; j++) for (let i = 48; i < 56; i++) roof[j * w + i] = 20; const sky = { e: [0, 0, 200, 200], w, h: w, roofOf: (k) => roof[k], stands: (k) => roof[k], deck: () => null }, a = new Around(new Mixer(), { skyline: sky, terrain: { ground: () => 0 }, city: {}, streets: {}, man: {} });
  assert.ok(a.between({ x: 60, y: 50, z: 2 }, { x: 150, y: 50, z: 2 }) > .5); assert.equal(a.between({ x: 60, y: 50, z: 2 }, { x: 60, y: 150, z: 2 }), 0); assert.equal(a.between({ x: 60, y: 50, z: 2 }, { x: 150, y: 50, z: 200 }) < .5, true); assert.ok(a.covered(104, 50, 1)); assert.ok(!a.covered(94, 50, 1));
});
test('under a bridge the traffic above is dull', () => { const sky = { e: [0, 0, 200, 200], w: 100, h: 100, roofOf: () => 0, stands: () => 0, deck: (x) => x < 100 ? [10, 16] : null }, a = new Around(new Mixer(), { skyline: sky, terrain: { ground: () => 0 }, city: {}, streets: {}, man: {} }); assert.ok(a.between({ x: 50, y: 50, z: 2 }, { x: 70, y: 50, z: 13 }) >= .6); assert.equal(a.between({ x: 150, y: 50, z: 2 }, { x: 180, y: 50, z: 2 }), 0); });
test('until the sounds of the city are there, something quiet stands in for them', () => {
  const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), main = read('main.js'); assert.ok(!/^import .*sound\/around\.js/m.test(main), 'the start would load them'); const stand = main.match(/sound\.around = \{ ([^;]+) \};/)[1];
  for (const f of ['play/sound.js', 'sound/mixer.js']) for (const [, w] of read(f).matchAll(/this\.around\??\.(\w+)\(/g)) assert.ok(new RegExp(`\\b${w}\\b`).test(stand), `${f} asks for ${w}`); for (const [, w] of main.matchAll(/sound\.around\.(\w+)\.push/g)) assert.ok(stand.includes(`${w}: []`), w);
});
test('a tile whose exact ground is not loaded does no harm', () => { for (const ground of [undefined, { light: {} }]) { const a = new Around(new Mixer(), { skyline: { deck: () => null }, terrain: {}, city: { tiles: new Map([['0_0', { group: { userData: { ground } } }]]), rough: () => false, step: () => false }, streets: {}, man: { tile: 400, grid: [0, 0] } }); assert.equal(a.ground(20, 20), 0); } });
test('every kind of ground has a sound for wheels and for feet', () => { for (let m = 0; m <= 32; m++) { const g = groundSound(m); assert.ok(RECIPES[`tyre-${g}`] || WHEELS[g], g); assert.ok(RECIPES[`step-${g === 'asphalt' ? 'stone' : g}`], g); } assert.equal(groundSound(25), 'boards'); assert.equal(groundSound(26), 'stone'); assert.equal(groundSound(2), 'grass'); assert.equal(groundSound(32), 'sand'); });
// the pitch of a sound, by the frequency it answers to most
const heard = (d, about) => { let best = 0, at = 0; for (let c = -60; c <= 60; c += 2) { const w = 2 * Math.PI * about * 2 ** (c / 1200) / RATE; let a = 0, b = 0; for (let j = 0; j < 14000; j++) { const h = Math.sin(Math.PI * j / 14000) ** 2 * d[j + 600]; a += h * Math.cos(w * j); b += h * Math.sin(w * j); } if (a * a + b * b > best) { best = a * a + b * b; at = c; } } return at; };
test('the instruments are in tune', () => { for (const [name, r] of Object.entries(RECIPES)) { const m = name.match(/^(pluck|piano)-(\d+)$/); if (m) { const off = heard(cook(name, r), 440 * 2 ** ((m[2] - 69) / 12)); assert.ok(Math.abs(off) < 12, `${name} is ${off.toFixed(1)} cents off`); } } });
test('every tune has as much melody as chords, and only notes the instruments have', () => {
  for (const [list, lo, hi, piano] of [[Object.values(TUNES), 40, 86], [SKIES, 36, 99, true]]) for (const t of list) {
    for (const k of new Set(t.form)) { const p = t[k], bars = p.chords.split('|').length * t.beats, l = line(p.line).reduce((s, [, b]) => s + b, 0); assert.ok(bars - l >= 0 && bars - l <= 1, `${t.bpm} ${k}: ${l} beats of melody over ${bars}`); }
    const n = arrange(t, dice(5), piano), o = arrange(t, dice(6), piano); assert.ok(n.every(([a, m, l, g], i) => m >= lo && m <= hi && l > 0 && g > 0 && g < 1.3 && (!i || a >= n[i - 1][0]))); assert.notDeepEqual(n, o); assert.ok(n.at(-1)[0] > 25 && n.at(-1)[0] < 200, `${n.at(-1)[0]} s`);
  }
});
// A player heard nothing on an iPhone and an iPad (2026-12-23): too quiet, begun outside the tap, and muted by silent mode.
test('the silence that keeps the sound on in silent mode is a real sound file', () => { const b = silence(4000), v = new DataView(b.buffer), t = (o) => String.fromCharCode(...b.subarray(o, o + 4)); assert.deepEqual([t(0), t(8), t(12), t(36)], ['RIFF', 'WAVE', 'fmt ', 'data']); assert.equal(v.getUint32(4, true), b.length - 8); assert.equal(v.getUint32(40, true), 4000); assert.ok(b.subarray(44).every((x) => x === 128)); });
test('the sound starts inside the tap on Start, not after the flight in', () => { const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), at = main.indexOf('function start()'), wake = main.indexOf('sound.wake()', at); assert.ok(at > 0 && wake > at && wake < main.indexOf('landscape()', at)); });
test('cafés are alive in the morning, bars at night, and closed rooms are silent', () => {
  const type = (n) => TYPES.indexOf(n), shop = (n, x) => ({ x, y: 10, z: 0, o: [0, -1], type: type(n) }), city = { tiles: new Map([['0_0', { at: [0, 0], shops: [shop('cafe', 10), shop('bar', 20), shop('books', 15)] }]]), rough: () => false, step: () => false }, a = new Around(new Mixer(), { skyline: { deck: () => null }, terrain: {}, city, streets: {}, man: { tile: 400, grid: [0, 0] } }), at = (hour) => { a.turn = 6; a.look({ x: 14, y: 5, z: 0 }, { hour }); return a.rooms.map((q) => TYPES[q.type]).join(); };
  assert.ok(a.lively(type('cafe'), 10) > .9 && a.lively(type('bar'), 22) > .9 && a.lively(type('bar'), 1) > .3); assert.equal(at(10), 'cafe'); assert.equal(at(17), 'cafe,bar'); assert.equal(at(23), 'bar'); assert.equal(at(4), ''); assert.equal(a.doors.length, 3);
});
test('a hall is heard while it is open, from its nearest part, and all round you inside', () => {
  const hall = { f: { x: 100, y: 50, t: [0, 1] }, W: 60, D: 25, z: 4, open: [9, 18] }, a = new Around(new Mixer(), { skyline: { deck: () => null }, terrain: {}, city: { tiles: new Map() }, streets: {}, man: { tile: 400, grid: [0, 0] } }), at = (x, y, hour) => { a.turn = 6; a.look({ x, y, z: 4 }, { hour }); return a.rooms.length; };
  assert.equal(at(90, 80, 12), 0); a.halls.push(hall); assert.equal(at(90, 80, 12), 1); assert.equal(at(90, 80, 20), 0); assert.equal(at(200, 80, 12), 0);
  assert.deepEqual(a.within(hall, 90, 80).map(Math.round), [90, 80, 6]); assert.deepEqual(a.within(hall, 120, 80).map(Math.round), [95, 80, 6]); assert.deepEqual(a.within(hall, 60, 0).map(Math.round), [80, 55, 6]);
});
// "There's a constant rustling, and playful boing boing boing" (a player, 2026-12-23). Quiet is the normal state.
test('whoever stands still hears nothing that goes on without a break, wherever that is', () => {
  const asked = [], s = Object.assign(new Mixer(), { c: { currentTime: 0 }, bed: (n, g) => { if (g >= .004) asked.push(n); }, play: () => null, voice: (n) => { asked.push(n); return { set() {}, stop() {} }; } }), at = { d: 9, x: 9, y: 0, z: 0, a: 0, flat: 9 };
  for (const beach of [false, true]) for (const trees of [0, 1]) for (const busy of [0, 1]) { const a = new Around(s, { skyline: { deck: () => null, sea: 0 }, terrain: {}, city: { tiles: new Map() }, streets: {}, man: { tile: 400, grid: [0, 0] } }); a.look = () => {}; Object.assign(a, { water: [{ ...at, beach }], trees, busy }); for (let t = 0; t < 60; t += .1) a.update(.1, { x: 0, y: 0, z: 0, v: 0, dist: 0 }, { hour: 14, day: 160, rain: 0, wet: 0, wind: 6, light: { rise: 5, set: 21 }, traffic: 'heavy', playing: true }); }
  assert.deepEqual([...new Set(asked)], []); for (const n of ['breeze', 'leaves', 'hum', 'lap']) assert.ok(RESTING.has(n));
});
test('background music is rare: only by the sea or in the air, after a while, and never twice in a row', async () => { await loaded();
  const run = (kind, minutes, seed, on = true) => { const rnd = dice(seed), q = new Quietly({ players: [], bus: { music: {} }, to() {} }, typeof rnd === 'function' ? rnd : () => rnd.rnd()), starts = []; q.on = on; q.p = q.disc = { ready: true, notes: null, begin(t) { this.notes = [t]; this.end = 1500; starts.push([q.time, t]); }, step() { if (--this.end > 0) return true; this.notes = null; return false; } }; for (let t = 0; t < minutes * 60; t += .1) q.step(.1, typeof kind === 'function' ? kind(t) : kind); return starts; };
  assert.equal(run(null, 120, 1).length, 0); assert.equal(run('sea', 240, 2, false).length, 0); assert.equal(run((t) => t % 40 < 30 ? 'sea' : null, 240, 3).length, 0);
  for (let seed = 1; seed < 6; seed++) for (const kind of ['sea', 'air']) { const s = run(kind, 240, seed); assert.ok(s.length > 1 && s.length < 16, `${s.length} pieces in four hours`); s.forEach(([t, k], i) => assert.ok(i ? t - s[i - 1][0] > 900 && (kind === 'air' || k !== s[i - 1][1]) : kind === 'air' ? t > 105 && t < 140 : t > 300)); }
});
test('in the air music comes after two minutes, fades in slowly, goes softly on landing, and stops when switched off', () => {
  const fly = (kind, seconds, off = Infinity) => { let gain = 0; const q = new Quietly({ players: [], bus: { music: {} }, to(_, v) { gain = v; } }, () => .5), out = []; q.p = q.disc = { ready: true, notes: null, begin(t) { this.notes = [t]; }, step: () => true }; for (let i = 0; i < seconds * 10; i++) { if (i / 10 >= off) q.on = false; q.step(.1, kind(i / 10)); if (i % 10 === 9) out.push(gain); } return out; };
  assert.equal(Math.max(...fly((t) => t % 100 < 90 ? 'air' : null, 1800)), 0);                                            // short hops stay silent
  const g = fly((t) => t < 200 ? 'air' : null, 230), from = g.findIndex((v) => v > 0); assert.ok(from > 105 && from < 140, `starts after ${from} s`); assert.ok(g[from + 8] < .15 && g[from + 28] === 1); for (let i = 1; i < g.length; i++) assert.ok(Math.abs(g[i] - g[i - 1]) < .3, `a jump at ${i} s`);
  assert.ok(g[202] > .5 && g[211] === 0); const o = fly(() => 'air', 600, 180); assert.equal(o[179], 1); assert.equal(Math.max(...o.slice(189)), 0);
});

test('a song tells its name once, when it can be heard, and a piece without a name says nothing', () => { const SONG = SONGS[0];
  const run = (song, off = Infinity) => { const q = new Quietly({ players: [], bus: { music: {} }, to() {} }, () => .5), told = []; let gone = 0; q.p = q.disc = { song, ready: true, step: () => true, begin() {}, stop() {} }; q.tell = (p) => { q.told = true; told.push([q.level, p.song.title]); q.line = () => { gone++; }; }; q.time = 1e4;
    for (let t = 0; t < 300; t++) { if (t > off) q.on = false; q.step(1, 'air'); } return { told, gone }; };
  const a = run(SONG); assert.equal(a.told.length, 1); assert.ok(a.told[0][0] > .3 && a.told[0][0] < .6, `told at ${a.told[0][0]}`); assert.equal(a.gone, 0);
  assert.equal(run(SONG, 200).gone, 1, 'the name stays after the music is switched off'); assert.equal(run(SONG, 1).told.length, 0, 'a name without music'); assert.equal(run(undefined).told.length, 0);
  assert.deepEqual(wrongSongs(SONGS, SONGS.filter((q) => q.stored).map((q) => `public/music/${q.file}.bin`), readFileSync('CREDITS.md', 'utf8')), [], 'the corner of the screen and CREDITS.md name somebody else');
});
test('the recording is fetched only on a longer flight, never on a slow connection, and a flight without it stays silent', () => {
  const fly = (seconds, on = true) => { let asked = 0; const q = new Quietly({ players: [], bus: { music: {} }, to() {} }, () => .5); q.on = on; q.record = () => { asked++; return { ready: false }; }; for (let i = 0; i < seconds * 10; i++) q.step(.1, 'air'); return [asked, q.playing]; };
  assert.deepEqual(fly(20), [0, false]); assert.deepEqual(fly(900), [1, false]); assert.deepEqual(fly(900, false), [0, false]);
  assert.ok(spare(undefined)); assert.ok(spare({ effectiveType: '4g' })); for (const c of [{ saveData: true, effectiveType: '4g' }, { effectiveType: '3g' }, { effectiveType: 'slow-2g' }]) assert.ok(!spare(c));
});
test('a resting sound stays silent until somebody wakes it to listen', () => {
  const m = new Mixer(); m.table = { gull: { reach: 1 }, car: { reach: 1 } }; assert.equal(m.recipe('gull'), undefined); assert.ok(m.recipe('car')); m.woken = new Set(['gull']); assert.ok(m.recipe('gull')); assert.ok(m.rests('crow')); m.woken = new Set(['all']); assert.ok(!m.rests('crow'));
  for (const n of RESTING) assert.ok(new Mixer().rests(n), n);
});
test('nothing rattles, ticks or hums under a bike or scooter', () => {
  const s = new Mixer(); for (const n of ['tyre-stone', 'tyre-boards', 'freewheel', 'motor']) assert.ok(s.rests(n), n); for (const g in WHEELS) { assert.ok(!s.rests(`tyre-${g}`)); assert.ok(!RECIPES[`tyre-${g}`], 'never the recording and one made in code'); }
});
test('the recorded wheel is fetched once, when its ground is first ridden on, and stays silent where it is not to be had', async (t) => {
  const before = globalThis.OfflineAudioContext, tone = new Float32Array(9 * RATE).map((_, i) => Math.sin(i * .3) * (i > 1e5 ? .4 : .2)); t.after(() => { globalThis.OfflineAudioContext = before; });
  globalThis.OfflineAudioContext = class { decodeAudioData() { return Promise.resolve({ getChannelData: () => tone }); } };
  const got = [], beds = {}, s = new Mixer(), w = new Wheels(s, async (g) => { got.push(g); return new ArrayBuffer(8); }); s.bed = (n, gain, o) => { beds[n] = { gain, ...o }; };
  w.step('stone', 6); w.step('asphalt', .1); w.step(0, 6); assert.deepEqual(got, []); for (let i = 0; i < 5; i++) w.step('asphalt', 6); await new Promise((r) => { setTimeout(r); });
  assert.deepEqual(got, ['asphalt']); const lost = new Mixer(), q = new Wheels(lost, async () => { throw new Error('offline'); }); await q.fetch('asphalt'); assert.equal(lost.recipe('tyre-asphalt'), undefined); const d = cook('tyre-asphalt', s.recipe('tyre-asphalt')); assert.ok(d.length > 7 * RATE && Math.abs(20 * Math.log10(rms(d)) - WHEELS.asphalt.level) < .5);
  assert.ok(Math.abs(d[0] - d.at(-1)) < .06, 'the end meets the beginning'); let last = 0; for (const v of [1, 3, 6, 10, 14]) { w.step('asphalt', v); const n = beds['tyre-asphalt'].gain; assert.ok(n > last && n < 1); last = n; }
  w.step('gravel', 6); assert.equal(beds['tyre-asphalt'].gain, 0);
});
test('a recording is small, lies in its folder and is credited as free for everybody', () => {
  const limit = { clipKB: 60, clipsKB: 100, musicKB: 2000, musicsKB: 4000 }, say = (name, credits, KB = 50) => wrongSounds([{ name, KB, sound: true }], credits, limit).length, link = 'https://example.org/a', f = 'public/sounds/crow-1.bin';
  assert.equal(say(f, `\`${f}\` by A, ${link}, CC0`), 0); assert.equal(say(f, `\`${f}\` by A, ${link}, CC0`, 61), 1); assert.equal(say(f, `\`${f}\` by A, ${link}, CC BY 4.0`), 1); assert.equal(say(f, `\`${f}\` by A, CC0`), 1); assert.equal(say(f, ''), 1); assert.equal(say('src/crow.mp3', 'src/crow.mp3 https://a.org CC0'), 1);
  assert.equal(wrongSounds([1, 2, 3].map((i) => ({ name: `public/sounds/a${i}.bin`, KB: 50, sound: true })), [1, 2, 3].map((i) => `public/sounds/a${i}.bin ${link} CC0`).join('\n'), limit).length, 1);
  const b = (...v) => Buffer.from([...v, ...Array(16).fill(0)]); assert.ok(isSound('a.ogg', b(0))); assert.ok(isSound('a.bin', b(0x49, 0x44, 0x33, 4))); assert.ok(isSound('a.bin', b(0xff, 0xfb, 0x90, 0))); assert.ok(!isSound('a.bin', b(0x1f, 0x8b, 8, 0))); assert.ok(!isSound('a.js', b(0x2f, 0x2f)));
});

test('a delayed or uncooked sound leaves the last voice free until it can play', () => {
  const s = new Mixer(), at = { x: 0, y: 0 }, c = s.c = { state: 'running', currentTime: 0 };
  s.slots = 1; s.table = RECIPES; s.dull = { nature: {}, city: {} };
  let ready = false;
  s.buffer = (name) => name === 'car' || ready;
  s.wire = (v) => { v.node = { g: {}, f: {}, s: {}, p: {}, end: c.currentTime + .24 }; };
  s.cut = (v) => { v.node = null; };
  const car = s.voice('car', { ...at, gain: .1 }), hit = s.play('land', { ...at, wait: .5 });
  s.mix(.1); assert.ok(car.node); assert.ok(!hit.node);
  c.currentTime = .5; s.mix(.1); assert.ok(car.node); assert.ok(!hit.node);
  ready = true; c.currentTime = .6; s.mix(.1); assert.ok(!car.node); assert.ok(hit.node);
  c.currentTime = .9; s.mix(.1); assert.ok(car.node); assert.deepEqual(s.voices, [car]);
});

test('a steady target needs one automation event, including when it is zero', () => {
  const s = new Mixer(), values = [], p = { setTargetAtTime(v) { values.push(v); } };
  s.c = { currentTime: 0 };
  for (const v of [0, 0, .5, .5, .5, 0, 0]) { s.to(p, v); s.c.currentTime += 1 / 60; }
  assert.deepEqual(values, [0, .5, 0]);
});

test('shoe contacts and landings vary without clipping, and repeated steps do not play the same buffer twice', () => {
  const s = new Mixer(); s.c = { state: 'running', currentTime: 0 }; s.table = RECIPES;
  for (const n of ['step-stone', 'step-boards', 'step-gravel', 'step-sand', 'step-grass', 'land']) {
    let previous;
    for (let i = 0; i < 4; i++) {
      const d = cook(n, s.recipe(n), i);
      assert.ok(d.length < RATE * .35 && d.every((v) => Math.abs(v) < .9));
      assert.equal(Math.abs(d[0]) + Math.abs(d.at(-1)), 0);
      assert.notDeepEqual(d, previous); previous = d;
    }
    let last;
    for (let i = 0; i < 20; i++) {
      const v = s.play(n, { x: 0, y: 0 });
      assert.notEqual(v.variant, last); last = v.variant;
      s.play('air-brake', { x: 0, y: 0 });
    }
  }
});

test('rain follows the direction of the shore and trees, and shelter cuts out both', () => {
  const s = new Mixer(), pans = {}, a = new Around(s, {});
  s.c = {}; s.bed = (name, g, opts) => { if (g) pans[name] = opts?.pan; else delete pans[name]; };
  a.look = () => {}; a.water = [{ d: 2, a: Math.PI / 2 }]; a.treeAt = [0, -.8]; a.trees = 1;
  const update = () => a.update(.1, { v: 0 }, { rain: 1, wet: 1, hour: 12, light: { rise: 6, set: 18 } });
  update(); assert.ok(pans['rain-water'] < 0 && pans['rain-leaves'] > 0);
  s.ear.a = Math.PI; update(); assert.ok(pans['rain-water'] > 0 && pans['rain-leaves'] < 0);
  a.roof = 1; update(); assert.ok(!('rain-water' in pans) && !('rain-leaves' in pans) && 'rain-roof' in pans);
});

test('muted flights skip the recording and landing by the sea still fades it out', () => {
  const s = { players: [], bus: { music: {} }, to() {}, on: false, volume: { all: 1 } };
  const q = new Quietly(s, () => .5);
  let fetched = 0, stopped = 0;
  q.record = () => { fetched++; return { ready: true, begin() {}, step: () => true, stop() { stopped++; } }; };
  const fly = (kind, seconds) => { for (let i = 0; i < seconds * 10; i++) q.step(.1, kind); };
  fly('air', 160); s.on = true; s.volume.all = 0; fly('air', 160); assert.equal(fetched, 0);
  s.volume.all = 1; fly('air', 30); assert.equal(fetched, 1); assert.equal(q.level, 1);
  fly('sea', 10); assert.equal(stopped, 1); assert.equal(q.level, 0); assert.equal(q.playing, false);
});

const settle = () => new Promise((r) => { setTimeout(r); });
const shelf = (names, { fail = () => false, at = 'https://songs.example/', now = () => 0, longest = 10, rnd = dice(5) } = {}) => {
  const asked = [], signals = [], songs = names.map((f) => ({ file: f.replace('*', ''), stored: f.endsWith('*'), minutes: 4 }));
  const read = async (song, signal) => { asked.push(song.file); signals.push(signal); if (fail(song.file)) throw new Error('offline'); return new ArrayBuffer(8); };
  return { disc: new Recording({ c: { currentTime: 0 } }, null, { songs, at, now, longest, rnd, read }), asked, signals };
};
const decoded = (t, make = async () => ({ duration: 1 })) => { const old = globalThis.OfflineAudioContext; t.after(() => { if (old) globalThis.OfflineAudioContext = old; else delete globalThis.OfflineAudioContext; }); globalThis.OfflineAudioContext = class { decodeAudioData(d) { return make(d); } }; };

test('songs come one at a time, whole before they start, and none again before the others were heard', async (t) => { decoded(t);
  const { disc, asked } = shelf(['a*', 'b', 'c', 'd']), heard = []; assert.equal(disc.ready, false, 'nothing plays before it is here');
  for (let i = 0; i < 12; i++) { disc.fetch(); disc.fetch(); await settle(); assert.equal(asked.length, i + 1, 'asked for one song only'); assert.equal(disc.ready, false); await settle(); assert.ok(disc.ready); heard.push(disc.song.file); disc.begin(); assert.equal(disc.data, null, 'the file is let go once it plays'); disc.fetch(); assert.equal(asked.length, i + 1, 'no second song beside the one that plays'); disc.stop(); assert.equal(disc.b, null); }
  for (let i = 0; i < 12; i += 4) assert.deepEqual(heard.slice(i, i + 4).sort(), ['a', 'b', 'c', 'd']); for (let i = 1; i < 12; i++) assert.notEqual(heard[i], heard[i - 1]);
});
test('where a song can not be had one that comes with the game steps in, and without that there is silence and a later try', async (t) => { decoded(t);
  const away = shelf(['a*', 'b', 'c'], { fail: (f) => f !== 'a', rnd: () => .99 }); for (let i = 0; i < 4; i++) { await settle(); away.disc.fetch(); } assert.deepEqual(away.asked, ['c', 'a']); assert.equal(away.disc.ready, false); await settle(); assert.ok(away.disc.ready); assert.equal(away.disc.song.file, 'a');
  let time = 0; const off = shelf(['a*', 'b'], { fail: () => true, rnd: () => .99, now: () => time }); for (let i = 0; i < 50; i++) { await settle(); off.disc.fetch(); } assert.deepEqual(off.asked, ['b', 'a']); assert.equal(off.disc.ready, false); time = 301e3; off.disc.fetch(); await settle(); assert.equal(off.asked.length, 3);
  const none = shelf(['a*', 'b'], { at: '' }); for (let i = 0; i < 3; i++) { await settle(); assert.ok(!none.disc.ready); await settle(); assert.ok(none.disc.ready); none.disc.begin(); none.disc.stop(); none.disc.fetch(); } assert.ok(none.asked.every((f) => f === 'a'), 'asked for a song that lies nowhere');
});
test('a broken file counts as one that can not be had', async (t) => { let n = 0; decoded(t, async () => { if (!n++) throw new Error('not a song'); return { duration: 1 }; });
  const { disc, asked } = shelf(['a*', 'b'], { rnd: () => .99 }); await settle(); assert.ok(!disc.ready); await settle(); assert.ok(!disc.ready); disc.fetch(); await settle(); assert.deepEqual(asked, ['b', 'a']); assert.ok(!disc.ready); await settle(); assert.ok(disc.ready);
});
test('music switched off stops a download and lets go of what is here, and a light visit or a small phone loads less', async (t) => { decoded(t);
  const { disc, asked, signals } = shelf(['a*']); disc.drop(); assert.ok(signals[0].aborted); await settle(); assert.equal(disc.data, null); assert.equal(disc.ready, false); disc.fetch(); await settle(); assert.equal(asked.length, 2); disc.drop(); assert.equal(disc.data, null);
  const q = new Quietly({ players: [], bus: { music: {} }, to() {} }, () => .5); let dropped = 0; q.disc = { ready: false, drop() { dropped++; } }; q.on = false; q.step(1, 'air'); assert.equal(dropped, 1);
  assert.deepEqual(shelf(['a*'], { longest: 3 }).asked, []); const was = globalThis.game; t.after(() => { globalThis.game = was; }); globalThis.game = { spare: 1 }; assert.deepEqual(shelf(['a*']).asked, []);
});
test('a song from elsewhere comes from the one address, tells nothing about the visitor, and may not be huge', async (t) => {
  const old = globalThis.fetch, calls = []; t.after(() => { globalThis.fetch = old; }); let size = 10; globalThis.fetch = async (url, how) => { calls.push([url, how]); return new Response(new Uint8Array(10), { headers: { 'content-length': `${size}` } }); };
  const song = { file: 'x', minutes: 3 }; assert.equal((await fetched(song, null, 'https://songs.example/v1/')).byteLength, 10); assert.equal(calls[0][0], 'https://songs.example/v1/x.mp3'); assert.equal(calls[0][1].credentials, 'omit'); assert.equal(calls[0][1].referrerPolicy, 'no-referrer');
  size = 9e6; await assert.rejects(fetched(song, null, 'https://songs.example/v1/'), /too large/); assert.match(policy('', 'https://songs.example/v1/', '', ''), /connect-src 'self' https:\/\/songs\.example;/); assert.match(policy('', '', '', ''), /connect-src 'self';/);
});
test('every song is listed, credited and where it should be', () => {
  const say = (songs, names, credits, at) => wrongSongs(songs, names, credits, at).length, one = { file: 'a', stored: true, minutes: 3, title: 'T', by: 'B', played: 'P' }, two = { file: 'b', minutes: 3, title: 'U', by: 'C' }, A = '- B, T, played by P, public domain, https://example.org/a `public/music/a.bin`', B = '- C, U, CC0, https://example.org/b `b.mp3`';
  assert.equal(say([one, two], ['public/music/a.bin'], `${A}\n${B}`, 'https://x.example/'), 0); assert.equal(say([one, two], ['public/music/a.bin'], A, ''), 1); assert.equal(say([one], [], A, ''), 1); assert.equal(say([one], ['public/music/a.bin', 'public/music/z.bin'], A, ''), 1);
  assert.equal(say([one], ['public/music/a.bin'], A.replace('by P', 'by Q'), ''), 1); assert.equal(say([one], ['public/music/a.bin'], A.replace('public domain', 'CC BY'), ''), 1); assert.equal(say([one], ['public/music/a.bin'], A, 'http://x.example/'), 1); assert.equal(say([two], [], B, 'https://x.example/'), 1);
});

test('flight music decodes on demand and a late result cannot survive landing', async (t) => {
  const pending = [];
  const old = globalThis.OfflineAudioContext;
  t.after(() => { if (old) globalThis.OfflineAudioContext = old; else delete globalThis.OfflineAudioContext; });
  globalThis.OfflineAudioContext = class {
    decodeAudioData() { return new Promise((resolve) => pending.push(resolve)); }
  };
  const disc = new Recording({}, Promise.resolve(new ArrayBuffer(1)));
  await Promise.resolve(); assert.equal(pending.length, 0);
  assert.equal(disc.ready, false); assert.equal(disc.ready, false); assert.equal(pending.length, 1);
  disc.stop(); assert.equal(disc.ready, false); assert.equal(pending.length, 1);
  pending[0]({}); await Promise.resolve(); assert.equal(disc.ready, false); assert.equal(pending.length, 2);
  pending[1]({}); await Promise.resolve(); assert.equal(disc.ready, true);
  disc.stop(); assert.equal(disc.b, null);
});

test('a delayed horn behind a building sounds muffled from its first sample', () => {
  const s = new Mixer();
  s.c = { state: 'running', currentTime: 0 }; s.table = RECIPES; s.dull = { nature: {}, city: {} };
  s.between = () => 1; s.buffer = () => true;
  s.wire = (v) => { assert.equal(v.hidden, 1); v.node = { g: {}, f: {}, s: {}, p: {}, end: 5 }; };
  const horn = s.play('ship-horn', { x: 343, y: 0 });
  s.mix(.1); assert.ok(!horn.node);
  s.c.currentTime = 1; s.mix(.1); assert.ok(horn.node);
});

test('steps follow the walking camera, alternate feet and stay quiet in the air and on the tour', () => {
  const s = new Mixer(), a = new Around(s, {}), played = [];
  s.play = (name, at) => played.push({ name, ...at });
  const me = { x: 0, y: 0, z: 0, a: 0, walk: true, v: 1.67, dist: 0 };
  const walk = (seconds, wet = 0) => {
    for (let i = 0; i < 60 * seconds; i++) { a.steps(me, { wet }); me.dist += me.v / 60; }
  };
  walk(10);
  assert.equal(played.length, 18);
  assert.ok(played.every((p, i) => p.name === 'step-asphalt' && (i % 2 ? p.y > 0 : p.y < 0)));
  const count = played.length;
  me.auto = true; walk(2); me.auto = false; me.air = true; walk(2); me.air = false;
  me.v = 0; walk(1); assert.equal(played.length, count);
  me.v = 5; walk(1, 1);
  assert.equal(played.at(-1).name, 'step-wet');
  assert.ok(played.at(-1).gain > played[0].gain && played.at(-1).rate > played[0].rate);
  a.roof = 1; walk(1, 1); assert.equal(played.at(-1).name, 'step-asphalt');
  a.under = 'grass'; a.roof = 0; walk(1, 1); assert.equal(played.at(-1).name, 'step-grass');
});

test('an atrium shelters only its footprint below the roof and is never a shop', () => {
  const s = new Mixer(), a = new Around(s, { city: { tiles: new Map() }, man: {} });
  a.halls.push({ atrium: [[0, 0], [14, 0], [10, 30], [0, 30]], z: 35 });
  const at = (x, z) => {
    a.turn = 6; a.look({ x, y: 20, z }, { hour: 12 });
    assert.equal(a.rooms.length, 0);
    return [a.atrium, a.roof];
  };
  assert.deepEqual(at(6, 1), [true, 1]);
  assert.deepEqual(at(13, 1), [false, 0]);
  assert.deepEqual(at(6, 36), [false, 0]);
  a.room = 1; assert.deepEqual(at(19, 1), [false, 1]);
});

test('the two reflections are shared, fade through the door and disconnect outside', () => {
  let delays = 0, detached = 0;
  const node = () => ({ gain: { setTargetAtTime() {} }, frequency: {}, Q: {}, delayTime: {}, pan: {},
    connect(out) { return out; }, disconnect() { detached++; } });
  const s = new Mixer();
  s.bus = { ride: node() }; s.all = node();
  s.c = { currentTime: 0, createGain: node, createBiquadFilter: node, createStereoPanner: node,
    createDelay() { delays++; return node(); } };
  s.hall(false, 0); assert.equal(delays, 0);
  s.hall(true, 1); s.hall(false, 2); s.hall(true, 2.3);
  assert.equal(delays, 2); assert.equal(detached, 0);
  s.hall(false, 4); assert.equal(detached, 2); assert.equal(s.reflections, null);
});

test('all dry and wet footstep variants fit in a megabyte together', () => {
  let bytes = 0;
  for (const [name, recipe] of Object.entries(RECIPES)) if (name.startsWith('step-')) {
    for (let i = 0; i < 4; i++) {
      const samples = cook(name, recipe, i);
      assert.ok(samples.every((x) => Math.abs(x) < .9));
      assert.equal(Math.abs(samples[0]) + Math.abs(samples.at(-1)), 0);
      bytes += samples.byteLength;
    }
  }
  assert.ok(bytes > 0 && bytes < 1000000);
});

test('footsteps stay soft and grow quicker and a little stronger from slow walking through sprinting', (t) => {
  t.mock.method(Math, 'random', () => .5);
  let last = { gain: 0, rate: 0, count: 0 };
  for (const speed of [2, 6, 12, 18, 40]) {
    const s = new Mixer(), a = new Around(s, {}), steps = [];
    s.play = (_, at) => steps.push(at);
    const v = speed / 3.6;
    for (let i = 0; i < 600; i++) a.steps({ x: 0, y: 0, walk: true, v, dist: i * v / 60 }, { wet: 0 });
    const { gain, rate } = steps[0];
    assert.ok(gain > last.gain && rate > last.rate && steps.length > last.count);
    assert.ok(steps.every((p) => p.gain < (speed <= 6 ? .22 : .43)));
    last = { gain, rate, count: steps.length };
  }
});

test('a gust needs real trees and wind, and shares long pauses with water at a nearby hull', () => {
  const s = new Mixer(), played = [], sky = { w: 80, h: 80, e: [-80, -80], sea: 0, roofOf: () => 0, built: () => 0, stands: () => 13 };
  const a = new Around(s, { skyline: sky, man: { boats: [18, 2, 0, 0, 0, 0, -6, 1, 0, 0, 0, 0] } });
  const me = { x: 0, y: 0, z: 2, v: 0 }, w = { hour: 12, day: 90, light: { rise: 5, set: 20 }, rain: 0, wind: 5 };
  s.play = (name, at) => { if (name === 'hull' || name === 'canopy') played.push([name, at]); };
  const tick = () => a.events(.1, me, w, 1, 1);
  for (const n of ['hull', 'canopy', 'land']) { assert.ok(!s.rests(n)); assert.ok(!RECIPES[n].loop); }
  a.next.detail = 0; a.turn = 2; a.look(me, w); tick();
  assert.equal(a.trees, 0); assert.equal(played.length, 0);
  sky.built = () => 8; a.turn = 2; a.look(me, w);
  w.wind = 0; tick(); w.wind = 5; a.roof = 1; tick(); a.roof = 0;
  me.fly = true; tick(); me.fly = false; w.rain = .6; tick(); w.rain = 0;
  assert.equal(played.length, 0);
  tick(); assert.equal(played[0][0], 'canopy'); assert.equal(played[0][1].x, 4);
  a.turn = 5; a.look(me, w);
  for (let i = 0; i < 150; i++) tick();
  assert.equal(played.length, 1);
  a.next.detail = 0; tick();
  assert.equal(played[1][0], 'hull'); assert.equal(played[1][1].x, -6);
});
