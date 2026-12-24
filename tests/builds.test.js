// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Who has which build: runners are mostly slender, passers-by are a full mix, and every city uses the four words that the models carry.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { BUILDS, LIKELY, dress } from '../src/life/wardrobe.js';
import { People } from '../src/life/people.js';

const root = new URL('../cities/', import.meta.url), cities = readdirSync(root).filter((c) => existsSync(new URL(`${c}/people.json`, root))), WORDS = ['slender', 'average', 'muscular', 'heavy'];
const place = JSON.parse(readFileSync(new URL('vancouver/people.json', root)));
// somebody is added the way the game does it, without a street
const crowd = (place) => { let n = 1; const P = Object.create(People.prototype); return Object.assign(P, { place, temp: 12, rain: 0, list: [], rnd: () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, height: () => 0, clipTo() {}, pose() {}, bare() {} }); };
const line = { line: { at: (s, o, q) => Object.assign(q, { x: 0, y: 0, a: 0 }) } };
const shares = (P, role, what, n = 4000) => { const c = Object.fromEntries(WORDS.map((w) => [w, 0])); for (let i = 0; i < n; i++) { const p = P.add(role, line, 0, 1, what); if (!p.child) c[p.build] += 1 / n; } return c; };

test('every list of builds uses the four words and makes a whole', () => {
  assert.deepEqual(Object.keys(BUILDS), WORDS);
  for (const [name, all] of [['wardrobe.js', LIKELY], ...cities.map((c) => [c, JSON.parse(readFileSync(new URL(`${c}/people.json`, root))).builds || {}])]) for (const [who, l] of Object.entries(all)) {
    for (const [w, n] of Object.entries(l)) { assert.ok(WORDS.includes(w), `${name}, ${who}: ${w}`); assert.ok(n >= 0, `${name}, ${who}, ${w}: ${n}`); }
    assert.ok(Math.abs(Object.values(l).reduce((a, b) => a + b, 0) - 1) < .001, `${name}, ${who}: the shares don't make 1`);
    if (who === 'anyone') for (const w of WORDS) assert.ok(l[w] >= .08, `${name}: hardly anybody is ${w}, ordinary passers-by are a full mix`);
  }
});

test('runners are mostly slender but not all alike, and passers-by are a full mix', () => {
  for (const city of [place, {}]) { const P = crowd(city);
    for (const [role, what] of [['jog'], ['jog', 'run']]) { const c = shares(P, role, what); assert.ok(c.slender > .6 && c.slender < .8, `${what || role}: ${JSON.stringify(c)}`); for (const w of WORDS) assert.ok(c[w] > .02, `${what || role}: nobody is ${w}`); }
    for (const role of ['walk', 'visit', 'elder', 'dog', 'police', 'gather', 'beach', 'swim']) { const c = shares(P, role); assert.ok(c.slender < .4 && Math.min(...Object.values(c)) > .08, `${role}: ${JSON.stringify(c)}`); }
    const v = shares(P, 'jog', 'volleyball'), y = shares(P, 'jog', 'yoga'); assert.ok(v.muscular > .2 && v.slender < .45, JSON.stringify(v)); assert.ok(y.slender < .4, 'a yoga class is a full mix, although it wears running clothes'); }
});

test('the build is what you see, and a child has none', () => {
  const P = crowd(place); for (let i = 0; i < 3000; i++) { const p = P.add('walk', line, 0, 1), [lo, hi] = BUILDS[p.build]; assert.ok(p.body[1] >= lo && p.body[1] <= hi, `${p.build}: ${p.body[1]}`); }
  assert.equal(P.add('child', line, 0, 1).build, ''); assert.equal(dress(Math.random, 'play', { temp: 20, rain: false }).build, '');
});
