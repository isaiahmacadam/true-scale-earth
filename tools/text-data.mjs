// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Some hosts serve only text and images. This turns every .bin file of a build into a .json file
// holding the same bytes as base64. Build with VITE_DATA_EXT=json so the game asks for those names.
// Tiles are bundled by column (tiles/c<i>.json holds every <i>_<j>), so an update is a handful of files.
//   node tools/text-data.mjs <build folder>
import { readdirSync, readFileSync, writeFileSync, unlinkSync, statSync } from 'node:fs';
import { join } from 'node:path';

const walk = (d) => readdirSync(d).forEach((f) => { const p = join(d, f); if (statSync(p).isDirectory()) return walk(p); if (!p.endsWith('.bin')) return; writeFileSync(p.replace(/\.bin$/, '.json'), JSON.stringify(readFileSync(p).toString('base64'))); unlinkSync(p); });
const bundle = (d) => readdirSync(d).forEach((f) => {
  const p = join(d, f); if (!statSync(p).isDirectory()) return; if (f !== 'tiles') return bundle(p);
  const col = {}; for (const n of readdirSync(p)) { const m = n.match(/^(-?\d+)_-?\d+\.bin$/); if (!m) continue; (col[m[1]] ||= {})[n.slice(0, -4)] = readFileSync(join(p, n)).toString('base64'); unlinkSync(join(p, n)); }
  for (const i in col) writeFileSync(join(p, `c${i}.json`), JSON.stringify(col[i]));
});
bundle(process.argv[2]); walk(process.argv[2]);
