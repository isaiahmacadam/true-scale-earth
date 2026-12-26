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
import { clear, whole } from '../src/world/later.js';
import { asking, giveBack, Lent } from '../src/world/slim.js';

export function weigh(group) {
  let triangles = 0, calls = 0; group.traverse((o) => { if (!o.isMesh) return; const g = o.geometry; calls++; triangles += (g.index || g.attributes.position).count / 3 * (o.isInstancedMesh ? o.count : 1); }); return { triangles, calls };
}
// One landmark in full detail. colours: how many places it asks for in the table of 9216 that everything in the city shares, on its own, from its very first line on. Whether something else
// has the same one already doesn't count. It gives them back, or the table would be full before the last landmark is looked at
export async function put(load, terrain) {
  const looks = new Set(), lent = new Lent(); asking(looks, lent); try { const site = new Site(terrain); (await load())(site); whole(site); const group = site.finish(); clear(group); return { group, colours: looks.size }; } finally { asking(null); giveBack(lent); }
}
export async function checkLandmarks(city = 'vancouver') {
  const root = new URL('../', import.meta.url), data = new URL(`public/data/${city}/`, root), b = gunzipSync(readFileSync(new URL('terrain.bin', data))), man = JSON.parse(readFileSync(new URL('city.json', data)));
  const terrain = landOf(parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), man, data), out = [], raw = Site.prototype.raw; let bare = 0;
  Site.prototype.raw = function (pos, style, ...rest) { if (style === undefined && pos.length) bare += pos.length / 9; return raw.call(this, pos, style, ...rest); };
  for (const name of man.models) {
    const files = ['js', 'json'].map((e) => new URL(`cities/${city}/models/${name}.${e}`, root)).filter((f) => existsSync(f)), load = async () => (await import(files[0].href)).build; bare = 0; const { group, colours } = await put(load, terrain);
    out.push({ name, ...weigh(group), colours, bare, KB: files.reduce((n, f) => n + gzipSync(readFileSync(f)).length, 0) / 1e3 });
  }
  Site.prototype.raw = raw; return out;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) for (const l of await checkLandmarks(process.argv[2])) console.log(`${l.name}: ${l.triangles} triangles, ${l.calls} draw calls, ${l.KB.toFixed(1)} KB, ${l.colours} new colours${l.bare ? `, ${l.bare} triangles WITHOUT a material` : ''}`);
