// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The names on the full map of the real city, zoomed and moved in small steps the way a wheel, a trackpad and two fingers do it.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { CityMap } from '../src/ui/map.js'; import { Streets } from '../src/play/streets.js'; import { parse } from '../src/city/format.js';
import * as names from '../src/ui/names.js';

const base = new URL('../public/data/vancouver/', import.meta.url), W = 1280, H = 673, half = (t) => t.length * 3.1, man = JSON.parse(readFileSync(new URL('city.json', base))), raw = gunzipSync(readFileSync(new URL('streets.bin', base))), streets = new Streets(parse(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)));
const PLACES = [[-600, -2200], [252, 598], [1700, -300]];
// a map on a canvas that only remembers the names: which, where in the window, how strong. `look` draws until nothing fades any more
function open(ready = true) {
  let now = 0; performance.now = () => now += 400; globalThis.devicePixelRatio = 1; const said = [], g = { globalAlpha: 1, measureText: (t) => ({ width: half(t) * 2 }), fillText: (t, x, y) => { if (!/^\d+$/.test(t)) said.push({ t, x, y, a: g.globalAlpha }); } }, pen = new Proxy(g, { get: (o, k) => k in o ? o[k] : () => {}, set: (o, k, v) => { o[k] = v; return true; } }); let cv = { width: W, clientWidth: W, clientHeight: H, getContext: () => pen };
  const m = Object.assign(Object.create(CityMap.prototype), { man, x0: man.extent[0], y1: man.extent[3], k: .5, c: { width: 9, height: 9 }, found: new Set(), berths: [{ name: 'Seaplane', x: 300, y: 700, kind: 'seaplane' }], streets, ...(ready && { names }) });
  return { m, said, again: () => { cv = { ...cv }; }, draw: (v, soon) => { said.length = 0; return m.full(cv, v, { x: 0, y: 0, a: 0 }, soon); }, look(v) { for (let i = 0; i < 9 && this.draw(v); i++); return [...said]; } };
}
// what stood well inside the window has to be where the map has carried it. A name hangs a few dots beside its spot, so a dot and a half is allowed
const lost = (was, v, all, n) => was.filter((e) => { const X = W / 2 + (v.x + (e.x - W / 2) / v.s - n.x) * n.s, Y = H / 2 - (v.y - (e.y - H / 2) / v.s - n.y) * n.s; return X > 90 && X < W - 90 && Y > 40 && Y < H - 40 && !all.some((o) => o.t === e.t && Math.abs(o.x - X) < 1.5 && Math.abs(o.y - Y) < 1.5); }).map((e) => e.t);

test('zooming in only adds names, zooming out only takes them away, and none jumps', () => {
  const p = open(); let most = 0;
  for (const [x, y] of PLACES) {
    const steps = []; for (let s = .08; s < 2.4; s *= 1.025) steps.push({ x, y, s }); let was = p.look(steps[0]), v = steps[0]; const on = [was];
    for (const n of steps.slice(1)) { const all = p.look(n); assert.deepEqual(lost(was, v, all, n), [], `gone or moved at zoom ${n.s.toFixed(2)}`); on.push(all); most = Math.max(most, all.length); was = all; v = n; }
    for (let i = steps.length - 1; i >= 0; i--) assert.deepEqual(p.look(steps[i]).map((e) => e.t).sort(), on[i].map((e) => e.t).sort(), 'the way out shows the same names as the way in');
  }
  assert.ok(most > 40, `${most} names at most`);
});

test('moving the map leaves every name where it is in the city', () => {
  const p = open(); for (const [x, y] of PLACES) for (const s of [.3, .7, 1.3, 2.4]) { let v = { x, y, s }, was = p.look(v); for (let i = 0; i < 40; i++) { const n = { x: v.x + 7 / s, y: v.y - 4 / s, s }, all = p.look(n); assert.deepEqual(lost(was, v, all, n), [], `at zoom ${s}`); was = all; v = n; } }
});

test('names never lie on each other, at any zoom', () => {
  const p = open(); for (const [x, y] of PLACES) for (let s = .08; s < 2.4; s *= 1.06) { const all = p.look({ x, y, s }); for (const [i, a] of all.entries()) for (const b of all.slice(i + 1)) assert.ok(Math.abs(a.x - b.x) >= half(a.t) + half(b.t) || Math.abs(a.y - b.y) >= 14.9, `${a.t} on ${b.t} at zoom ${s.toFixed(2)}`); }
});

test('a name fades in and out, and a map that rests is not drawn again', () => {
  const p = open(); p.look({ x: -600, y: -2200, s: .49 }); assert.equal(p.draw({ x: -600, y: -2200, s: .52 }), true); assert.ok(p.said.some((e) => e.a < .5)); let n = 1; while (p.draw({ x: -600, y: -2200, s: .52 })) n++; assert.ok(n < 9); assert.ok(p.said.every((e) => e.a === 1));
  const list = p.m.planned.names; p.look({ x: 0, y: 0, s: 1 }); assert.equal(p.m.planned.names, list, 'the places are worked out once'); p.m.berths[0].x += 5; p.look({ x: 0, y: 0, s: 1 }); assert.notEqual(p.m.planned.names, list, 'and again when a plane has moved');
});

test('a map that is opened before its names have come is drawn without them, and once more when they are there', async () => {
  const p = open(false), v = { x: -600, y: -2200, s: .52 }; let soon = 0; p.m.letter(() => import('../src/ui/names.js')); assert.equal(p.draw(v, () => soon++), false, 'it rests meanwhile'); assert.equal(p.said.length, 0); await p.m.called; await null; assert.equal(soon, 1); assert.equal(p.m.sheet, null, 'the first map is let go'); assert.ok(p.look(v).length > 5); assert.equal(p.draw(v), false);
});
test('names that never come are asked for a few times with growing pauses, and again only when the map is opened the next time', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); const p = open(false), v = { x: -600, y: -2200, s: .52 }, own = p.m.letter, settle = async () => { for (let i = 0; i < 20; i++) await null; }; let asked = 0; p.m.letter = function () { return own.call(this, async () => { asked++; throw new Error('no net'); }); };
  const watch = async (s) => { const when = []; for (let i = 0, was = asked; i < s; i++) { p.draw(v); await settle(); if (asked !== was) when.push(i); was = asked; t.mock.timers.tick(1000); await settle(); } return when; };
  assert.equal(p.draw(v), false, 'the map rests'); await settle(); assert.equal(asked, 1); const when = await watch(300); assert.equal(asked, 4, `asked ${asked} times in five minutes with the map open`); assert.ok(when[1] - when[0] > 3 && when[2] - when[1] > when[1] - when[0], `the pauses grow: ${when}`);
  p.again(); p.draw(v); await settle(); assert.equal(asked, 5, 'the next opening asks again'); await watch(60); assert.equal(asked, 8);
});
