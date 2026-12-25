// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Does something hold the water of every pond and lake in? Walks along each outline and compares the water with the land beside it, a stone edge
// or the fall into the next pool. Where the water stands higher than all of them, one looks under it, down to the sea. Along banks of earth it also
// counts corners sharper than water leaves them.
// usage: node tools/check-ponds.mjs [city]        lists the open places, the longest first, and exits with an error if there are any. MEND=file writes them for
//        pipeline/ponds.py, which sets a stone edge there: only here the land is known as the game draws it, with every path that has heights of its own
import { readFileSync, writeFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { held, LIFT } from '../src/world/ponds.js'; import { banksOf } from '../src/world/banks.js';

const CURB = .15, OVER = .02, TIDE = .3, SIDE = .35, EACH = 1;      // m: the tiles' own wall ends this far above the land; the least it stands over the water; lower lakes belong to the sea; how far a stone may stand from the outline; between two looks

const off = (p, x, y) => { let d = 1e9; for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i], ux = bx - ax, uy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy || 1))); d = Math.min(d, Math.hypot(ax + ux * t - x, ay + uy * t - y)); } return d; };
const ring = (p) => { const o = []; for (let i = 0; i < p.length; i += 2) o.push([p[i], p[i + 1]]); return [...o, o[0]]; };

// lakes: as in city.json; land(x, y): the ground as the game draws it -> { count, metres, open: [{ x, y, long, deep, lake, at }] }, at: the middle of every open piece
export function openWater(lakes, land, sea = 0) {
  const all = lakes.map((l) => ({ z: l.z + LIFT, p: ring(l.p), own: held({ lakes: [l] })[0] })), open = []; let metres = 0;
  all.forEach((l, k) => {
    if (l.z < sea + TIDE) return; let area = 0; for (let i = 1; i < l.p.length; i++) area += l.p[i - 1][0] * l.p[i][1] - l.p[i][0] * l.p[i - 1][1]; const s = Math.sign(area); let now = null;
    for (let i = 1; i < l.p.length; i++) {
      const [ax, ay] = l.p[i - 1], [bx, by] = l.p[i], L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / EACH)), nx = (by - ay) / L * s, ny = -(bx - ax) / L * s; if (L < .02) continue;
      for (let j = 0; j < n; j++) {
        const x = ax + (bx - ax) * (j + .5) / n, y = ay + (by - ay) * (j + .5) / n, low = Math.min(...[.4, .8, 1.4].map((d) => land(x + nx * d, y + ny * d))) + CURB; metres += L / n; let deep = l.z + OVER - low;
        if (deep > 0) for (const e of l.own?.edges || []) if (e.h >= l.z + OVER && off(e.p, x, y) < SIDE) deep = 0;
        if (deep > 0) for (const e of l.own?.falls || []) if (off(e.p, x, y) < SIDE) deep = 0;
        if (deep > 0) for (let q = 0; q < all.length; q++) if (q !== k && all[q].z > l.z - .05 && off(all[q].p, x, y) < SIDE) deep = 0;      // the next pool stands as high, or falls into this one
        if (deep <= 0) { now = null; continue; } if (!now) open.push(now = { x, y, long: 0, deep: 0, lake: k, at: [] }); now.at.push([x, y]); now.long += L / n; now.deep = Math.max(now.deep, deep);
      }
    }
  });
  return { count: lakes.length, metres, open: open.sort((a, b) => b.long - a.long) };
}

// corners of more than so many degrees within a metre along the banks of earth, away from their ends, where something built may hold them -> { metres, sharp: [{ x, y, turn }] }
export function sharpBanks(lakes, most = 35) {
  let metres = 0; const sharp = []; for (const w of banksOf({ lakes })) {
    const q = w.q, long = Math.hypot(0, q.slice(1).reduce((n, o, i) => n + Math.hypot(o[0] - q[i][0], o[1] - q[i][1]), 0)); metres += long; let at = 0;
    for (let i = 1; i + 1 < q.length; i++) { const [a, b, c] = [q[i - 1], q[i], q[i + 1]], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]], turn = Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1])) * 180 / Math.PI; at += Math.hypot(...u); if (turn > most && at > 4 && long - at > 4) sharp.push({ x: b[0], y: b[1], turn }); }
  }
  return { metres, sharp: sharp.sort((a, b) => b.turn - a.turn) };
}

export function checkPonds(city = 'vancouver', base = new URL(`../public/data/${city}/`, import.meta.url)) {
  const b = gunzipSync(readFileSync(new URL('terrain.bin', base))), man = JSON.parse(readFileSync(new URL('city.json', base))), T = landOf(parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), man, base); return { ...openWater(man.lakes || [], (x, y) => T.ground(x, y), man.seaLevel), banks: sharpBanks(man.lakes || []) };
}
export const sayPond = (o) => `${o.long.toFixed(0)} m at ${o.x.toFixed(0)}, ${o.y.toFixed(0)}: the water stands up to ${(o.deep * 100).toFixed(0)} cm above what is beside it`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = checkPonds(process.argv[2]), sum = r.open.reduce((n, o) => n + o.long, 0); console.log(`${sum.toFixed(0)} of ${r.metres.toFixed(0)} m of the edges of ${r.count} ponds and lakes are open`); for (const o of r.open.slice(0, Number(process.env.SHOW) || 30)) console.log(`  ${sayPond(o)}`); console.log(`${r.banks.sharp.length} sharp corners on ${r.banks.metres.toFixed(0)} m of bank`); for (const o of r.banks.sharp.slice(0, Number(process.env.SHOW) || 30)) console.log(`  ${o.turn.toFixed(0)}° at ${o.x.toFixed(0)}, ${o.y.toFixed(0)}`); if (process.env.MEND) writeFileSync(process.env.MEND, JSON.stringify(r.open)); process.exit(sum >= 1 && !process.env.MEND ? 1 : 0);
}
