// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Faults that main already has, so that a pull request is judged by its own work: a fault that is listed in tools/known-faults.json
// and has not become worse is only named. The limits in tools/limits.json stay the goal, and this list only ever gets shorter or smaller.
// usage: npm run check -- --list-known-faults > check.log; node tools/known-faults.mjs check.log [speed.log]     writes the list again, and lowers every
// limit that the city has become better than (maintainer, for each new version). A log of `npm run speed` lowers the limits for drawing and memory too.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { tighten, write } from './limits.mjs';

const FILE = new URL('known-faults.json', import.meta.url);
// "vancouver ground, gap: 6585, limit 2906" is the fault "vancouver ground, gap" with 6585. Other numbers, such as kilometres, may change
export function readFault(line) {
  const m = line.match(/^(?:WRONG )?(.*): ([\d.]+)[^,]*, limit /);
  if (!m) return null;
  // Tile numbers and the place of a split identify the fault. One border must never excuse another.
  const key = / tile (border|corner) .* at /.test(m[1]) ? m[1] : m[1].replace(/[\d.]*\d/g, '#');
  return [key, +m[2]];
}
export const noWorse = (line, known) => { const f = readFault(line); return !!f && f[1] <= (known[f[0]] ?? -1); };
export const knownFaults = () => JSON.parse(readFileSync(FILE));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const found = readFileSync(process.argv[2], 'utf8').split('\n').filter((l) => l.startsWith('WRONG ')).map(readFault).filter(Boolean);
  writeFileSync(FILE, `${JSON.stringify(Object.fromEntries(found), null, 2)}\n`); console.log(`${found.length} known faults written`);
  const file = new URL('limits.json', import.meta.url), text = readFileSync(file, 'utf8'), { limits, lower } = tighten(JSON.parse(text), process.argv.slice(2).map((f) => readFileSync(f, 'utf8')).join('\n')); if (lower.length) writeFileSync(file, write(text, limits)); console.log(`${lower.length} limits lowered${lower.map((l) => `\n  ${l}`).join('')}`);
}
