// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Lists the outlines of all ground that landmark models lay down themselves, so that the data steps leave it free.
// A model that exports overGround = true has decks to walk under: the mapped ground stays below them.
// One that exports overQuay = true only lies on top of the edge of a quay, which stays as it is.
// It also writes walks.json, every surface of a model that people walk on, with its heights: steps, decks, ramps and gangways,
// also the ones that only lie on a quay. The shore below keeps clear of them, see pipeline/shore.py.
// usage: node tools/built.mjs [city]     run it before pipeline/05_ground.py whenever such a model changes
import { readFileSync, writeFileSync, existsSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { Site } from '../src/world/site.js';

const city = process.argv[2] || 'vancouver', root = new URL('..', import.meta.url).pathname, data = `${root}public/data/${city}/`, b = gunzipSync(readFileSync(data + 'terrain.bin')), man = JSON.parse(readFileSync(data + 'city.json')), terrain = landOf(parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), man, new URL(`../public/data/${city}/`, import.meta.url)), out = [], all = [], walks = [], round = (v) => +v.toFixed(2);
for (const name of JSON.parse(readFileSync(`${root}cities/${city}/landmarks.json`))._models.files) { const { build, overGround, overQuay } = await import(`../cities/${city}/models/${name}.js`), site = new Site(terrain); build(site); for (const t of site.tiles) walks.push(t.slice(0, 3).map((p) => p.map(round))); for (const { poly, z } of site.floors) for (let k = 2; k < poly.length; k++) walks.push([poly[0], poly[k - 1], poly[k]].map(([x, y]) => [round(x), round(y), round(z)])); if (overQuay) continue; all.push({ name, site, overGround }); }
// is there ground to walk on below a deck: the mapped one, or one that a model lays?
const above = ([x, y, z]) => z > terrain.ground(x, y) + 2.2 || all.some(({ site }) => { const q = site.land.at(x, y, z - 1); return q !== null && q < z - 2.2; });
for (const { name, site, overGround } of all) { for (const [a, b, c, under] of site.tiles) if (!(overGround && under !== null && above([0, 1, 2].map((k) => (a[k] + b[k] + c[k]) / 3)))) out.push([a, b, c].map(([x, y]) => [+x.toFixed(2), +y.toFixed(2)])); for (const p of site.cut) out.push(p); console.log(name, site.tiles.length, 'pieces of ground'); }
if (existsSync(`${root}.cache/${city}`)) { writeFileSync(`${root}.cache/${city}/built.json`, JSON.stringify(out)); writeFileSync(`${root}.cache/${city}/walks.json`, JSON.stringify(walks)); }
