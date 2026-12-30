// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The land as the game has it: its grid, the paths with heights of their own, the rock beside them that comes with a few tiles
// (`rock` in city.json lists them), and the places where it meets a bridge. Everything that asks for the height of the ground in all of the city uses this.
import { existsSync, readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { Joints, lift } from '../src/city/joints.js'; import { Land } from '../src/city/land.js'; import { jointsOf } from '../src/city/mouths.js'; import { Crags } from '../src/city/profile.js'; import { Terrain } from '../src/city/terrain.js';

// How the land meets the bridges of a tile stands in the tile, so it is read when somebody first asks for a height there. Nobody has to load anything before, and whatever is built on the land stands right at once.
// It is worked out as the tile's worker does it: on land of its own, with this tile's rock alone
class Bridged extends Joints {
  constructor(T, man, open) { super(); const have = new Set((man.tiles || []).map(([i, j]) => `${i},${j}`)), [a, b] = man.grid || [0, 0], S = man.tile; this.read = (i, j) => { if (!have.delete(`${i},${j}`)) return; const d = open(i, j); if (!d?.dedgen?.length) return; const { x, y } = d.meta, land = new Land(T.parts(), man.extent); land.crags = new Crags(); land.crags.add(x, y, d.crag); super.add(x, y, jointsOf(d, land, x, y, lift)); }; this.of = (v, k) => Math.floor((v - (k ? b : a)) / S); }
  come(x, y) { const i = this.of(x, 0), j = this.of(y, 1); if (i !== this.i || j !== this.j) { this.i = i; this.j = j; this.read(i, j); } }
  add() {}      // whoever loads a tile brings what is known here already
  has(x, y) { this.come(x, y); return super.has(x, y); }
  at(x, y, z) { this.come(x, y); return super.at(x, y, z); }
}

// terr: terrain.bin, parsed. man: city.json. base: the folder of both, with a slash at its end
export function landOf(terr, man, base) {
  const T = new Terrain(terr, man.extent), open = (i, j) => { const f = new URL(`tiles/${i}_${j}.bin`, base); if (!existsSync(f)) return null; const b = gunzipSync(readFileSync(f)); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
  for (const [i, j] of man.rock || []) { const d = open(i, j); T.crags.add(d.meta.x, d.meta.y, d.crag); } T.joints = new Bridged(T, man, open); return T;
}
