// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Builds two pages of the website: the public accuracy report, and the page on which people send photos. Both share one map of the city, drawn from its own data.
// The numbers come from tools/accuracy.py and are measured for each new version, so nobody keeps them up and nobody can write them by hand.
// usage: node tools/accuracy-page.mjs <folder of the website> <numbers.json>        .github/workflows/publish.yml runs it
import { createHash } from 'node:crypto'; import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { join } from 'node:path'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { Streets } from '../src/play/streets.js'; import { CREDIT } from '../src/ui/credit.js'; import { HOME, INBOX } from '../src/settings.js';
import { plain } from './city-map.mjs'; import { lonLat, photoSpots } from './photo-spots.mjs';

const PIECE = 600, FINE = 2, MAIN = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary']);                   // metres of one piece of the map, steps in a metre, the streets that the map names first
const HERE = new URL('..', import.meta.url).pathname.replace(/\/$/, '');

// every shape as a path that a canvas draws: base for the whole city, and pieces with the buildings by what is known of them
export function cityPaths(now, root = HERE) {
  const at = `${root}/public/data/${now.city}`, bin = (f) => { const b = gunzipSync(readFileSync(`${at}/${f}`)); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(`${at}/city.json`)), [x0, y0, x1, y1] = man.extent;
  const line = (p, shut, off) => { const q = plain(p, off).map(([x, y]) => [Math.round((x - x0) * FINE), Math.round((y1 - y) * FINE)]).filter((a, i, l) => !i || a[0] !== l[i - 1][0] || a[1] !== l[i - 1][1]); return q.length < (shut ? 3 : 2) ? '' : `M${q[0].join(' ')}l${q.slice(1).map((a, i) => `${a[0] - q[i][0]} ${a[1] - q[i][1]}`).join(' ').replaceAll(' -', '-')}${shut ? 'z' : ''}`; };
  const flat = (p) => Array.from({ length: p.length / 2 }, (_, i) => [p[i * 2], p[i * 2 + 1]]), all = (list, off) => list.map((p) => line([...flat(p), [p[0], p[1]]], true, off)).join('');
  const pieces = new Map(), piece = (x, y) => { const c = [Math.floor((x - x0) / PIECE), Math.floor((y1 - y) / PIECE)], k = c.join(); if (!pieces.has(k)) pieces.set(k, { at: c, houses: {}, streets: ['', ''], names: [], trees: [[], []], lamps: [[], []] }); return pieces.get(k); };
  let b0 = 1;                                                                    // buildings are numbered as tools/surface.mjs does it: 0 is nothing, then tile by tile, the hand-made models and the old streets at the end
  const house = (n, ring) => { const p = piece(...ring[0]), kind = now.shape[n] + now.look[n]; p.houses[kind] = (p.houses[kind] || '') + line([...ring, ring[0]], true, .5); };
  for (const [i, j] of man.tiles) {
    const X = man.grid[0] + i * man.tile, Y = man.grid[1] + j * man.tile, d = bin(`tiles/${i}_${j}.bin`);
    for (let p = 0, q = 0, o = 0; p < d.pb.length; p++) for (let r = 0; r < d.pr[p]; r++) { const n = d.rn[q++], ring = Array.from({ length: n }, (_, k) => [X + d.xy[o + k * 2] / 50, Y + d.xy[o + k * 2 + 1] / 50]); o += n * 2; if (!r) house(b0 + d.pb[p], ring); }
    b0 += d.bstyle.length;
  }
  if (b0 !== now.tiles) throw new Error(`The numbers were measured on another version of ${now.name}: run tools/accuracy.py again`);
  for (const [n, shapes] of now.models) for (const s of shapes) house(n, flat(s));
  // streets, cut at the borders of the pieces, and where their names stand: in the middle of the longest straight stretch
  let decks = ''; for (const s of new Streets(bin('streets.bin')).list) {
    const pts = flat(s.p), main = MAIN.has(s.cls); if (s.deck && main) decks += line(pts, false, 1); let run = [pts[0]], k = piece(...pts[0]), best = [0];
    for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], long = Math.hypot(b[0] - a[0], b[1] - a[1]); if (long > best[0]) best = [long, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(a[1] - b[1], b[0] - a[0])]; run.push(b); const now = piece(...b); if (now !== k) { k.streets[+main] += line(run, false, 1); run = [b]; k = now; } }
    if (run.length > 1) k.streets[+main] += line(run, false, 1);
    if (s.name && best[0] > 30) { const [, x, y, a] = best, p = piece(x, y), same = p.names.find((n) => n[0] === s.name), turn = +(Math.abs(a) > Math.PI / 2 ? a - Math.sign(a) * Math.PI : a).toFixed(2), entry = [s.name, Math.round((x - x0) * FINE), Math.round((y1 - y) * FINE), turn, +main, Math.round(best[0])]; if (!same) p.names.push(entry); else if (same[5] < entry[5]) Object.assign(same, entry); }
  }
  for (const what of ['trees', 'lamps']) for (const [x, y, there] of now.dots[what] || []) piece(x, y)[what][there ? 0 : 1].push(Math.round((x - x0) * FINE), Math.round((y1 - y) * FINE));
  return { size: [(x1 - x0) * FINE, (y1 - y0) * FINE], fine: FINE, piece: PIECE * FINE, park: all(man.parks, 2), water: all(man.water, 2), land: all(man.land, 2), lakes: all(man.lakes.map((l) => l.p), 2), decks, pieces: [...pieces.values()] };
}

