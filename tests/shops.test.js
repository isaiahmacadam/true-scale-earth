// Shop fronts: the two files that hold their types match, every front is whole and sound, and none stands in another one's place.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { LOC, TYPES, buildDetails, buildShells, hours } from '../src/city/shopfronts.js'; import { readShops } from './shops-read.js';

const front = (o) => ({ a: [3, 4], t: [1, 0], o: [0, -1], W: 7, z: 10, low: 9.9, high: 9.98, top: 14.2, H: 4.2, type: 0, name: 'Test & Sons', line: 'coffee', walk: 4.5, no: 12, ground: () => 9.95, ...o });
const sound = (m) => { for (const k of ['pos', 'loc']) assert.ok(m[k].every(Number.isFinite), k); assert.ok(m.idx.every((i) => i < m.kind.length / 4)); assert.equal(m.pos.length * 4, m.kind.length * (m.mid ? 4 : 3)); assert.ok(m.text.every((t) => t.say && t.at.length === 12 && t.at.every(Number.isFinite))); };
const cities = readdirSync(new URL('../public/data', import.meta.url)).map((c) => new URL(`../public/data/${c}/`, import.meta.url)).filter((f) => existsSync(new URL('shops.bin', f))).map(readShops);

test('the pipeline and the game know the same types of shop, in the same order', () => {
  const py = readFileSync(new URL('../pipeline/11_shops.py', import.meta.url), 'utf8').match(/TYPES = dict\(([\s\S]*?)\)\nKINDS/)[1]; assert.deepEqual([...py.matchAll(/(\w+)=\(/g)].map((m) => m[1]), TYPES); for (const c of cities) { assert.deepEqual(c.types, TYPES); for (const s of c.all) assert.equal(s.tile, s.id, `${s.name} is in the file of another tile`); }
});
test('every type builds a sound front, narrow or wide, low or high, on a level or a sloping street', () => {
  for (let type = 0; type < TYPES.length; type++) for (const W of [2.6, 5, 9, 24]) for (const H of [2.8, 4.2, 5.6]) for (const low of [9.9, 9]) for (const no of [12, 13]) { const f = front({ type, W, H, top: 10 + H, low, no, name: TYPES[type] === 'vacant' ? '' : `Test ${no}` }); sound(buildShells([f])); sound(buildDetails([f])); { const { loc, pos, mid, step } = buildShells([f]); for (let i = 0; i < loc.length; i += 4) { assert.ok(Math.abs(loc[i + 2] / LOC - W) < .002 && Math.abs(loc[i + 3] / LOC - f.H) < .002, 'the room behind the glass has the size of the shop'); assert.ok(Math.abs(pos[i] * step + mid[0] - 3 - loc[i] / LOC) < .005, 'whole numbers put a corner where it belongs'); } } assert.ok(buildShells([f]).idx.length / 3 < 160, 'a shell is drawn far away too: keep it light'); }
});
test('opening hours make sense', () => { for (let i = 0; i < TYPES.length; i++) { const [a, b] = hours(i); assert.ok(a >= 0 && b <= 30 && a <= b); } });
test('no two shops share a piece of wall, and each is wide enough for a door and a window', () => {
  for (const { all: s } of cities) {
    for (const { name, W } of s) assert.ok(W > 2.5 && W < 40, `${name}: ${W} m`);
    for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) { const p = s[i], q = s[j], x = q.a[0] - p.a[0], y = q.a[1] - p.a[1]; if (Math.hypot(x, y) > 60 || p.t[0] * q.t[0] + p.t[1] * q.t[1] < .99 || Math.abs(x * p.t[1] - y * p.t[0]) > .3) continue; const u = x * p.t[0] + y * p.t[1]; assert.ok(u > p.W - .05 || u + q.W < .05, `shops ${i} and ${j} overlap`); }
  }
});
