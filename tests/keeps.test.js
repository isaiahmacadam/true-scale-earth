// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What stays in memory after a file has been read. An array that is only a view of the unpacked file keeps all of it alive, and a
// copy for a worker takes all of it along: a list of 0.2 MB once held on to 53 MB that way.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { Terrain } from '../src/city/terrain.js';

const dir = new URL('../public/data/vancouver/', import.meta.url), file = new URL('terrain.bin', dir);
test('the ground does not hold on to the file it was read from', { skip: !existsSync(file) && 'no built city' }, () => {
  const b = gunzipSync(readFileSync(file)), raw = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), t = new Terrain(parse(raw), JSON.parse(readFileSync(new URL('city.json', dir))).extent), kept = [], seen = new Set();
  const look = (o, path) => { if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o); if (ArrayBuffer.isView(o)) { if (o.buffer.byteLength > o.byteLength * 1.5 + 1024) kept.push(`${path}: ${o.byteLength} of ${o.buffer.byteLength} bytes`); return; } if (o instanceof Map) { for (const v of o.values()) look(v, `${path}[]`); return; } for (const k of Object.keys(o)) look(o[k], `${path}.${k}`); };
  look(t, 'ground'); look(t.parts(), 'for the workers'); assert.deepEqual(kept, []);
});

const sand = new URL('beaches.bin', dir);
test('the beaches do not hold on to their file either', { skip: !existsSync(sand) && 'no built beaches' }, async () => {
  const { beaches } = await import('../src/world/beach.js'), b = gunzipSync(readFileSync(sand)), raw = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  for (const [k, v] of Object.entries(beaches(parse(raw), () => 1))) assert.notEqual(v?.buffer, raw, k);
});
