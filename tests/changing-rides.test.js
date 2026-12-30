// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What happens when you ask for another way of getting around while you fly or drive a boat. The lines of main.js are taken from there and run here.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), lines = main.match(/ {2}function go\(kind, asked\) \{\n[\s\S]*?\n {2}\}\n/)?.[0], none = () => {}; assert.ok(lines, 'go() in main.js');

// now: what you are in. to: what the garage gives you when you ask, which is the same again when it can't be left here
function ride(now, to, touch = false) {
  const did = [], rider = { walk: now === 'walk', a: 1, spec: { move: true, stay: () => 'stay' } }, input = { touch, lever: null }, craft = () => garage.now === 'seaplane' || garage.now === 'helicopter';
  const garage = { now, land: 'bike', coming: () => to, use: () => { garage.now = to; rider.walk = to === 'walk'; return to; }, next: () => garage.use() }, head = { yaw: .9, yawTo: .9, pitchTo: 0, a: 0 };
  const env = { paused: false, forget: none, swim: null, rooms: null, under: 0, garage, rider, head, input, planes: { sync: none }, chase: { reset: none }, pad: { using: false }, state: { foot: 'walk' }, FOOT: { walk: { label: 'Walk' } }, shown: true, launch: none, set: none, eyes: () => '', nose: (t) => t, chair: () => 'seat', by: (a) => a, cardOf: () => garage.now,
    flying: () => !rider.walk && garage.now !== 'bike', craft, inHeli: () => garage.now === 'helicopter', inBoat: () => garage.now === 'motorboat', ui: { aboard: none, hint: (t) => did.push(t), ways: () => did.push('controls'), card: (c) => did.push(c), q: () => ({ classList: { add: none } }), note: none } };
  new Function(...Object.keys(env), `${lines} return go;`)(...Object.values(env))(to === now ? 'walk' : to); return { did, rider, input, garage };
}

test('asking to walk while looking sideways never turns what you fly', () => { for (const kind of ['seaplane', 'helicopter']) { const { did, rider } = ride(kind, kind); assert.equal(rider.a, 1, kind); assert.deepEqual(did, ['stay'], kind); } });
test('off the bike you walk to where you looked, as before', () => { const { rider, garage } = ride('bike', 'walk'); assert.equal(garage.now, 'walk'); assert.equal(rider.a, 1.9); });
test('straight from the boat into the plane, the controls and the card are those of the plane', () => { for (const touch of [false, true]) { const { did, input } = ride('motorboat', 'seaplane', touch); assert.ok(did.includes('controls') && did.includes('seaplane') && !did.includes('stay')); assert.equal(input.lever, touch ? .1 : null); } });
