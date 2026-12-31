// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// node tools/check-trial-arches.mjs [city] checks the rider's view and both feet of each race arch.
import { readFileSync } from 'node:fs';
import { courses } from '../src/play/trial.js';
import { trunks } from '../src/play/trunks.js';
import { LIGHTS } from '../src/world/props.js';
import { world } from './check-roam.mjs';

// Work in metres back from the arch and right of its centre. Clip a wall, or
// the diameter of a post, against the view from the eye to the banner.
// Dimensions from THINGS.arch in raceway.js and the 1.5 m square bases.
export function inspect(g, eye, obstacles) {
  const half = g.width / 2 + .9, top = g.z + 5.1 + Math.min(2.3, Math.max(1.35, half * .2));
  const back = (x, y) => (g.x - x) * g.dx + (g.y - y) * g.dy;
  const side = (x, y) => (x - g.x) * g.dy - (y - g.y) * g.dx;
  const d = back(eye.x, eye.y), s = side(eye.x, eye.y), z = eye.z + 1.6;
  if (!(d > 0)) return ['behind rider'];
  const hits = new Set();
  for (const { ax, ay, bx = ax, by = ay, bot, top: h, kind, r = 0 } of obstacles) {
    const a = back(ax, ay), b = back(bx, by), u = side(ax, ay), v = side(bx, by);
    if (Math.max(a, b) < -1 - r || Math.min(a, b) > d + 1 + r || h < Math.min(g.z - 1, eye.z) || bot > Math.max(z, top)) continue;
    // Both ends of a long wall may lie outside. Retain its interval inside
    // each half-plane, including the altitude of the bottom and top rays.
    let lo, hi;
    function clip(p, q) {
      if (p > 0 && q > 0) return false;
      if (p > 0) lo = Math.max(lo, p / (p - q));
      if (q > 0) hi = Math.min(hi, p / (p - q));
      return lo <= hi;
    }
    for (const leg of [-half, half]) {
      lo = 0; hi = 1;
      const w = .75 + r;
      if (clip(a - w, b - w) && clip(-a - w, -b - w) && clip(u - leg - w, v - leg - w) && clip(leg - u - w, leg - v - w)) hits.add(kind + ' at foot');
    }
    lo = 0; hi = 1;
    const left = (s + half) / d, right = (s - half) / d, low = (z - g.z - 5.1) / d, high = (z - top) / d;
    if (clip(-a - r, -b - r) && clip(a - d - r, b - d - r) &&
        clip(a * left - half - u - r, b * left - half - v - r) && clip(u - a * right - half - r, v - b * right - half - r) &&
        clip(g.z + 5.1 + low * a - h, g.z + 5.1 + low * b - h) && clip(bot - top - high * a, bot - top - high * b)) hits.add(kind + ' in view');
    if (kind === 'pole' && Math.abs(a - d) < 2 && Math.abs(u - s) < 1.5 + r && h >= eye.z && bot < z) hits.add('pole beside rider');
  }
  return [...hits];
}

export function solids(W, g) {
  const tiles = W.near(g.x, g.y, 52), out = [], walls = new Set();
  for (const [ax, ay, top, bot, r] of trunks({ city: W }, g.x, g.y, tiles, 52)) out.push({ ax, ay, bot, top, r, kind: 'trunk' });
  // A trunk can stand behind the cloth while branches come through it.
  // Estimate the dense part of the crown from the mapped height and spread.
  for (const { trees } of tiles) for (let i = 0; i < trees.length; i += 6) {
    if (trees[i + 5] & 64 && !W.trees?.every) continue;
    const z = trees[i + 2], h = trees[i + 3];
    out.push({ ax: trees[i], ay: trees[i + 1], bot: z + ((trees[i + 5] & 7) === 1 ? .1 : .34) * h, top: z + h, r: .8 * trees[i + 4], kind: 'crown' });
  }
  for (const { objs } of tiles) for (let i = 0; i < objs.length; i += 5) {
    const k = objs[i + 4], h = LIGHTS[k]?.[1] ?? ({ 6: 1.42, 7: 1, 9: 10, 10: 7, 15: 3, 39: 6, 42: 3.1 })[k];
    if (h) out.push({ ax: objs[i], ay: objs[i + 1], bot: objs[i + 2], top: objs[i + 2] + h, r: .15, kind: 'pole' });
  }
  for (let x = -48; x <= 48; x += 16) for (let y = -48; y <= 48; y += 16)
    for (const w of W.playerWalls(g.x + x, g.y + y, 12)) walls.add(w);
  for (const { ax, ay, bx, by, bot, top } of walls) out.push({ ax, ay, bx, by, bot, top, kind: 'wall' });
  return out;
}

export async function check(city) {
  const races = JSON.parse(readFileSync(new URL(`../cities/${city}/trials.json`, import.meta.url)));
  const { W, T, need } = await world(city);
  const ground = p => ({ ...p, z: T.surface(p.x, p.y, T.ground(p.x, p.y) + 1) });
  for (const c of races.flatMap(courses)) for (const [end, arch] of [['start', c.arch], ['finish', c.finish]]) {
    await need(arch.x - 52, arch.y - 52, arch.x + 52, arch.y + 52);
    const g = ground(arch), nearby = solids(W, g);
    for (const m of end === 'start' ? [c.start.m] : [Math.max(c.start.m, g.m - 40), Math.max(c.start.m, g.m - 20)]) {
      const p = c.gate(m), d = c.offset(m);
      const eye = ground(end === 'start' ? c.place(c.start) : { x: p.x + p.dy * d, y: p.y - p.dx * d });
      const hits = inspect(g, eye, nearby);
      console.log(c.key, end, Math.round(g.m - m) + ' m', hits.join(', ') || 'clear');
      if (hits.length) process.exitCode = 1;
    }
  }
}
if (import.meta.main) await check(process.argv[2] || 'vancouver');
