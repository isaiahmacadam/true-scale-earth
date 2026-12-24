// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Lights that go up for a season: on the right days, in every city that has some, with a source or an honest guess for each, and steady.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { up, upNow, dice, pick, shown, porchLines, roofLines } from '../src/life/festive.js';
const at = (f) => new URL(`../${f}`, import.meta.url), text = (f) => readFileSync(at(f), 'utf8'), CITIES = readdirSync(at('cities/')).filter((c) => existsSync(at(`cities/${c}/festive/`))), read = (c) => readdirSync(at(`cities/${c}/festive/`)).map((f) => { const s = JSON.parse(text(`cities/${c}/festive/${f}`)); assert.equal(f, `${s.id}.json`, 'the file has the name of its id'); return s; });

test('a season has both its days in it and may run over the new year', () => {
  const s = { from: [11, 27], to: [1, 1] }; for (const [m, d, on] of [[11, 26, false], [11, 27, true], [12, 24, true], [12, 31, true], [1, 1, true], [1, 2, false], [7, 1, false]]) assert.equal(up(s, m, d), on, `${m}/${d}`);
  assert.ok(up({ from: [10, 1], to: [10, 31] }, 10, 31)); assert.ok(!up({ from: [10, 1], to: [10, 31] }, 11, 1));
});
test('Vancouver has its Christmas lights up from the middle of November until January 1, every year', () => {
  const all = read('vancouver'), on = (y, m, d) => upNow(all, m, d, y).find((s) => s.id === 'christmas'); for (const y of [2026, 2027, 2031]) { for (const [m, d] of [[11, 15], [12, 24], [12, 25], [1, 1]]) assert.ok(on(y, m, d)); for (const [m, d] of [[11, 14], [1, 2], [6, 1]]) assert.ok(!on(y, m, d)); assert.ok(!on(y, 11, 26).tree && on(y, 11, 26).streets.length > 5 && on(y, 11, 27).tree, 'the big tree keeps its own day'); }
});
test('a holiday that moves has its days for each year', () => {
  const s = { dates: { 2027: [[2, 6], [2, 20]], 2028: [[12, 28], [1, 4]] } }; for (const [y, m, d, on] of [[2027, 2, 5, false], [2027, 2, 6, true], [2027, 2, 20, true], [2027, 2, 21, false], [2026, 2, 10, false], [2028, 2, 10, false], [2028, 12, 27, false], [2028, 12, 31, true], [2028, 1, 2, false], [2029, 1, 4, true], [2029, 1, 5, false]]) assert.equal(up(s, m, d, y), on, `${y}/${m}/${d}`);
});
test('parts with days of their own come and go inside the season, and only then is anything built anew', () => {
  const l = [{ id: 'a', from: [10, 1], to: [10, 31], homes: {}, sails: { to: [10, 9] }, strings: [{ from: [10, 20] }, { n: 1 }] }], at = (d) => upNow(l, 10, d, 2026)[0]; assert.ok(at(9).sails && !at(10).sails && at(10).homes); assert.deepEqual([at(5), at(20)].map((s) => s.strings.length), [1, 2]); assert.equal(at(10).key, at(19).key); assert.equal(new Set([5, 10, 20].map((d) => at(d).key)).size, 3); assert.equal(l[0].strings.length, 2, 'the data stays as it is');
});
// what a file has to have. The example in the guide goes through the same.
const honest = (c, seasons) => {
  for (const s of seasons) {
    const { colours = {} } = s; for (const l of Object.values(colours)) for (const v of l) assert.ok(v.length === 3 && v.every((n) => n >= 0 && n <= 1) && Math.max(...v) >= .8, `${c}, ${s.id}: a colour is three numbers from 0 to 1, the largest at least .8`);
    assert.ok(s.id && s.name, `${c}: a season needs an id and a name`); assert.ok(s.dates || s.from && s.to, `${c}, ${s.name}: when is it? from and to, or dates`);
    for (const e of [s, s.tree, s.sails, s.homes, s.balconies, ...(s.streets || []), ...(s.strings || [])].filter(Boolean)) {
      const what = `${c}, ${s.name}, ${e.street || e.id || 'a part'}`; assert.ok(e.guess || e.source && e.looked, `${what} needs a source with the day you read it, or a guess`); if (e.source) { assert.match(e.source, /^https:\/\//, what); assert.match(e.looked, /^\d{4}-\d\d-\d\d$/, what); }
      if (e !== s) for (const k of e.colours ? Object.keys(e.colours) : [e.lights, e.star_light, e.garland].flat().filter(Boolean)) assert.ok(colours[k], `${what}: there is no colour named ${k}`); for (const [from, to] of [[e.from, e.to], ...Object.values(e.dates || {})]) for (const d of [from, to]) if (d) assert.ok(d[0] >= 1 && d[0] <= 12 && d[1] >= 1 && d[1] <= 31, `${what}: a day is [month, day]`); if (e.between) assert.ok(e.between.length === 2 && e.between.every((p) => p.length === 3), `${what}: between two points [east, north, height]`);
    }
  }
  for (let y = 2026; y < 2032; y++) for (let m = 1; m <= 12; m++) for (let d = 1; d <= 31; d++) {
    const on = upNow(seasons, m, d, y), day = `${c}, ${y}-${m}-${d}`, share = (k) => on.reduce((n, s) => n + (s[k]?.share || 0), 0), streets = on.flatMap((s) => [...new Set((s.streets || []).map((e) => e.street))]); if (!on.length) continue;
    assert.ok(share('homes') <= .25 && share('balconies') <= .1, `${day}: most homes and balconies stay dark`); assert.ok(on.filter((s) => s.sails).length < 2, `${day}: two seasons want the same sails`); assert.equal(new Set(streets).size, streets.length, `${day}: two seasons want the same street`);
  }
};
test('every holiday in the data has its days, a source or an honest guess for each part, colours that exist, and nothing overdone', () => { assert.ok(CITIES.length); for (const c of CITIES) honest(c, read(c)); });
test('two holidays can be up together, but not in the same street or on more homes than one', () => {
  const s = (id, more) => ({ id, name: id, from: [10, 20], to: [11, 2], guess: 'made up', colours: { a: [[1, .5, 0]] }, ...more }), home = (share) => ({ homes: { share, colours: { a: 1 }, guess: 'made up' } }), street = { streets: [{ street: 'Main Street', colours: { a: 1 }, guess: 'made up' }] };
  assert.equal(upNow([s('x'), s('y')], 10, 31, 2026).length, 2); honest('x', [s('x', home(.1)), s('y', { ...home(.1), ...street })]); assert.throws(() => honest('x', [s('x', home(.2)), s('y', home(.2))]), /stay dark/); assert.throws(() => honest('x', [s('x', street), s('y', street)]), /same street/); assert.throws(() => honest('x', [{ ...s('x'), guess: undefined }]), /needs a source/);
});
test('the example in docs/HOLIDAYS.md works as it stands', () => { const s = JSON.parse(text('docs/HOLIDAYS.md').match(/```json\n([\s\S]*?)```/)[1]); honest('the guide', [s]); assert.equal(upNow([s], 2, 6, 2027).length, 1); assert.equal(upNow([s], 2, 21, 2027).length, 0); });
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
