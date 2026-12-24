// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The land as the game has it: its grid, the paths with heights of their own, and the rock beside them that comes with a few tiles
// (`rock` in city.json lists them). Everything that asks for the height of the ground in all of the city uses this.
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { Terrain } from '../src/city/terrain.js';

// terr: terrain.bin, parsed. man: city.json. base: the folder of both, with a slash at its end
export function landOf(terr, man, base) {
  const T = new Terrain(terr, man.extent); for (const [i, j] of man.rock || []) { const b = gunzipSync(readFileSync(new URL(`tiles/${i}_${j}.bin`, base))), d = parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); T.crags.add(d.meta.x, d.meta.y, d.crag); } return T;
}
