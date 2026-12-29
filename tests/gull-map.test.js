// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The gull of the beach on the maps: there once you have passed near it, like the seaplane, where it is now, and without a word.
// The lines that find things are taken from the game and run here.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { CityMap } from '../src/ui/map.js'; import * as names from '../src/ui/names.js';
const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), lines = src('main.js').match(/ {2}(function finds\(\) \{\n[\s\S]*?\n {2}\})\n/)[1], [, found] = src('play/seagull.js').match(/garage\.rides\.gull = \{.*? found: (\{.*?\}),/), [, MARK] = src('play/seagull.js').match(/const MARK = '([^']+)'/);
const { hypot } = Math;

function visit(kept = []) {
  const said = [], saved = [], hut = { g: { x: 0, y: 0 }, on: false }, say = (...a) => said.push(a), stalls = { gull: { home: { name: 'A gull', x: 0, y: 0 }, left: null }, helicopter: { home: { x: 900, y: 0, a: 0 }, left: null } }, rider = { x: 400, y: 0, stalls, stall: (k) => stalls[k] }, map = { found: new Set() }, known = new Set(kept);
  const garage = { rides: { gull: { found: new Function('MARK', `return ${found}`).call(hut, MARK) }, helicopter: {} }, label: (k) => k }, env = { map, rider, garage, known, hypot, VEHICLES: { gull: {}, helicopter: {} }, planes: { near: () => false }, flying: () => false, ui: { note: say, hint: say }, store: { set: (k, v) => saved.push(v) }, man: { id: 'here', finds: [] }, hood: () => '' };
  const look = new Function(...Object.keys(env), `${lines}; return finds;`)(...Object.values(env)); return { hut, rider, map, said, saved, at(x, y = 0) { rider.x = x; rider.y = y; look(); return map.berths.filter((b) => b.kind === 'gull').map((b) => [b.x, b.y]); } };
}

test('it is on the map once you have passed as near as to the helicopter, stays there, moves with it, and nothing is said', () => {
  const v = visit(); assert.deepEqual(v.at(61), []); assert.equal(v.saved.length, 0); assert.deepEqual(v.at(59), [[0, 0]]); assert.deepEqual(v.at(3000), [[0, 0]], 'also from far away'); v.hut.g.x = 7; v.hut.g.y = -3; assert.deepEqual(v.at(3000), [[7, -3]], 'where it is now'); Object.assign(v.hut.g, { x: 9, y: 4 }); assert.deepEqual(v.map.berths.filter((b) => b.kind === 'gull').map((b) => [b.x, b.y]), [[9, 4]], 'also while nothing is looked for, as during a drone flight');
  assert.deepEqual(v.said, []); assert.deepEqual(v.saved, [['gull']], 'kept once'); assert.ok(v.map.berths.every((b) => b.mark === MARK && !('name' in b))); assert.deepEqual(visit(['gull']).at(3000), [[0, 0]], 'and on the next visit');
  v.hut.on = true; assert.deepEqual(v.at(0), [], 'the arrow is enough'); v.hut.on = false; v.at(850); assert.equal(v.said.length, 1); assert.deepEqual(v.map.berths.map((b) => b.kind).sort(), ['gull', 'helicopter'], 'the others as before');
});

test('both maps draw its shape, and the large one gives it no name', () => {
  const drawn = [], texts = []; globalThis.Path2D = class { constructor(d) { this.d = d; } }; const pen = new Proxy({ measureText: (t) => ({ width: t.length * 6 }), fill: (p) => { if (p) drawn.push(p.d); }, fillText: (t) => texts.push(t) }, { get: (o, k) => k in o ? o[k] : () => {}, set: () => true }), cv = { width: 200, clientWidth: 200, clientHeight: 200, getContext: () => pen };
  const m = Object.assign(Object.create(CityMap.prototype), { man: { finds: [], neighbourhoods: [] }, found: new Set(), berths: [{ kind: 'gull', mark: MARK, x: 5, y: 5 }], x0: 0, y1: 0, k: .5, c: { width: 9, height: 9 }, streets: { list: [] }, names }); globalThis.devicePixelRatio = 1;
  m.mini(cv, 0, 0, 0); assert.deepEqual(drawn, [MARK]); m.full(cv, { x: 0, y: 0, s: 1 }, { x: 0, y: 0, a: 0 }); assert.deepEqual(drawn, [MARK, MARK]); assert.deepEqual(texts, []); assert.ok(names.named(m, pen).every((n) => !n.t), 'no name'); delete globalThis.Path2D;
  const n = MARK.match(/-?(?:\d+\.?\d*|\.\d+)/g).map(Number); assert.ok(Math.max(...n.map(Math.abs)) <= 9, 'inside its circle');
});
