// What each hand-made landmark costs to draw and to download. Limits are in tools/limits.json.
// usage: node tools/check-landmarks.mjs [city]
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js';
import { Terrain } from '../src/city/terrain.js';
import { Site } from '../src/world/site.js';
import { whole } from '../src/world/later.js';

export function weigh(group) {
  let triangles = 0, calls = 0; group.traverse((o) => { if (!o.isMesh) return; const g = o.geometry; calls++; triangles += (g.index || g.attributes.position).count / 3 * (o.isInstancedMesh ? o.count : 1); }); return { triangles, calls };
}
export async function checkLandmarks(city = 'vancouver') {
  const root = new URL('../', import.meta.url), data = new URL(`public/data/${city}/`, root), b = gunzipSync(readFileSync(new URL('terrain.bin', data))), man = JSON.parse(readFileSync(new URL('city.json', data)));
  const terrain = new Terrain(parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), man.extent), out = [];
  for (const name of man.models) {
    const files = ['js', 'json'].map((e) => new URL(`cities/${city}/models/${name}.${e}`, root)).filter((f) => existsSync(f)), site = new Site(terrain); (await import(files[0].href)).build(site); whole(site);
    out.push({ name, ...weigh(site.finish()), KB: files.reduce((n, f) => n + gzipSync(readFileSync(f)).length, 0) / 1e3 });
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) for (const l of await checkLandmarks(process.argv[2])) console.log(`${l.name}: ${l.triangles} triangles, ${l.calls} draw calls, ${l.KB.toFixed(1)} KB`);
