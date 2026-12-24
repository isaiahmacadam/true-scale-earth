// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Lights that go up for a season: on the right days, in every city that has some, with a source or an honest guess for each, and steady.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { seasonOn, up, dice, pick, shown, porchLines, roofLines } from '../src/life/festive.js';
const at = (f) => new URL(`../${f}`, import.meta.url), text = (f) => readFileSync(at(f), 'utf8'), CITIES = readdirSync(at('cities/')).filter((c) => existsSync(at(`cities/${c}/festive.json`))), read = (c) => JSON.parse(text(`cities/${c}/festive.json`));

test('a season has both its days in it and may run over the new year', () => {
  const s = { from: [11, 27], to: [1, 1] }; for (const [m, d, on] of [[11, 26, false], [11, 27, true], [12, 24, true], [12, 31, true], [1, 1, true], [1, 2, false], [7, 1, false]]) assert.equal(up(s, m, d), on, `${m}/${d}`);
  assert.ok(up({ from: [10, 1], to: [10, 31] }, 10, 31)); assert.ok(!up({ from: [10, 1], to: [10, 31] }, 11, 1)); assert.equal(seasonOn(undefined, 12, 24), null);
});
test('Vancouver has its Christmas lights up until January 1, every year', () => { const { seasons } = read('vancouver'); for (const [m, d] of [[12, 24], [12, 25], [1, 1]]) assert.equal(seasonOn(seasons, m, d).id, 'christmas'); assert.equal(seasonOn(seasons, 1, 2), null); assert.equal(seasonOn(seasons, 6, 1), null); });
test('every light in the data has a source with a date or says what is guessed, and a colour that exists', () => {
  assert.ok(CITIES.length); for (const c of CITIES) { const { colours, seasons } = read(c); for (const l of Object.values(colours)) for (const v of l) assert.ok(v.length === 3 && v.every((n) => n >= 0 && n <= 1) && Math.max(...v) >= .8);
    for (const s of seasons) { assert.ok(s.id && s.name); for (const e of [s, s.tree, s.sails, s.homes, s.balconies, ...(s.streets || [])].filter(Boolean)) { assert.ok(e.guess || e.source && e.looked, `${c}: ${e.street || e.id || 'a row'} needs a source or a guess`); if (e.source) assert.match(e.source, /^https:\/\//); if (e.source) assert.match(e.looked, /^\d{4}-\d\d-\d\d$/); for (const k of typeof e.colours === 'object' ? Object.keys(e.colours) : [e.lights, e.star_light, e.garland].flat().filter(Boolean)) assert.ok(colours[k], k); }
      const same = seasons.filter((o) => o !== s && (up(o, ...s.from) || up(o, ...s.to))); assert.equal(same.length, 0, 'one season at a time'); } }
});
test('nothing overdone: most homes and balconies stay dark', () => { for (const c of CITIES) for (const s of read(c).seasons) { assert.ok((s.homes?.share || 0) <= .25); assert.ok((s.balconies?.share || 0) <= .1); } });
test('the lights are steady: time moves them with the wind and never changes how bright they are', () => {
  const t = text('src/world/festive.js'), shader = t.match(/vertexShader: `([\s\S]*?)`,\n/)[1]; assert.doesNotMatch(shader.match(/vC = .*/)[0], /uTime|lean/); assert.doesNotMatch(shader.replace('uniform float uPx, uTime,', ''), /uTime/); assert.doesNotMatch(t.match(/fragmentShader: `([\s\S]*?)` \}/)[1], /uTime/);
});
test('the same place always has the same lights, and shares come out right', () => {
  assert.equal(dice(12, 34, 1), dice(12, 34, 1)); let a = 0; const n = 4000; for (let i = 0; i < n; i++) if (pick({ a: .7, b: .3 }, dice(i * 3.7, i * 1.3)) === 'a') a++; assert.ok(Math.abs(a / n - .7) < .04, `${a / n}`); assert.equal(pick({ a: 1 }, 1), 'a');
});
test('far away there are fewer lights, never more, never none', () => { let last = 1e9; for (let d = 0; d < 2000; d += 10) { const m = shown(300, d, 26, 22); assert.ok(m <= last && m >= 22 && m <= 300); last = m; } assert.equal(shown(300, 10, 26, 22), 300); assert.equal(shown(8, 900, 26, 22), 8); });
test('lights on a house hang on its porch and along its roof', () => {
  const h = { x: 0, y: 0, a: 0, front: 10, deep: 2, wide: 5, up: .8, shift: 0, eave: 6, roof: 1, ends: 3, mid: [-6, 0], ridge: 0, rise: 2.5, along: 6, run: 4 }, ground = () => 10;
  for (const kind of [0, 1, 2, 3]) for (const [a, b] of porchLines({ ...h, kind }, ground)) { assert.ok(a[0] > 0 && a[0] < 2.2, 'in front of the house'); assert.ok(a[2] > 12 && a[2] < 16 && Math.abs(a[2] - b[2]) < .01); assert.ok(Math.abs(a[1] - b[1]) > 1.5 && Math.abs(a[1] - b[1]) <= 5); }
  const gable = roofLines(h); assert.equal(gable.length, 2); assert.ok(Math.abs(gable[0][1][2] - 18.5) < .01 && gable[0][0][2] < 16.01, 'from the eaves up to the ridge'); assert.ok(gable[0][0][0] > 0 && gable[0][0][0] < .6, 'at the front, just past the wall');
  const eaves = roofLines({ ...h, ridge: Math.PI / 2, mid: [-4, 0] }); assert.equal(eaves.length, 1); assert.ok(eaves[0][0][0] > 0 && eaves[0][0][0] < .6); assert.equal(roofLines({ ...h, roof: 0 }).length, 0);
});
