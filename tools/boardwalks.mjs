// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Step 23 sends the bridge descriptions and the positions of possible openings.
// Measure the first board the game would build, with just that bridge's floors.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { whole } from '../src/core/bits.js';
import { parse } from '../src/city/format.js';
import { lay, stand } from '../src/world/trailside.js';
import { landOf } from './rock.mjs';

const base = pathToFileURL(process.argv[2] + '/'), manifest = JSON.parse(readFileSync(new URL('city.json', base)));
function load() {
  const b = gunzipSync(readFileSync(new URL('terrain.bin', base)));
  return parse(b.byteLength === b.buffer.byteLength ? b.buffer : b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
}
const terrain = landOf(load(), manifest, base);
const { things, joints } = JSON.parse(readFileSync(0, 'utf8'));
const rows = joints.map(([i, x, y, ux, uy]) => {
  terrain.floors.length = 0;
  const all = whole(lay({ things: [things[i]], walks: [] }, { terrain }));
  const board = all.joints.find((p) => Math.hypot(p.x - x, p.y - y) < .002);
  if (!board) return null;
  stand(all, { terrain, city: { addWalls() {} } });
  // The two verges can be at quite different heights on a bank. A tile
  // can also lift the ground anywhere from zero to one curb. Check both
  // extremes, one wheel sample either side of the joint, across the width.
  return [-1, -.5, 0, .5, 1].map((side) => {
    const d = side * things[i].half, a = x - d * uy, b = y + d * ux;
    const z = terrain.deck(a, b), wheels = [];
    if (z === null) return null;
    for (const step of [0, .15]) {
      terrain.step = () => step;
      for (const s of [-.08, .08]) wheels.push(terrain.surface(a + s * ux, b + s * uy, z + .6));
    }
    return [terrain.ground(a, b), z + .02, board.height(d), ...wheels];
  });
});
process.stdout.write(JSON.stringify(rows));
