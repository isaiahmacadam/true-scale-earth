// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What people say in passing (cities/<city>/lines.json, life/chatter.js): each city's file can be read, every line can really come up,
// lines fit the place and the moment, come seldom and don't repeat. That a line is kind, true and funny is for a second local to say.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { Chatter, answers, fits, lasts, weight, YOU, NEAR, WHO, SKY } from '../src/life/chatter.js';

const root = new URL('../', import.meta.url), json = (f) => JSON.parse(readFileSync(new URL(f, root))), CITIES = readdirSync(new URL('cities/', root)).filter((c) => existsSync(new URL(`cities/${c}/lines.json`, root)));
const FIELDS = new Set(['say', 'then', 'why', 'source', 'by', 'confirmed', 'at', 'sky', 'months', 'weekdays', 'from', 'to', 'temp', 'you', 'near', 'who', 'tone', 'pass']);
const only = (l, all, what, say) => { if (l === undefined) return; assert.ok(Array.isArray(l) && l.length, `${say}: ${what} must be a list`); for (const v of l) assert.ok(all.includes(v), `${say}: "${v}" is no ${what}`); };
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

test('every city writes its lines so that the game can use them', () => {
  for (const c of CITIES) {
    const { places = {}, lines } = json(`cities/${c}/lines.json`), man = json(`public/data/${c}/city.json`), folk = existsSync(new URL(`cities/${c}/people.json`, root)) ? json(`cities/${c}/people.json`) : {}, bytes = readFileSync(new URL(`public/data/${c}/streets.bin`, root)), said = new Set();
    const known = new Set(['seawall', ...Object.keys(places), ...man.neighbourhoods.map((n) => n[0]), ...man.finds.map((f) => f[0])]), names = streetNames(bytes), quiet = Object.entries(folk.streets || {}).filter(([, s]) => s.quiet).map(([n]) => n);
    for (const [n, p] of Object.entries(places)) assert.ok(p.box?.length === 4 && p.box[0] < p.box[2] && p.box[1] < p.box[3], `${n}: box is west, south, east, north`);
    for (const l of lines) {
      const s = l.say; assert.ok(s && s.length <= 70, `${c}: "${s}" is longer than 70 characters`); assert.ok(!said.has(s.toLowerCase()), `${c}: "${s}" is there twice`); said.add(s.toLowerCase()); if (l.then !== undefined) { const a = answers(l); assert.ok(a.length >= 1 && a.length <= 5 && a.every((t) => typeof t === 'string' && t && t.length <= 70), `${s}: one to five answers of at most 70 characters`); assert.ok(lasts(l) < 22, `${s}: takes ${lasts(l).toFixed(0)} seconds, too long for a talk in passing`); }
      const club = l.who?.some((w) => w === 'pack' || w === 'last'); if (club) assert.equal(l.who.length, 1, `${s}: only the pack or only the last one`); if (l.near?.some((n) => ['hill', 'walker', 'bike'].includes(n)) || l.pass) assert.deepEqual(club, true, `${s}: that is for run clubs`); assert.equal(!!l.pass, !!l.near?.some((n) => n === 'walker' || n === 'bike' || n === 'goose' && l.who?.includes('pack')), `${s}: walker, bike and the goose of a club are the calls that go down the line`);
      for (const k of Object.keys(l)) assert.ok(FIELDS.has(k), `${s}: the game doesn't know "${k}"`); for (const t of [s, ...answers(l)]) assert.ok(!/https?:|www\.|@|#|\d{3}[- .]\d{4}/.test(t), `${s}: no links, names with @ or phone numbers`);
      only(l.you, YOU, 'you', s); only(l.near, NEAR, 'near', s); only(l.who, WHO, 'who', s); only(l.months, range(1, 12), 'month', s); only(l.weekdays, range(0, 6), 'weekday', s); if (l.sky) assert.ok(SKY.includes(l.sky), `${s}: sky ${l.sky}`); if (l.tone) assert.equal(l.tone, 'warm');
      assert.equal(l.from === undefined, l.to === undefined, `${s}: from and to belong together`); if (l.from !== undefined) assert.ok(l.from >= 0 && l.from < 24 && l.to > 0 && l.to <= 24 && l.from !== l.to, `${s}: hours`); if (l.temp) assert.ok(l.temp.length === 2 && l.temp[0] < l.temp[1], `${s}: temp`);
      for (const a of l.at || []) { assert.ok(known.has(a) || names.has(a), `${s}: this city has no "${a}"`); if (quiet.includes(a)) assert.equal(l.tone, 'warm', `${s}: only warm lines on ${a}`); } if (l.source) assert.ok(/^https:\/\/\S+$/.test(l.source), `${s}: source is a link`); if (l.confirmed !== undefined) assert.equal(typeof l.confirmed, 'boolean');
      if (l.at?.length && !l.why && !l.tone && !l.you) assert.ok(s.length < 40, `${s}: say in "why" what a stranger wouldn't know`);
    }
    assert.ok(lines.filter((l) => !l.you?.includes('aside') && !l.tone).length >= 30, `${c}: at least 30 lines`); assert.ok(lines.filter((l) => l.at || l.sky || l.months || l.near || l.you || l.temp || l.weekdays).length >= lines.length / 2, `${c}: at least half of the lines belong to a place, a season, the weather or a moment`); assert.ok(lines.filter((l) => l.why).length >= lines.length * .6, `${c}: explain the local ones in "why"`);
  }
});
// street names as the game reads them
function streetNames(gz) { return new Set(Streets(gz)); }
import { gunzipSync } from 'node:zlib'; import { parse } from '../src/city/format.js'; import { Streets as Map_ } from '../src/play/streets.js';
function Streets(gz) { const b = gunzipSync(gz), s = new Map_(parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))); return s.list.map((l) => l.name); }

