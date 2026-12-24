// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What people write down about the sidewalk side of buildings (cities/<city>/street/*.json, see docs/STREET-LEVEL.md): every entry says
// how we know, holds only words that pipeline/19_street.py reads, and describes one building, once. And doors come and go with distance.
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { ENTRIES, SEEN } from '../src/city/entries.js'; import { TYPES } from '../src/city/shopfronts.js'; import { Shops } from '../src/world/shops.js'; import { readShops } from './shops-read.js';

const cities = new URL('../cities/', import.meta.url), step = readFileSync(new URL('../pipeline/19_street.py', import.meta.url), 'utf8'), LOOKS = [...step.match(/KINDS_OF = dict\((.*)\)/)[1].matchAll(/(\w+)=/g)].map((m) => m[1]);
const files = readdirSync(cities).flatMap((c) => { const d = new URL(`${c}/street/`, cities); return existsSync(d) ? readdirSync(d).filter((f) => f.endsWith('.json')).map((f) => new URL(f, d)) : []; });

test('every building of an area is described in words that the pipeline knows, once, and says how we know', () => {
  const all = [];
  for (const f of files) {
    const { buildings } = JSON.parse(readFileSync(f, 'utf8')); assert.ok(statSync(f).size < 15000, `${f.pathname}: more than 15 KB`);
    for (const b of buildings) {
      const say = `${f.pathname.split('/').pop()}, building at ${b.at}`; assert.deepEqual(Object.keys(b).filter((k) => !['at', 'seen', 'guessed', 'note', 'look', 'sides', 'above'].includes(k)), [], say);
      assert.ok(b.at?.length === 2 && b.at.every(Number.isFinite), say); assert.ok(!!b.seen !== !!b.guessed, `${say}: say either seen or guessed`); if (b.seen) assert.match(b.seen, /https:\/\/\S+.*\b(1[89]|20)\d\d\b/, `${say}: a link and a year`); assert.ok(b.look || b.sides, `${say}: nothing is said`);
      if (b.look?.kind) assert.ok(LOOKS.includes(b.look.kind), say); if (b.look?.wall) assert.match(b.look.wall, /^#[0-9a-f]{6}$/, say);
      if (b.above) { assert.ok(b.above.from >= 6, `${say}: above what height`); if (b.above.kind) assert.ok(LOOKS.includes(b.above.kind), say); if (b.above.wall) assert.match(b.above.wall, /^#[0-9a-f]{6}$/, say); }
      for (const [side, doors] of Object.entries(b.sides || {})) { assert.ok(side === 'back' || side === 'street' || /^[A-Z]/.test(side), say); for (const [kind, place, no = 0] of doors) assert.ok(ENTRIES.includes(kind) && place >= 0 && place <= 1 && Number.isInteger(no), `${say}: ${kind}`); }
      for (const o of all) assert.ok(Math.hypot(o[0] - b.at[0], o[1] - b.at[1]) > 3, `${say} is there twice`); all.push(b.at);
    }
  }
});
test('a tile with nothing but doors is drawn when they are near, not from as far as shops', () => {
  const asked = [], city = { tiles: new Map([['a', { id: 'a', at: [0, 0], shops: [{ x: 0, y: 0, z: 0, type: TYPES.indexOf('lobby') }], worker: { postMessage: (m) => asked.push(m.what) }, group: { add() {}, remove() {} } }]]), mats: { shops: {} }, version: 0 }, S = new Shops(city);
  S.update(SEEN + 60, 0, 0, 12); assert.equal(asked.length, 0); S.update(SEEN - 60, 0, 0, 12); assert.equal(asked.length, 1);
});
test('a tower keeps its main door where shops fill the whole front', () => {
  const doors = readShops(new URL('../public/data/vancouver/', import.meta.url)).all.filter((s) => s.type === 'lobby');
  for (const [no, x, y] of [[625, 230, -48], [888, 212, -1], [576, 434, -167], [555, 186, -441], [1100, -131, 248]]) assert.ok(doors.some((d) => d.no === no && Math.hypot(d.x - x, d.y - y) < 4), `no main door for number ${no} at ${x}, ${y}`);
});
