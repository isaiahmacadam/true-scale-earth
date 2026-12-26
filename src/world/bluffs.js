// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Overgrown bluffs above a beach. The map knows the slope of such a bank, but draws it as bare gravel or lawn. A skin of leaves and earth lies over it, as thick as the
// laser scan saw it, and shrubs stand on it where the scan saw some. It follows the land that the map draws and is never more than a thicket above it. Where a map still
// has a terrace with a wall instead of the bank (before pipeline/bluffs.py had a say in steps 03, 05 and 06), nothing lies on it: a wall under a cloth of moss looks worse than a wall.
// Where that is comes from cities/<city>/bluffs.json (pipeline/bluffs.py), with its source and its guesses. To ride and walk on, nothing changes.
// 3D made with: Claude Opus 5.6
import { FINISH, Site } from './site.js';

const chance = (x, y, k) => { const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
const KERB = .15, LEAST = .16, MOST = 1.5, RIM = .12, SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]], NINE = [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => [a, b])), AROUND = NINE.map(([a, b]) => [a * 1.8, b * 1.8]);      // m: a lawn above the land; how far the skin lies above that; how deep its edge lies below it
export const SECTION = 100;      // m of shore that are one shape
const GREENS = ['#3f4d24', '#4a5629', '#38451f', '#56592f'], KINDS = [22, 23, 25, 18];      // leaves in the shade of each other; willow, alder, hawthorn, hazel: YEARS in pipeline/species.py

// bluffs.json holds only how far each height lies from what its neighbours let one expect, and of each shrub how far it stands from the one before: see `pack` in pipeline/bluffs.py. This is the way back
export function unpack({ skin: packed, shrubs: steps, ...rest }) {
  let y = 0, x = 0, before = new Map(), row = new Map(); const at = (i) => row.get(i) ?? null, low = (i) => before.get(i) ?? null;
  const rows = packed.map(([dy, dx, ...d]) => {
    if (dy) { before = dy === 1 ? row : new Map(); row = new Map(); } y += dy; x += dx;
    return [y, x, ...d.map((v, i) => { const left = i ? at(x + i - 1) : null, b = low(x + i), c = low(x + i - 1), h = v + (left !== null && b !== null && c !== null ? left + b - c : left ?? b ?? 0); row.set(x + i, h); return h; })];
  });
  let a = 0, b = 0; return { ...rest, skin: rows, shrubs: steps.map(([dx, dy, h]) => [a += dx, b += dy, h]) };
}

// The skin: one point near the middle of every metre, and triangles between them, [a, b, c, green]. Points are worked out when somebody asks for them, piece of shore by piece of shore
export function skin({ skin: rows }, terrain, owns = () => true) {
  const key = (x, y) => (x + 1e5) * 4e5 + y + 1e5, at = new Map(), pieces = new Map(), points = new Map(), has = (x, y) => at.has(key(x, y)), land = (x, y) => terrain.level(x, y) + KERB;
  const wall = (x, y) => AROUND.some(([a, b]) => { const d = terrain.deck?.(x + a, y + b) ?? null; return d !== null && Math.abs(d - land(x, y)) > 1; });
  for (const [y, x0, ...h] of rows) h.forEach((v, i) => {      // how thick the leaves are here, a little uneven
    const x = x0 + i; if (wall(x + .5, y + .5)) return; const k = Math.floor(x / SECTION) + '_' + Math.floor(y / SECTION);
    at.set(key(x, y), Math.min(MOST, Math.max(LEAST, v / 10 - land(x + .5, y + .5) + (chance(x, y, 3) - .4) * 1.2))); (pieces.get(k) ?? pieces.set(k, []).get(k)).push([x, y]);
  });
  let inside = [...pieces.values()].flat();
  for (let i = 0; i < 3; i++) {      // the thicket rises from its edge, by at most half a metre a step
    const still = new Set(inside.map(([x, y]) => key(x, y))), deeper = []; for (const c of inside) if (SIDES.every(([a, b]) => still.has(key(c[0] + a, c[1] + b)))) deeper.push(c); else at.set(key(...c), Math.min(at.get(key(...c)), i * .5));
    inside = deeper;
  }
  const P = (x, y) => {      // the mean of nine: a thicket has humps, no points
    const k = key(x, y); if (!at.has(k)) return null; const known = points.get(k); if (known) return known;
    const inner = SIDES.every(([a, b]) => has(x + a, y + b)), off = (n) => (inner ? (chance(x, y, n) - .5) * .5 : 0), px = x + .5 + off(1), py = y + .5 + off(2);
    const p = [px, py, land(px, py) + (inner ? NINE.reduce((sum, [a, b]) => sum + (at.get(key(x + a, y + b)) ?? 0), 0) / 9 : -RIM)]; points.set(k, p); return p;
  };
  const tris = (piece) => pieces.get(piece).flatMap(([x, y]) => {
    if (!owns(x, y)) return [];
    const [a, b, c, d] = [P(x, y), P(x + 1, y), P(x + 1, y + 1), P(x, y + 1)], green = Math.floor((Math.sin(x * .13 + y * .31) + Math.sin(x * .047 - y * .19) + 2) * .999);
    if (b && c && d) return Math.abs(a[2] - c[2]) < Math.abs(b[2] - d[2]) ? [[a, b, c, green], [a, c, d, green]] : [[a, b, d, green], [b, c, d, green]];
    return b && d ? [[a, b, d, green]] : b && c ? [[a, b, c, green]] : c && d ? [[a, c, d, green]] : [];
  });
  return { pieces: [...pieces.keys()], tris, height: (x, y) => P(Math.floor(x), Math.floor(y))?.[2] ?? null };
}

