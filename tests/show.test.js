// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { SHOW, Show, setColours } from '../src/world/show.js';

const files = readdirSync('cities').map((c) => `cities/${c}/lights.json`).filter((f) => existsSync(f));
const shows = files.flatMap((f) => Object.entries(JSON.parse(readFileSync(f, 'utf8'))).filter(([k]) => !k.startsWith('_') && !['dates', 'palette'].includes(k)));

test('lights change slowly, never flash and never go dark', () => {
  assert.ok(shows.length >= 2);
  for (const [name, set] of shows) {
    assert.ok(set.hold >= 20 && set.fade >= 8, `${name} changes too fast`); assert.ok(set.colours.flat().every((v) => v >= 0 && v <= 1), `${name}: a colour outside 0 to 1`);
    const s = new Show(set), round = (set.hold + set.fade) * set.colours.length; let last = s.at(0).toArray();
    for (let t = .1; t <= round * 1.2; t += .1) { const now = s.at(t).toArray(); assert.ok(Math.max(...now.map((v, i) => Math.abs(v - last[i]))) < .025, `${name} jumps after ${t.toFixed(1)} s`); assert.ok(Math.max(...now) > .3, `${name} is dark after ${t.toFixed(1)} s`); last = now; }
    assert.deepEqual(s.at(round).toArray().map((v) => +v.toFixed(3)), set.colours[0].map((v) => +v.toFixed(3)));
  }
});

test('the water gets the colour that the building shows, once for each building', () => {
  const s = new Show({ colours: [[1, 0, 0], [0, 0, 1]], hold: 20, fade: 10 }).mirrored(5, 6, 7, 8, .5); new Show({ colours: [[1, 0, 0]], hold: 20, fade: 10 }).mirrored(5, 6, 7, 8, .5);
  s.update(30); assert.deepEqual(SHOW.uShowAt.value[0].toArray(), [5, 6, 7, 8]); assert.equal(SHOW.uShowAt.value[1].z, 0); assert.deepEqual(SHOW.uShowCol.value[0].toArray(), [0, 0, .5]);
});

test('colours for a special day fade in and out again', () => {
  const s = new Show({ colours: [[1, 0, 0]], hold: 20, fade: 10 }, 'a'), other = new Show({ colours: [[0, 1, 0]], hold: 20, fade: 10 }, 'b'), at = (t) => { s.update(t); return s.now.toArray(); };
  assert.deepEqual(at(5), [1, 0, 0]); setColours([[0, 0, 1]], 'a'); assert.deepEqual(at(6), [1, 0, 0]); assert.deepEqual(at(11), [.5, 0, .5]); assert.deepEqual(at(16), [0, 0, 1]);
  other.update(16); assert.deepEqual(other.now.toArray(), [0, 1, 0]); setColours(null); at(17); assert.deepEqual(at(27), [1, 0, 0]);
});

test('every special day uses colours from the palette', () => {
  for (const f of files) { const { dates = {}, palette = {} } = JSON.parse(readFileSync(f, 'utf8')); for (const [d, { colours }] of Object.entries(dates)) { assert.match(d, /^\d\d-\d\d$/); assert.ok(colours.length && colours.every((c) => palette[c]), d); } }
});
