// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The accuracy report and the page for photos: the numbers are the measured ones, both pages run only their own code, and photos arrive without anything hidden in them.
import test from 'node:test'; import assert from 'node:assert/strict'; import { createHash } from 'node:crypto'; import { readFileSync } from 'node:fs';
import { pages } from '../tools/accuracy-page.mjs'; import { lonLat } from '../tools/photo-spots.mjs'; import { HOME, INBOX } from '../src/settings.js'; import { PHOTOS, about, bare, isId } from '../inbox/rules.js';
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), conf = JSON.parse(read('cities/vancouver/city.json')), { extent } = JSON.parse(read('public/data/vancouver/city.json')), { areas } = JSON.parse(read('cities/vancouver/areas.json'));
const told = { buildings: 10, within1: .9, within2: .95, middle: .2, explained: 1, open: 0, ground1: .95, ground: .1, looks: [.3, .5, .1, .1], counted: [3, 5, 1, 1], trees: { listed: 4, there: 1 }, lamps: null };
const now = { city: 'vancouver', name: 'Vancouver', date: '2026-12-26', scan: {}, extent, all: told, areas: areas.map((a) => ({ ...a, at: a.outline[0], ...told })), shape: '', look: '', models: [], dots: {} };
const { report, send } = pages(now), data = (html) => JSON.parse(html.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/)[1]);

test('both pages are filled, run only their own code, and only the page for photos talks to the inbox', () => {
  for (const html of [report, send]) {
    assert.doesNotMatch(html, /\/\*(SHEET|MAP)\*\/|"RULE"|>DATA<|\bCITY\b|\bSCANYEAR\b|\bCREDIT\b/); const rule = html.match(/Content-Security-Policy" content="([^"]+)"/)[1], own = [...html.matchAll(/<script(?: type="module")?>([\s\S]*?)<\/script>/g)]; assert.equal(own.length, 2);
    for (const [, code] of own) assert.ok(rule.includes(`'sha256-${createHash('sha256').update(code).digest('base64')}'`)); assert.match(rule, /default-src 'none'/); assert.equal(rule.includes(new URL(INBOX).origin), html === send); assert.match(html, /Created by|Isaiah Macadam/);
  }
  assert.match(report, /measured on December 26, 2026/i); assert.match(report, /laser scan of 20\d\d/); assert.equal(data(send).home, new URL(HOME).origin); assert.equal(data(report).all.within1, .9);
});
test('the parts of the city are named once and lie on the map', () => {
  assert.equal(new Set(areas.map((a) => a.id)).size, areas.length); for (const a of areas) { assert.ok(a.name && a.outline.length > 2, a.id); assert.ok(a.outline.some(([x, y]) => x >= extent[0] && x <= extent[2] && y >= extent[1] && y <= extent[3]), a.id); }
});
test('the place out of a photo lands on the right spot of the map, to a few metres', () => {
  const { mid, at, east, north } = data(send).fit, det = east[0] * north[1] - east[1] * north[0];
  for (const [x, y] of [[extent[0], extent[1]], [extent[2], extent[3]], [300, -400], [extent[0], extent[3]]]) { const [lon, lat] = lonLat(conf, x, y), u = lon - at[0], v = lat - at[1]; assert.ok(Math.hypot(mid[0] + (u * north[1] - v * north[0]) / det - x, mid[1] + (east[0] * v - east[1] * u) / det - y) < 8, `${x}, ${y}`); }
});

const part = (kind, ...b) => [0xff, kind, b.length + 2 >> 8, b.length + 2 & 255, ...b], words = (t) => [...t].map((c) => c.charCodeAt(0)), size = (w, h) => part(0xc0, 8, h >> 8, h & 255, w >> 8, w & 255, 1, 1, 0x11, 0);
const jpeg = (w, h, ...more) => new Uint8Array([0xff, 0xd8, ...more.flat(), ...size(w, h), ...part(0xda, 1, 1, 0, 0, 63, 0), 1, 2, 3, 0xff, 0xd9]);
test('the inbox keeps the picture and cuts out what cameras and programs write into it', () => {
  const out = bare(jpeg(800, 600, part(0xe0, ...words('JFIF')), part(0xe1, ...words('Exif 49.28 N secret')), part(0xfe, ...words('a comment')))), text = String.fromCharCode(...new Uint8Array(out)); assert.ok(out && text.includes('JFIF')); assert.doesNotMatch(text, /Exif|secret|comment/);
  assert.equal(bare(jpeg(PHOTOS.side + 1, 600)), null); assert.equal(bare(jpeg(100, 100)), null); assert.equal(bare(new Uint8Array(words('<svg onload=alert(1)>'))), null); assert.equal(bare(new Uint8Array(PHOTOS.bytes + 1)), null); assert.equal(bare(jpeg(800, 600).subarray(0, 12)), null);
});
test('a photo needs a place, and only what the page asks for goes along', () => {
  const id = '0f8fad5b-d9cb-469f-a165-70867728950e', of = (o) => about(encodeURIComponent(JSON.stringify({ id, ...o }))); assert.ok(isId(id)); assert.equal(of({}), null); assert.equal(about('%'), null); assert.equal(about(encodeURIComponent('{"id":"1","place":"x"}')), null);
  const r = of({ at: [49.28386666, -123.12], taken: '2026-06', name: ' Robin ', note: 'n'.repeat(9e3), email: 'x' }).about; assert.deepEqual(Object.keys(r).sort(), ['at', 'name', 'note', 'place', 'taken']); assert.deepEqual(r.at, [49.28387, -123.12]); assert.equal(r.name, 'Robin'); assert.equal(r.note.length, PHOTOS.note); assert.equal(of({ place: 'x', taken: 'now' }).about.taken, '');
});
test('everything that may wait in the box fits on the free plan', () => assert.ok(PHOTOS.all * PHOTOS.bytes < .8e9 && PHOTOS.bytes < 2e6));
