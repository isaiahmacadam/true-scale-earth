// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The pause says which city this is and what the game is called. While you are the gull it is the gull's own game, and only then.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { words } from '../src/ui/pause.js';
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), here = { street: 'Denman Street', hood: 'English Bay', time: '4:12 PM', weather: 'clear', spot: 'x 1.0 y 2.0' }, all = (w) => JSON.stringify(w);
const cities = readdirSync(new URL('../cities/', import.meta.url)).filter((c) => existsSync(new URL(`../cities/${c}/gull.json`, import.meta.url))).map((c) => [JSON.parse(read(`cities/${c}/city.json`)).name, JSON.parse(read(`cities/${c}/gull.json`))]);

test('the pause names the city, the game, the place, the time and the exact spot', () => {
  const w = words('Vancouver', here); assert.equal(w.title, 'Vancouver'); assert.equal(w.game, 'True Scale Earth'); assert.deepEqual(w.here, ['Denman Street', 'English Bay']); assert.deepEqual(w.now, ['4:12 PM', 'Clear']); assert.equal(w.spot, here.spot);
  assert.deepEqual(words('Vancouver', { ...here, street: '' }).here, ['English Bay', '']); assert.deepEqual(words('Vancouver', { ...here, street: '', hood: '' }).here, ['Vancouver', '']);
});
test('nothing on it hints at the gull before you are it', () => { for (const [name, place] of cities) assert.doesNotMatch(all(words(name, here)), new RegExp(`gull|bird|fries|${place.name || 'gull'}`, 'i')); });
test('as the gull it is the world of that gull, and still says which city', () => {
  for (const [name, place] of cities) { const w = words(name, here, { place, lunch: { score: 37 }, best: 12 }); assert.ok(w.title.includes(place.pause?.title || place.name || 'gull')); assert.ok(all(w).includes(name)); assert.deepEqual(w.now, ['37 points', 'Best: 37']); assert.ok(w.title.length <= 20 && w.what.length <= 52 && w.go.length <= 24, 'too long for a small phone'); }
  const bare = words('Anywhere', here, { place: {}, lunch: { score: 1 }, best: 0 }); assert.equal(bare.now[0], '1 point'); for (const t of [bare.game, bare.title, bare.what, bare.go]) assert.ok(t);
});
test('it loads after the start, never lies over the photo mode, and the photo mode never shows it first', () => { const main = read('src/main.js'); assert.match(main, /loaded\.then\(\(\) => [^\n]*import\('\.\/ui\/pause\.js'\)/); assert.match(main, /function frame\(\) \{ pause\(true, true\)/); assert.match(read('src/play/photo.js'), /ui\.pause\(false\)/); });