const { lines, places } = json('cities/vancouver/lines.json'), man = json('public/data/vancouver/city.json'), base = { hour: 14, month: 5, weekday: 3, sky: 'cloudy', temp: 14, at: [], you: new Set(['foot']), near: new Set(), who: ['walk', '', 'bare'], quiet: false, two: true, time: 30 };
const street = (o = {}) => {        // one street with a few people in front of you
  const one = (x, y, more) => ({ x, y, a: 0, v: 0, ox: 0, oy: 0, d: Math.hypot(x, y), role: 'walk', holds: '', w: { place: 'Robson Street', area: {} }, ...more }), a = one(4, .3), b = one(4.6, -.3); b.with = a; let s = 11;
  return { list: [a, b], scenes: { on: [] }, rain: 0, sky: 'cloudy', temp: 14, man, says: null, rnd: () => (s = s * 16807 % 2147483647) / 2147483647, ...o };
};
const me = (o = {}) => ({ x: 0, y: 0, z: 0, a: 0, look: 0, v: 0, walk: true, ghost: false, high: 0, craft: null, ...o }), when = { hour: 14, day: 130 };
const hear = (c, you, now, minutes) => { const out = []; let was = null; for (let i = 0; i < minutes * 600; i++) { c.step(.1, you, now); const s = c.people.says; if (s && s !== was) out.push({ text: s.text, at: i / 10, p: s.p }); was = s; } return out; };

