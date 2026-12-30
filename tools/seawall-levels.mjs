// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Step 20 fits the granite to the ground that is actually in the map, including the paths laid in step 18.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js';
import { landOf } from './rock.mjs';

const base = pathToFileURL(process.argv[2] + '/'), man = JSON.parse(readFileSync(new URL('city.json', base)));
const b = gunzipSync(readFileSync(new URL('terrain.bin', base)));
const T = landOf(parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), man, base);
const points = JSON.parse(readFileSync(0, 'utf8'));
process.stdout.write(JSON.stringify(points.map(([x, y]) => T.level(x, y))));
