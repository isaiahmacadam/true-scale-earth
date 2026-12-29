// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Where somebody can step out of an aircraft: the nearest spot around it where a person really stands and stays.
import { afloat, floor, solid } from './contact.js'; import { below, known, within } from './aboard.js'; import { within as indoors } from './resume.js';

// the water of a lake or a pond over the ground at a point, or null: the maps know that ground as land
export const pond = (r, x, y, z) => r.sky.pond?.(x, y, z) ?? null;
// Is a wall or a cabin within a shoulder's width? Whatever happens, nothing about the player is left changed.
// Asked a hair beside the place, twice: exactly on the line of a wall there is no side to be pushed to, and it would count as free
export function walled(r, x, y, z) {
  const { z: Z, floor: F, on, boxes, city } = r; try { r.z = r.floor = z; r.on = true; r.boxes ||= []; return [[.01, 0], [0, .01]].some(([u, v]) => Math.hypot(...r.collide(x + u, y + v, .34)) >= .05) || !!city.atWall?.(x, y, z); } finally { r.z = Z; r.floor = F; r.on = on; r.boxes = boxes; }
}
// Is there room for somebody at a place: no wall, no deck of a boat overhead, and no building around it, unless this is its topmost roof there?
// A lower roof inside of a higher part of the same building is drawn too, but nobody gets out of there: up on a building only its topmost roof is a way out,
// or one would end up in a closed room. On the ground a roof overhead is no hindrance, there it may be a canopy.
// Nor on the upper storeys of a landmark with rooms, a terrace or a roof garden among them: indoors nobody gets in again
export function clear(r, x, y, z) {
  const { sky, city } = r; if (below(r, x, y, 1e3) > z + .6 || city.indoors?.(x, y, z)) return false; const roof = city.roof?.(x, y, 1e4) ?? -1e9;
  if (roof > z + 1.1 && z > r.t.surface(x, y, z + .3) + 1) return false;
  if (!(Math.abs(roof - z) < 1.1) && (indoors(city, x, y, z) || (sky.inCity(x, y) && sky.roofed?.(x, y) && sky.top(x, y) > z + 1.2))) return false;
  return !walled(r, x, y, z);
}
// The one rule for a way out, whichever search found it. z is the height of the floor right there, not of one beside it: somebody has room there,
// it is neither under water nor the bed of the sea or a lake, and from there one can get in again. back(x, y, z) says the last, with the limit that boarding itself uses
export const good = (r, x, y, z, back) => Number.isFinite(z) && z >= (r.sky.sea ?? -1e9) + .3 && pond(r, x, y, z) === null && (!back || back(x, y, z)) && clear(r, x, y, z);
// Up on a building the map of heights is no floor: it is coarse and knows no hole. There, drawn roof lies all around the feet, and within a step there is
// no opening with roof again behind it, such as a skylight or a shaft. The outer edge of a roof is no such hole: on a narrow ledge one may stand
const STEP = 1, AROUND = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);      // m
function whole(r, x, y, z) {
  if (!r.city.roof || !(z > r.t.surface(x, y, z + .3) + 1)) return true;
  const gap = (u, v) => Math.max(r.city.roof(x + u, y + v, 1e4), r.t.surface(x + u, y + v, z + .3)) < z - .8, again = (u, v) => [3, 4.5, 6, 7.5].some((d) => Math.abs(r.city.roof(x + u * d, y + v * d, z + 1) - z) < .8);
  return AROUND.every(([u, v]) => !gap(u * .5, v * .5) && !(gap(u * STEP, v * STEP) && again(u, v)));
}
// does somebody stay there, or slide off a steep roof or over an edge?
const firm = (r, x, y, z) => whole(r, x, y, z) && [[.5, 0], [-.5, 0], [0, .5], [0, -.5]].every(([u, v]) => { const g = Math.max(floor(r, x + u, y + v, z + .4), r.city.roof?.(x + u, y + v, z + .8) ?? -1e9); return Math.abs(g - z) < .8; });
const DOOR = [2.6, 3.4, 4.5, 6], AFAR = [2.6, 3.4, 4.5, 6, 8, 11, 14, 18, 23, 29, 36, 44, 53], BANK = Array.from({ length: 24 }, (_, i) => 60 + i * 12);      // m around it, and from the middle of a lake
// The nearest free place to stand beside it when it stands at a point, on every side: [x, y, z, which way], or null. On water that takes a dock or a shore close by.
// leaves: the crowns of trees above are no hindrance. tall: how far up or down it may be
export function door(r, X, Y, Z, { rings = DOOR, wet = false, leaves = false, tall = wet ? 4 : 1, back } = {}) {
  for (const d of rings) for (let k = 0; k < 16; k++) {
    const a = r.a + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8 + Math.PI / 2, x = X + Math.cos(a) * d, y = Y + Math.sin(a) * d; if (!r.sky.inCity(x, y)) continue; const on = wet ? -1e9 : below(r, x, y, Z + .3, true); if (on > Z - 1) { if (good(r, x, y, on, back)) return [x, y, on, a]; continue; } if (known(r, x, y) || afloat(r, x, y, Z + 1) !== null || within(r, x, y, Z + .5)) continue;
    let z = floor(r, x, y, Z + (wet ? 2.4 : tall > 1 ? tall : .8)); if (z > r.t.surface(x, y, z + .3) + 1 && r.city.roof) { const roof = r.city.roof(x, y, z + 1); if (!(Math.abs(roof - z) < 1.1)) continue; z = roof; }      // the roof as it is drawn: from below it one would fall into the house
    if (Math.abs(z - Z) > tall) continue; if (!wet && !r.sky.hard(x, y)) { const q = solid(r, x, y, z + 1, [0, 0, 0]); if (q && !(leaves && q.tree)) continue; } if (!good(r, x, y, z, back) || !firm(r, x, y, z)) continue; return [x, y, z, a];
  } return null;
}
// Out of something that stands already, always: beside it if there is room, else under the crowns, else at the nearest free spot. From a lake on its shore.
// First only where one can get in again. Is there no such place, on a narrow ledge or on a lake, then further off: whoever asked sees by the same limit that it can't wait there, and sends it home
const far = (r, X, Y, Z, back) => door(r, X, Y, Z, { rings: AFAR, leaves: true, tall: 6, back });
export const out = (r, X, Y, Z, back) => door(r, X, Y, Z, { back }) || door(r, X, Y, Z, { leaves: true, back }) || far(r, X, Y, Z, back) || (back && far(r, X, Y, Z)) || (pond(r, X, Y, Z) !== null ? door(r, X, Y, Z, { rings: BANK, leaves: true, tall: 12 }) : null);
