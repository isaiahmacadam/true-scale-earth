// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Photos wanted: where the city is guessed, and so where a photo from the ground helps most. Everything comes from the city's
// own files each time, so a gap that is filled is gone from the list. Two sources: walls with a guessed colour and shop fronts
// that are missing, from public/data/<city>, and the open questions in packs/<city>/wanted.json.
// usage: node tools/photo-spots.mjs [city]        the warmest spots first
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js';
import { STYLE } from '../src/city/styles.js';
import { Streets } from '../src/play/streets.js';

const CELL = 110, APART = 90, MOST = 80, BUSY = new Set(['primary', 'secondary', 'tertiary']);                 // metres that one spot covers, between two spots, and how many the map shows
const at = (root, f) => new URL(f, pathToFileURL(`${root}/`)), json = (root, f) => JSON.parse(readFileSync(at(root, f), 'utf8'));
const bin = (root, f) => { const b = gunzipSync(readFileSync(at(root, f))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };

// the zones of Canada's own UTM grids, NAD83(CSRS)
const CANADA = { 2955: 11, 2956: 12, 2957: 13, 2958: 17, 2959: 18, 2960: 19, 2961: 20, 2962: 21, 3154: 7, 3155: 8, 3156: 9, 3157: 10, 3158: 14, 3159: 15, 3160: 16, 3761: 22 };
// metres in the city to [longitude, latitude]. For cities on a UTM grid: the usual series, good to a centimetre
export function lonLat(conf, x, y) {
  const code = +conf.crs.split(':')[1], zone = CANADA[code] || (/^(326|269)\d\d$/.test(code) ? code % 100 : 0); if (!zone) throw new Error(`${conf.crs} is not a UTM grid that this tool knows`);
  const a = 6378137, f = 1 / 298.257222101, e = f * (2 - f), q = e / (1 - e), M = (conf.origin[1] + y) / .9996, mu = M / (a * (1 - e / 4 - 3 * e * e / 64 - 5 * e ** 3 / 256)), k = (1 - Math.sqrt(1 - e)) / (1 + Math.sqrt(1 - e));
  const p = mu + (1.5 * k - 27 * k ** 3 / 32) * Math.sin(2 * mu) + (21 * k * k / 16 - 55 * k ** 4 / 32) * Math.sin(4 * mu) + 151 * k ** 3 / 96 * Math.sin(6 * mu), s = Math.sin(p), c = Math.cos(p), t = Math.tan(p) ** 2, C = q * c * c;
  const N = a / Math.sqrt(1 - e * s * s), R = a * (1 - e) / (1 - e * s * s) ** 1.5, D = (conf.origin[0] + x - 5e5) / (N * .9996), deg = 180 / Math.PI;
  const lat = p - N * Math.tan(p) / R * (D * D / 2 - (5 + 3 * t + 10 * C - 4 * C * C - 9 * q) * D ** 4 / 24 + (61 + 90 * t + 298 * C + 45 * t * t - 252 * q - 3 * C * C) * D ** 6 / 720);
  return [(D - (1 + 2 * t + C) * D ** 3 / 6 + (5 - 2 * C + 28 * t - 3 * C * C + 8 * q + 24 * t * t) * D ** 5 / 120) / c * deg + zone * 6 - 183, lat * deg];
}

// every building in the tiles that somebody could photograph from the street without photographing a home
export function* fronts(root, city, man) {
  const done = new Set(); if (existsSync(at(root, `public/data/${city}/shops.bin`))) for (const id of bin(root, `public/data/${city}/shops.bin`).meta.tiles) { const { rec } = bin(root, `public/data/${city}/shops/${id}.bin`); for (let k = 0; k < rec.length; k += 8) done.add(`${rec[k + 5]},${rec[k + 6]},${rec[k + 7]}`); }
  for (const [i, j] of man.tiles) {
    const d = bin(root, `public/data/${city}/tiles/${i}_${j}.bin`), X = man.grid[0] + i * man.tile, Y = man.grid[1] + j * man.tile, box = Array.from(d.bstyle, () => [1e9, 1e9, -1e9, -1e9]); let q = 0, o = 0;
    for (let p = 0; p < d.pb.length; p++) for (let r = 0, b = box[d.pb[p]]; r < d.pr[p]; r++) for (let n = d.rn[q++]; n > 0; n--, o += 2) { const x = d.xy[o] / 50, y = d.xy[o + 1] / 50; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
    for (let k = 0; k < box.length; k++) {
      const b = box[k], flag = d.bflag[k], shop = !!(flag & 1); if (b[0] > b[2] || d.bstyle[k] === STYLE.house || (flag & 4 && !shop)) continue;
      yield { x: X + (b[0] + b[2]) / 2, y: Y + (b[1] + b[3]) / 2, wide: Math.min(60, Math.max(b[2] - b[0], b[3] - b[1])), busy: !!(flag & 2), wall: (flag >> 3 & 3) < 2, shop: shop && !done.has(`${i},${j},${k}`) };
    }
  }
}

// buildings in, spots out: one for each piece of street, the most useful first. finds: sights, which bring visitors
export function gather(list, streets, finds) {
  const by = new Map();
  for (const b of list) {
    if (!b.wall && !b.shop) continue; const near = streets.near(b.x, b.y, 90).filter((e) => e.s.name && !e.s.deck), s = near.find((e) => BUSY.has(e.s.cls) && e.d < near[0].d + 15) || near[0]; if (!s) continue;
    const key = `${s.s.name}|${Math.floor(s.x / CELL)}|${Math.floor(s.y / CELL)}`; if (!by.has(key)) by.set(key, { street: s.s.name, x: 0, y: 0, n: 0, walls: 0, shops: 0, heat: 0 });
    const g = by.get(key), sight = Math.max(0, ...finds.map(([, x, y]) => 1 - Math.hypot(x - b.x, y - b.y) / 350)), visited = 1 + 2 * (b.busy || BUSY.has(s.s.cls)) + 1.5 * b.shop + 3 * sight;
    g.x += s.x; g.y += s.y; g.n++; g.walls += b.wall; g.shops += b.shop; g.heat += visited * Math.sqrt(b.wide / 20) * (b.wall * .7 + b.shop * .6);
  }
  const all = [...by.values()].map((g) => ({ ...g, x: g.x / g.n, y: g.y / g.n })).sort((a, b) => b.heat - a.heat), out = [];
  for (const g of all) if (out.length < MOST && !out.some((o) => Math.hypot(o.x - g.x, o.y - g.y) < APART)) out.push(g);
  return out;
}

export function wrongWanted(root = '.') {
  const wrong = []; for (const city of readdirSync(at(root, 'packs'))) {
    const f = `packs/${city}/wanted.json`; if (!existsSync(at(root, f))) continue; const ids = new Set();
    for (const s of json(root, f).spots) { if (ids.has(s.id)) wrong.push(`${f}: ${s.id} is there twice`); ids.add(s.id); if (!s.id || !s.place || s.at?.length !== 2 || ![1, 2, 3].includes(s.visited) || !s.what || !s.from) wrong.push(`${f}: ${s.id} needs place, at, visited, what and from`); if (s.answered && !(s.answered.date && s.answered.by && s.answered.learned)) wrong.push(`${f}: the answer to ${s.id} needs date, by and learned`); }
  }
  return wrong;
}

export function photoSpots(city = 'vancouver', root = '.') {
  const conf = json(root, `cities/${city}/city.json`), man = json(root, `public/data/${city}/city.json`), streets = new Streets(bin(root, `public/data/${city}/streets.bin`)), f = `packs/${city}/wanted.json`;
  const own = existsSync(at(root, f)) ? json(root, f) : { spots: [] }, inside = ([a, b, c, d], x, y) => x > a && x < c && y > b && y < d;
  const asked = own.spots.filter((s) => !s.answered && inside(man.extent, ...s.at)), list = [...fronts(root, city, man)].filter((b) => !(own.leave || []).some((l) => inside(l.box, b.x, b.y))), found = gather(list, streets, man.finds || []), top = found[0]?.heat || 1, many = (n, one, more) => n === 1 ? `one ${one}` : `${n} ${more}`;
  const spots = [...asked.map((s) => ({ id: s.id, place: s.place, at: s.at, heat: [.6, .8, 1][s.visited - 1], what: s.what, from: s.from, rough: s.pin === 'rough' })), ...found.map((g) => {
    const cross = streets.near(g.x, g.y, 90).find((e) => e.s.name && e.s.name !== g.street)?.s.name, what = [g.walls && `the colour and material of ${many(g.walls, 'front', 'fronts')}`, g.shops && `${many(g.shops, 'shop front', 'shop fronts')} at street level`].filter(Boolean).join(', and ');
    return { id: `${g.street}-${Math.round(g.x)}-${Math.round(g.y)}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'), place: `${g.street}${cross ? `, near ${cross}` : ''}`, at: [Math.round(g.x), Math.round(g.y)], heat: +(.15 + .75 * g.heat / top).toFixed(2), what: `We are guessing ${what}`, from: 'Across the street, whole buildings from sidewalk to roof, one photo each' };
  })].map((s) => ({ ...s, pin: lonLat(conf, ...s.at).map((v) => +v.toFixed(5)) })).sort((a, b) => b.heat - a.heat);
  const lines = streets.list.filter((s) => BUSY.has(s.cls)).map((s) => Array.from({ length: s.p.length / 2 }, (_, k) => lonLat(conf, s.p[k * 2], s.p[k * 2 + 1]).map((v) => +v.toFixed(5))));
  return { spots, streets: lines };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { spots } = photoSpots(process.argv[2]); console.log(spots.map((s) => `${String(Math.round(s.heat * 100)).padStart(3)}  ${s.place}\n     ${s.what}${/[.?]$/.test(s.what) ? '' : '.'} From: ${s.from}\n     ${s.pin[1]}, ${s.pin[0]}`).join('\n')); console.log(`\n${spots.length} spots. Public places only, no homes up close, and no people as the subject.`);
}
