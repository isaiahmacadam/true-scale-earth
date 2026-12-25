// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What each hand-made landmark costs to draw and to download. Limits are in tools/limits.json. And which of them hand over a surface
// without saying what it is made of (`undefined`, a slip): it is left out without a word, and one looks through the wall. `null` is on purpose.
// usage: node tools/check-landmarks.mjs [city]
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js';
import { landOf } from './rock.mjs';
import { Site } from '../src/world/site.js';
import { whole } from '../src/world/later.js';
import { lookCount } from '../src/world/slim.js';

export function weigh(group) {
  let triangles = 0, calls = 0; group.traverse((o) => { if (!o.isMesh) return; const g = o.geometry; calls++; triangles += (g.index || g.attributes.position).count / 3 * (o.isInstancedMesh ? o.count : 1); }); return { triangles, calls };
}
export async function checkLandmarks(city = 'vancouver') {
  const root = new URL('../', import.meta.url), data = new URL(`public/data/${city}/`, root), b = gunzipSync(readFileSync(new URL('terrain.bin', data))), man = JSON.parse(readFileSync(new URL('city.json', data)));
  const terrain = landOf(parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), man, data), out = [], raw = Site.prototype.raw; let known = lookCount(), bare = 0;
  Site.prototype.raw = function (pos, style, ...rest) { if (style === undefined && pos.length) bare += pos.length / 9; return raw.call(this, pos, style, ...rest); };
  for (const name of man.models) {
    const files = ['js', 'json'].map((e) => new URL(`cities/${city}/models/${name}.${e}`, root)).filter((f) => existsSync(f)), site = new Site(terrain); bare = 0; (await import(files[0].href)).build(site); whole(site);
    // colours: how many new places it takes in the table of 8192 that everything in the city shares
    const drawn = weigh(site.finish()), colours = lookCount() - known; known += colours; out.push({ name, ...drawn, colours, bare, KB: files.reduce((n, f) => n + gzipSync(readFileSync(f)).length, 0) / 1e3 });
  }
  Site.prototype.raw = raw; return out;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) for (const l of await checkLandmarks(process.argv[2])) console.log(`${l.name}: ${l.triangles} triangles, ${l.calls} draw calls, ${l.KB.toFixed(1)} KB, ${l.colours} new colours${l.bare ? `, ${l.bare} triangles WITHOUT a material` : ''}`);