const day = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-CA', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export function pages(now, root = HERE) {
  const read = (f) => readFileSync(`${root}/${f}`, 'utf8'), conf = JSON.parse(read(`cities/${now.city}/city.json`)), [x0, y0, x1, y1] = now.extent, tiles = read(`cities/${now.city}/${conf.lidar_tiles}`);
  // longitude and latitude to the map and back: over one city a plane is true to a few metres
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, slope = (a, b, d) => a.map((v, i) => (b[i] - v) / d), fit = { mid: [cx, cy], at: lonLat(conf, cx, cy), east: slope(lonLat(conf, x0, cy), lonLat(conf, x1, cy), x1 - x0), north: slope(lonLat(conf, cx, y0), lonLat(conf, cx, y1), y1 - y0) };
  const { shape: _, look: __, models: ___, dots: ____, tiles: _____, ...told } = now, wanted = `${root}/packs/${now.city}/wanted.json`, leave = existsSync(wanted) ? (JSON.parse(readFileSync(wanted)).leave || []).map((l) => l.box) : [], spots = photoSpots(now.city, root).spots.filter(({ at: [x, y] }) => !leave.some(([a, b, c, d]) => x > a && x < c && y > b && y < d)).map(({ place, at, what }) => ({ place, at, what }));
  const inbox = new URL(process.env.INBOX || INBOX || HOME).origin, shared = { css: read('site/sheet.css'), map: read('site/map.js') };
  const page = (file, data, open) => {
    const html = read(file).replace('/*SHEET*/', () => shared.css).replace('/*MAP*/', () => shared.map), own = [...html.matchAll(/<script(?: type="module")?>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`).join(' ');
    return html.replace('"RULE"', () => `"default-src 'none'; script-src ${own}; style-src 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self'; connect-src 'self'${open ? ` ${inbox}` : ''}; base-uri 'none'; form-action 'none'"`).replaceAll('CREDIT', CREDIT).replaceAll('CITY', now.name).replaceAll('DAY', day(now.date)).replaceAll('SCANYEAR', tiles.match(/_(20\d\d)\./)?.[1] || '').replace('>DATA<', () => `>${JSON.stringify(data).replaceAll('<', '\\u003c')}<`);
  };
  return { report: page('site/accuracy.html', { ...told, spots, leave }), numbers: told, send: page('site/photos.html', { city: now.city, name: now.name, extent: now.extent, areas: now.areas.map(({ name, outline, at }) => ({ name, outline, at })), fit, inbox: process.env.INBOX || INBOX, home: new URL(HOME).origin }, true) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , out, file] = process.argv; if (!out || !file) { console.log('Where is the website, and where are the numbers? For example: node tools/accuracy-page.mjs dist .cache/accuracy.json'); process.exit(1); }
  const now = JSON.parse(readFileSync(file, 'utf8')), { report, send, numbers } = pages(now), map = JSON.stringify(cityPaths(now));
  for (const [dir, html] of [['accuracy', report], ['photos', send]]) { mkdirSync(join(out, dir), { recursive: true }); writeFileSync(join(out, dir, 'index.html'), html); }
  writeFileSync(join(out, 'accuracy/map.json'), map); writeFileSync(join(out, 'accuracy/numbers.json'), JSON.stringify(numbers, null, 1)); for (const w of [500, 600]) copyFileSync(new URL(`../node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-${w}-normal.woff2`, import.meta.url), join(out, 'accuracy', `barlow-${w}.woff2`));
  console.log(`The accuracy report is in ${out}/accuracy and the page for photos in ${out}/photos. The map has ${Math.round(map.length / 1024)} KB`);
}