test('every line can come up at some moment', () => {
  for (const l of lines) { const now = { ...base, hour: l.from !== undefined ? (l.from + Math.min(.1, Math.abs(l.to - l.from) / 2)) : 14, month: l.months?.[0] ?? 5, weekday: l.weekdays?.[0] ?? 3, sky: l.sky || 'cloudy', temp: l.temp ? (l.temp[0] + l.temp[1]) / 2 : 14, at: l.at || [], you: new Set(l.you || ['foot']), near: new Set(l.near || []), who: l.who || ['walk'], quiet: l.tone === 'warm' }; assert.ok(fits(l, now), l.say); }
  for (const c of ['clear', 'cloudy', 'fog', 'rain']) for (const month of [1, 4, 7, 10]) for (const hour of [8, 14, 21]) { const n = lines.filter((l) => fits(l, { ...base, sky: c, month, hour })).length; assert.ok(n >= 6, `only ${n} lines on an ordinary street: ${c}, month ${month}, ${hour} h`); }
});
test('on a quiet street there are kind words and no jokes', () => { const l = lines.filter((q) => fits(q, { ...base, at: ['East Hastings Street'], quiet: true })); assert.ok(l.length >= 3); assert.ok(l.every((q) => q.tone === 'warm')); });
test('people speak seldom, answer each other, and nothing comes twice within an hour', () => {
  const P = street(), kept = [], c = new Chatter(P, { places, lines }, { year: 2027, keep: (l) => { kept.length = 0; kept.push(...l); } }), l = hear(c, me(), when, 40), first = l.filter((s) => lines.some((q) => q.say === s.text)), replies = l.filter((s) => !first.includes(s));
  assert.ok(first.length >= 15 && first.length <= 60, `${first.length} lines in 40 minutes`); for (let i = 1; i < first.length; i++) assert.ok(first[i].at - first[i - 1].at > 30, 'too soon after the last one'); assert.equal(new Set(first.map((s) => s.text)).size, first.length, 'a line came twice'); assert.ok(replies.length > 1); for (const a of replies) { const q = l[l.indexOf(a) - 1]; assert.notEqual(q.p, a.p); assert.ok(a.at - q.at < 8); }
  const again = new Chatter(street(), { places, lines }, { year: 2027, said: kept }), next = hear(again, me(), when, 5).filter((s) => lines.some((q) => q.say === s.text)); assert.ok(next.every((s) => !kept.slice(0, first.length).includes(s.text)), 'the same line after a reload');
});
test('two people talk in turn, with a pause before each answer, and only start when you can read all of it', () => {
  const talk = lines.find((l) => l.then?.length === 3 && l.say.startsWith("Why'd you move")); assert.deepEqual(answers(talk), ['The mountains!', "But you don't exercise...", 'I know...']); const P = street(), c = new Chatter(P, { places, lines: [talk] }, { year: 2027 }), l = [], gaps = []; let was = null, still = 0;
  for (let i = 0; i < 400; i++) { c.step(.1, me(), when); if (P.says) { if (P.says !== was) { if (was) gaps.push(still); l.push([P.says.text, P.list.indexOf(P.says.p)]); was = P.says; } still = 0; } else still += .1; } assert.deepEqual(l.map((q) => q[0]), [talk.say, ...talk.then]); assert.deepEqual(l.map((q) => q[1]), [0, 1, 0, 1]); assert.ok(gaps.every((g) => g > .6 && g < 1.8), gaps.join(' ')); assert.ok(gaps[2] > gaps[0] + .4, 'the last answer waits longest');
  for (const you of [me({ v: 5, walk: false, craft: 'e-bike' }), me({ v: 1.7 })]) { const Q = street(); assert.equal(hear(new Chatter(Q, { places, lines: [talk] }, { year: 2027 }), you, when, 1).length, 0, 'you ride on before they are done'); } const Q = street(); Q.list.length = 1; assert.equal(hear(new Chatter(Q, { places, lines: [talk] }), me(), when, 1).length, 0, 'nobody there to answer');
});
test('they remark on what you are doing and on what goes on beside them', () => {
  const said = (P, you, before = [], m = 3) => { const c = new Chatter(P, { places, lines }, { year: 2027 }); c.wait = 0; for (const b of before) c.watch(.4, me(b)); return hear(c, you, when, m).map((s) => lines.find((q) => q.say === s.text)).filter(Boolean); };
  let n = 0; for (let k = 0; k < 12; k++) { const P = street(); for (let i = 0; i < k * 3; i++) P.rnd(); if (said(P, me(), [{ ghost: true, high: 1, craft: 'helicopter', walk: false }], .3)[0]?.you?.includes('helicopter')) n++; } assert.ok(n >= 4, `the helicopter is remarked on ${n} times of 12`);
  n = 0; for (let k = 0; k < 12; k++) { const P = street({ scenes: { on: [{ site: { at: [10, 0] }, event: { what: 'run' }, away: () => 9 }] } }); for (let i = 0; i < k * 3; i++) P.rnd(); if (said(P, me(), [], .3)[0]?.near?.includes('run')) n++; } assert.ok(n >= 3, `the run club ${n} times of 12`);
  const wet = said(street({ rain: 1 }), me({ walk: false, craft: 'scooter', v: 3 }), [], 60); assert.ok(wet.some((l) => l.you?.includes('scooter'))); assert.ok(wet.every((l) => !l.sky || l.sky === 'rain')); assert.ok(weight({ say: 'x', you: ['jump'] }) > weight({ say: 'x' }));
  const P = street(); P.list.forEach((p) => { p.holds = 'umbrella'; }); P.rain = 1; assert.ok(said(P, me(), [], 60).every((l) => !l.who?.includes('bare')), 'somebody under an umbrella has none');
});
test('nobody speaks to a rider at full speed, from the air, or while the words are off, and children and officers never do', () => {
  for (const you of [{ v: 20, walk: false, craft: 'e-bike' }, { ghost: true, high: 60, craft: 'seaplane', walk: false }, { mute: true }]) assert.equal(hear(new Chatter(street(), { places, lines }), me(you), when, 5).length, 0);
  const P = street(); P.list[0].child = true; P.list[1].role = 'police'; assert.equal(hear(new Chatter(P, { places, lines }), me(), when, 5).length, 0); const E = street(); E.list.forEach((p) => { p.lines = ['Pancakes!']; }); assert.equal(hear(new Chatter(E, { places, lines }), me(), when, 2)[0].text, 'Pancakes!');
});
