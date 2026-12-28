// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Railings follow the edge and leave the way free: none stands across a path that goes on behind it, and a footbridge over the water
// has sides without corners, for a real one curves or runs straight. Reads the tiles as they are stored.
// usage: node tools/check-railings.mjs [city]
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { PIECES } from '../src/world/props.js'; import { Network } from '../src/life/network.js'; import { landOf } from './rock.mjs';

const HALF = .8, PAST = 1.6, BEND = 40;                // m: half a railing, a little short; how far behind it the path has to go on; degrees within 1.5 m of a side that are a corner

export function checkRailings(city = 'vancouver', base = new URL(`../public/data/${city}/`, import.meta.url)) {
  const raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base))), T = landOf(raw('terrain.bin'), man, base), net = new Network(raw('network.bin'));
  const grid = new Map(), wrong = []; let pieces = 0, sides = 0;
  for (const w of net.walks) { const p = w.line.p; for (let i = 0; i + 3 < p.length; i += 2) { const [ax, ay, bx, by] = p.subarray(i, i + 4), L = Math.hypot(bx - ax, by - ay); if (L < .1) continue; const s = [ax, ay, bx, by, L]; for (let t = 0, k = null; t <= L; t += 4) { const q = `${Math.floor((ax + (bx - ax) * t / L) / 8)},${Math.floor((ay + (by - ay) * t / L) / 8)}`; if (q !== k) (grid.get(k = q) || grid.set(q, []).get(q)).push(s); } } }
  const dry = (x, y, near) => T.surface(x, y, near ? T.level(x, y) + near : 1e3) > man.seaLevel + .5, round = (n, r, [x, y]) => [...Array(n).keys()].map((q) => [x + Math.cos(q / n * Math.PI * 2) * r, y + Math.sin(q / n * Math.PI * 2) * r]);
  const ashore = (p) => [3, 5, 7].some((r) => round(12, r, p).some(([x, y]) => T.deck(x, y) === null && T.level(x, y) > man.seaLevel + .5 && T.ground(x, y) > man.seaLevel)), juts = (p) => round(16, 1.6, p).filter(([x, y]) => dry(x, y)).length < 8;      // near the land; a corner that sticks out, for one that goes in is where two floors meet
  for (const [i, j] of man.tiles) {
    const d = raw(`tiles/${i}_${j}.bin`), { x: ox, y: oy } = d.meta;
    for (let k = 0; k < d.ok.length; k++) {
      if (!PIECES.has(d.ok[k] & 63) || d.ok[k] & 128) continue; pieces++; const x = d.oxy[k * 2] / 50 + ox, y = d.oxy[k * 2 + 1] / 50 + oy, a = d.oa[k] / 65535 * Math.PI * 2, u = [-Math.sin(a) * HALF, Math.cos(a) * HALF], I = Math.floor(x / 8), J = Math.floor(y / 8); let hit = false;
      for (let q = 0; q < 9 && !hit; q++) for (const [ax, ay, bx, by, L] of grid.get(`${I + q % 3 - 1},${J + (q / 3 | 0) - 1}`) || []) {
        const vx = (bx - ax) / L, vy = (by - ay) / L, w = u[0] * vy - u[1] * vx; if (Math.abs(w) < HALF * .35) continue; const t = ((ax - x) * vy - (ay - y) * vx) / w, s = ((ax - x) * u[1] - (ay - y) * u[0]) / w; if (Math.abs(t) > 1 || s < 0 || s > L) continue;
        const X = x + u[0] * t, Y = y + u[1] * t; if (dry(X + vx * PAST, Y + vy * PAST, 1) && dry(X - vx * PAST, Y - vy * PAST, 1)) { hit = true; break; }
      }
      if (hit) wrong.push({ what: 'a railing across a path', x: Math.round(x), y: Math.round(y) });
    }
    for (let k = 0, o = 0; k < d.dedgen.length; o += d.dedgen[k] * 2, k++) {
      if ((d.dedgek[k] & 63) !== 4) continue; const p = []; for (let q = 0; q < d.dedgen[k]; q++) p.push([d.dedge[o + q * 2] / 50 + ox, d.dedge[o + q * 2 + 1] / 50 + oy]); const c = [0]; for (let q = 1; q < p.length; q++) c.push(c[q - 1] + Math.hypot(p[q][0] - p[q - 1][0], p[q][1] - p[q - 1][1])); const L = c.at(-1); if (L < 6) continue; sides += L;
      const at = (s) => { let q = 1; while (q < p.length - 1 && c[q] < s) q++; const t = (s - c[q - 1]) / (c[q] - c[q - 1] || 1); return [p[q - 1][0] + (p[q][0] - p[q - 1][0]) * t, p[q - 1][1] + (p[q][1] - p[q - 1][1]) * t]; }; let last = -9;
      for (let s = 1.5; s < L - 1.5; s += .5) { const [a, b, e] = [at(s - 1.5), at(s), at(s + 1.5)], turn = Math.abs(Math.atan2((b[0] - a[0]) * (e[1] - b[1]) - (b[1] - a[1]) * (e[0] - b[0]), (b[0] - a[0]) * (e[0] - b[0]) + (b[1] - a[1]) * (e[1] - b[1]))) * 57.3; if (turn < BEND || s - last < 4) continue; if (ashore(b) || !juts(b)) continue; last = s; wrong.push({ what: `a corner of ${Math.round(turn)} degrees in the side of a footbridge`, x: Math.round(b[0]), y: Math.round(b[1]) }); }      // where it meets the land it may have one
    }
  }
  return { pieces, sides: Math.round(sides), wrong };
}
export const sayRailing = (o) => `${o.what} at ${o.x}, ${o.y}`;
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const r = checkRailings(process.argv[2]); console.log(r.pieces, 'pieces of railing and stone edge,', r.sides, 'm of footbridge sides,', r.wrong.length, 'wrong'); for (const o of r.wrong) console.log(' ', sayRailing(o)); }