// the shrubs for city.plant: [x, y, height, radius, kind, foot]. Their stems begin below the skin
export const shrubs = ({ shrubs: list }, { height }) => list.flatMap(([x, y, h]) => { const z = height(x, y), k = chance(x, y, 4), tall = Math.max(1.6, h * 1.25); return z === null ? [] : [[x + .5, y + .5, tall, Math.max(.9, Math.min(2.3, h * .62)) * (.85 + chance(x, y, 5) * .3), 3 + 256 * KINDS[Math.floor(k * KINDS.length)], z - tall * .34]]; });

// Each tile owns the squares that start in it. Keep five more metres for the far corner, its nine neighbours and the three steps of the taper.
// Only the tiles that supply those heights have to arrive before this one can grow.
function banks(list, { grid, extent, tile, rock = [] }) {
  const [X, Y] = grid || extent, at = (x, y) => [Math.floor((x - X) / tile), Math.floor((y - Y) / tile)], fine = new Set(rock.map(([i, j]) => i + '_' + j)), jobs = new Map();
  for (const [y, x, ...row] of list.skin) {
    const [first, j] = at(x, y), [last] = at(x + row.length - 1, y);
    for (let i = first; i <= last; i++) jobs.set(i + '_' + j, [X + i * tile, Y + j * tile]);
  }
  return [...jobs].map(([id, [a, b]]) => {
    const owns = (x, y) => x >= a && x < a + tile && y >= b && y < b + tile, rows = [], need = new Set();
    for (const [y, x, ...row] of list.skin) {
      if (y < b - 5 || y >= b + tile + 5) continue;
      const l = Math.max(x, a - 5), r = Math.min(x + row.length, a + tile + 5); if (l >= r) continue;
      rows.push([y, l, ...row.slice(l - x, r - x)]);
      const [first, j] = at(l, y), [last] = at(r - 1, y);
      for (let i = first; i <= last; i++) { const key = i + '_' + j; if (fine.has(key)) need.add(key); }
    }
    return { id, owns, skin: rows, shrubs: list.shrubs.filter(([x, y]) => owns(x, y)), need: [...need].map((k) => jobs.get(k)) };
  });
}

const breath = () => new Promise((ok) => setTimeout(ok, 40));      // between two pieces, so that no picture waits for more than one
export async function bluffs({ city, terrain, man }) {
  const file = man.own('bluffs.json'); if (!file) return; const jobs = banks(unpack((await file()).default), man), { crags } = terrain;
  // City.drop frees the tile's meshes. A return needs a fresh skin, but City already keeps its plants.
  const drawn = new WeakSet();
  const grow = async () => {
    for (const q of jobs) {
      const t = city.tiles.get(q.id);
      if (!t || drawn.has(t) || !q.need.every(([x, y]) => crags.x !== null && crags.tiles.has(crags.key(x, y)))) continue;
      const whole = skin(q, terrain, q.owns);
      for (const piece of whole.pieces) {
        const l = whole.tris(piece); if (!l.length) continue;
        await breath(); if (city.tiles.get(q.id) !== t) break; const s = new Site(terrain);
        GREENS.forEach((c, i) => { const own = l.filter((t) => t[3] === i); if (own.length) s.raw(own.flatMap(([a, b, c]) => [a, b, c].flatMap(([x, y, z]) => [x, z, -y])), { c, r: 1, finish: FINISH.meadow }); });
        const g = s.finish(); g.name = 'bluff'; t.group.add(g);
      }
      drawn.add(t);
      if (q.shrubs) { await breath(); city.plant(shrubs(q, whole)); q.shrubs = null; city.redrawTrees(q.id); }
    }
  };
  // One queue for all arrivals, including the last neighbour supplying heights for an earlier tile.
  let work = Promise.resolve();
  city.onRock = (id) => {
    if (!id || jobs.some((q) => q.id === id)) work = work.then(grow).catch((e) => console.warn('bluffs', e));
    return work;
  };
  await city.onRock();
}
