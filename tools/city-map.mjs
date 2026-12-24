// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Draws a city as a printed map from its own data, for the page for contributors: coast, parks, bridges, and every building.
// Buildings that already show their real walls are black, the others are pale.
// usage: node tools/city-map.mjs <file.svg> [city]
import { readFileSync, writeFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { Streets } from '../src/play/streets.js';

const INK = { paper: '#ffffff', water: '#a9d5e8', coast: '#2f7f9f', park: '#cfe3bd', guess: '#e3c3b8', known: '#14181b' };

// leaves out the corners that nobody would see: those within `off` metres of a straight line between their neighbours
export function plain(p, off) {
  const keep = new Set([0, p.length - 1]), todo = [[0, p.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop(), [ax, ay] = p[a], dx = p[b][0] - ax, dy = p[b][1] - ay, long = Math.hypot(dx, dy); let far = off, at = 0;
    for (let i = a + 1; i < b; i++) { const d = long ? Math.abs((p[i][0] - ax) * dy - (p[i][1] - ay) * dx) / long : Math.hypot(p[i][0] - ax, p[i][1] - ay); if (d > far) { far = d; at = i; } }
    if (at) { keep.add(at); todo.push([a, at], [at, b]); }
  }
  return p.filter((_, i) => keep.has(i));
}

export function cityMap(city = 'vancouver', root = '.') {
  const bin = (f) => { const b = gunzipSync(readFileSync(`${root}/public/data/${city}/${f}`)); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
  const man = JSON.parse(readFileSync(`${root}/public/data/${city}/city.json`)), own = JSON.parse(readFileSync(`${root}/cities/${city}/city.json`)), [x0, y0, x1, y1] = own.sheet || man.extent, big = 1 / 1.5;                            // one unit is a metre and a half
  const line = (p, shut, off = 1) => {
    const q = plain(p, off).map(([x, y]) => [Math.round((x - x0) * big), Math.round((y1 - y) * big)]).filter((a, i, l) => !i || a[0] !== l[i - 1][0] || a[1] !== l[i - 1][1]); if (q.length < (shut ? 3 : 2)) return '';
    return `M${q[0].join(' ')}l${q.slice(1).map((a, i) => `${a[0] - q[i][0]} ${a[1] - q[i][1]}`).join(' ').replaceAll(' -', '-')}${shut ? 'z' : ''}`;
  };
  const flat = (p) => Array.from({ length: p.length / 2 }, (_, i) => [p[i * 2], p[i * 2 + 1]]), all = (list, off) => list.map((p) => line(flat(p), true, off)).join('');
  let guess = '', known = '', guessed = 0, sure = 0;
  for (const [i, j] of man.tiles) {
    const X = man.grid[0] + i * man.tile, Y = man.grid[1] + j * man.tile, d = bin(`tiles/${i}_${j}.bin`); for (const f of d.bflag) f >> 3 & 3 ? sure++ : guessed++;
    if (X > x1 || Y > y1 || X + man.tile < x0 || Y + man.tile < y0) continue;
    for (let p = 0, q = 0, o = 0; p < d.pb.length; p++) for (let r = 0; r < d.pr[p]; r++) {
      const n = d.rn[q++], ring = Array.from({ length: n }, (_, k) => [X + d.xy[o + k * 2] / 50, Y + d.xy[o + k * 2 + 1] / 50]); o += n * 2; if (r) continue; ring.push(ring[0]);
      const s = line(ring, true); if (d.bflag[d.pb[p]] >> 3 & 3) known += s; else guess += s;
    }
  }
  const decks = new Streets(bin('streets.bin')).list.filter((s) => s.deck).map((s) => line(flat(s.p), false, 2)).join('');
  const layer = (d, look) => d && `<path d="${d}" ${look}/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.round((x1 - x0) * big)} ${Math.round((y1 - y0) * big)}"><path fill="${INK.paper}" d="M0 0h9999v9999H0z"/>` + layer(all(man.parks, 3), `fill="${INK.park}"`) + layer(all(man.water, 3), `fill="${INK.water}" stroke="${INK.coast}" stroke-width="2"`) + layer(all(man.land, 3), `fill="${INK.paper}" stroke="${INK.coast}" stroke-width="2"`) + layer(all(man.lakes.map((l) => l.p), 3), `fill="${INK.water}"`)
    + layer(decks, `fill="none" stroke="${INK.known}" stroke-width="11"`) + layer(decks, `fill="none" stroke="${INK.paper}" stroke-width="7"`) + layer(guess, `fill="${INK.guess}"`) + layer(known, `fill="${INK.known}" stroke="${INK.known}" stroke-width="2"`) + '</svg>';
  return { svg, guessed, sure, sheet: [x0, y0, x1, y1] };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) { const m = cityMap(process.argv[3]); writeFileSync(process.argv[2], m.svg); console.log(`${m.sure} buildings with walls that we know, ${m.guessed} guessed. ${Math.round(m.svg.length / 1024)} KB`); }
