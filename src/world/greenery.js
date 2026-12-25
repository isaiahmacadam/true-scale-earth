// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Greenery that the map does not know: thick shrubs, clipped ones, single trees. A city lists it in cities/<city>/greenery.json,
// every place with its source. A bed is a line along its front, how deep it goes back from there, and how high its shrubs grow in front
// and at the back; where each one stands follows from the place, so it is there again when you come back. 3D made with: Claude Opus 5.6
import { bluffs } from './bluffs.js';
const chance = (x, y, k) => { const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };

// The shrubs of a bed: [{ x, y, w, h, k }], w and h in metres, k as THINGS in gardens.js. `share`: how much of the bed they fill
export function shrubs({ edge, deep, side, low, high, share = .94, clipped = false }) {
  const out = [], e = side === 'left' ? 1 : -1; let odd = 0;
  for (let i = 0; i < edge.length - 1; i++) {
    const [a, b] = [edge[i], edge[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), c = (b[0] - a[0]) / L, s = (b[1] - a[1]) / L;
    for (let d = low * .6; d < deep; ) {      // row by row, the plants further back taller and further apart
      const t = Math.min(1, d / Math.min(deep, 3.2)), tall = low + (high - low) * t * t * (3 - 2 * t), gap = .55 + tall * .34; odd ^= 1;
      for (let u = gap * (odd ? .5 : .95); u < L - gap * .4; u += gap) {
        const r = (k) => chance(a[0] + u * c, a[1] + d * 3.1, k), v = u + (r(1) - .5) * gap * .5, o = (d + (r(2) - .5) * gap * .5) * e, h = tall * (.68 + r(3) * .62); if (r(4) > share) continue;
        out.push({ x: a[0] + c * v - s * o, y: a[1] + s * v + c * o, w: Math.min(2.4, clipped ? h * 1.25 : .5 + h * .62) * (.9 + r(5) * .25), h, k: clipped ? 2 : 0 });
      }
      d += gap * .85;
    }
  }
  return out;
}
// Some of the shrubs that nobody clips are small trees of many stems whose trunk is below the ground, so that they have loose leaves of their own
// and change with the seasons. One of those has as many leaves as a tree, so there is one every APART metres, wider than the rest, and
// the others fill the space between them.
const TALL = .85, APART = 2.5, YEARS = [0, 0, 25, 31, 2, 23], all = ({ places }) => places.flatMap((p) => (p.beds || []).flatMap(shrubs));
function sort(list) {
  const loose = [], rest = []; for (const o of all(list).sort((a, b) => b.h - a.h)) (!o.k && o.h > TALL && !loose.some((q) => Math.hypot(q.x - o.x, q.y - o.y) < APART) ? loose : rest).push(o);
  return { loose, rest };
}
export const grown = (list) => sort(list).rest.map((o) => o.k || o.h <= TALL ? o : { ...o, h: TALL * (.8 + o.h * .12) });      // low between them, a tall one alone would be a green ball
// Single shrubs, each measured or placed by hand: [east, north, width, height, 1 for a clipped one]
export const single = ({ places }) => places.flatMap((p) => (p.shrubs || []).flatMap((b) => b.at.map(([x, y, w, h, clipped]) => ({ x, y, w, h, k: clipped ? 2 : 0 }))));
// for city.plant: a tree listed here takes the place of what the map has within `swap` metres. height: the ground at a place
export const planted = (list, height) => [
  ...list.places.flatMap((p) => (p.trees || []).map(({ at, high, wide, kind, swap }) => [...at, high, wide, kind, null, swap])),
  ...sort(list).loose.map(({ x, y, w, h }) => [x, y, h * 1.5, Math.max(w * .62, h * .7), 3 + 256 * YEARS[Math.floor(chance(x, y, 7) * YEARS.length)], height(x, y) - h * .42]),
];
// the list of this city, if it has one, planted once its gardens are there
export async function green(gardens) {
  gardens.bluffs = bluffs(gardens).catch((e) => console.warn('bluffs', e));
  const { city, terrain, man } = gardens, file = man.own('greenery.json'); if (!file) return; const { default: list } = await file();
  for (const p of list.places) gardens.own([...grown({ places: [p] }), ...single({ places: [p] })]); city.plant(planted(list, (x, y) => terrain.ground(x, y))); city.redrawTrees();
}
