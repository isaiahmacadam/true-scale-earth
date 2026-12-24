// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Lists the outlines of all ground that landmark models lay down themselves, so that the data steps leave it free.
// A model that exports overGround = true has decks to walk under: the mapped ground stays below them.
// One that exports overQuay = true only lies on top of the edge of a quay, which stays as it is.
// It also writes walks.json, every surface of a model that people walk on, with its heights: steps, decks, ramps and gangways,
// also the ones that only lie on a quay. The shore below keeps clear of them, see pipeline/shore.py.
// hand.json holds the same without the stairs that pipeline/21_stairs.py lists: it leaves out what a model already has, and once left out its own.
// And solids.json, the outlines of everything in a model that stands higher than 4 m and that nobody can walk through: no mapped tree grows there.
// usage: node tools/built.mjs [city]     run it before pipeline/05_ground.py whenever such a model changes
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs'; import { createHash } from 'node:crypto'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { Site } from '../src/world/site.js';

const bodies = [];
class Noted extends Site { solid(line, top, closed = true) { if (closed && line.length > 2) bodies.push([line, top]); return super.solid(line, top, closed); } }

const city = process.argv[2] || 'vancouver', root = new URL('..', import.meta.url).pathname, data = `${root}public/data/${city}/`, b = gunzipSync(readFileSync(data + 'terrain.bin')), man = JSON.parse(readFileSync(data + 'city.json')), terrain = landOf(parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), man, new URL(`../public/data/${city}/`, import.meta.url)), out = [], all = [], walks = [], hand = [], round = (v) => +v.toFixed(2);
for (const name of JSON.parse(readFileSync(`${root}cities/${city}/landmarks.json`))._models.files) { const from = walks.length, { build, overGround, overQuay } = await import(`../cities/${city}/models/${name}.js`), site = new Noted(terrain); build(site); for (const t of site.tiles) walks.push(t.slice(0, 3).map((p) => p.map(round))); for (const { poly, z } of site.floors) for (let k = 2; k < poly.length; k++) walks.push([poly[0], poly[k - 1], poly[k]].map(([x, y]) => [round(x), round(y), round(z)])); if (name !== 'outdoor-stairs') for (const t of walks.slice(from)) hand.push(t.map(([x, y]) => [x, y])); if (overQuay) continue; all.push({ name, site, overGround }); }
// is there ground to walk on below a deck: the mapped one, or one that a model lays? Whether the model drew an underside itself says nothing:
// a terrace with its own ceiling once took the sidewalk below it out of the map, and the sea showed there.
const above = ([x, y, z]) => z > terrain.ground(x, y) + 2.2 || all.some(({ site }) => { const q = site.land.at(x, y, z - 1); return q !== null && q < z - 2.2; });
for (const { name, site, overGround } of all) { for (const [a, b, c] of site.tiles) if (!(overGround && above([0, 1, 2].map((k) => (a[k] + b[k] + c[k]) / 3)))) out.push([a, b, c].map(([x, y]) => [+x.toFixed(2), +y.toFixed(2)])); for (const p of site.cut) out.push(p); console.log(name, site.tiles.length, 'pieces of ground'); }
// which state of the models this speaks of: pipeline/common.py stops when they have changed since
const folder = `${root}cities/${city}/models/`, sum = createHash('sha256'); for (const f of readdirSync(folder, { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith('.js')).sort()) sum.update(f).update(readFileSync(folder + f));
if (existsSync(`${root}.cache/${city}`)) { writeFileSync(`${root}.cache/${city}/built.sum`, sum.digest('hex')); writeFileSync(`${root}.cache/${city}/built.json`, JSON.stringify(out)); writeFileSync(`${root}.cache/${city}/walks.json`, JSON.stringify(walks)); writeFileSync(`${root}.cache/${city}/hand.json`, JSON.stringify(hand)); writeFileSync(`${root}.cache/${city}/solids.json`, JSON.stringify(bodies.filter(([l, top]) => top > Math.max(...l.map(([x, y]) => terrain.ground(x, y))) + 4).map(([l]) => l.map(([x, y]) => [round(x), round(y)])))); }
