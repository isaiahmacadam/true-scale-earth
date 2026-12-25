// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Some hosts serve only text and images. This turns every .bin file of a build into a .json file
// holding the same bytes as base64. Build with VITE_DATA_EXT=json so the game asks for those names.
// Tiles and shops are bundled by column (tiles/c<i>.json holds every <i>_<j>, shops/c<i>.json also the tiles for afar as ~<i>_<j>), so an update is a handful of files,
// and the whole game stays below the 512 files that such a host may take.
//   node tools/text-data.mjs <build folder>
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync, unlinkSync, statSync } from 'node:fs';
import { join } from 'node:path';

const walk = (d) => readdirSync(d).forEach((f) => { const p = join(d, f); if (statSync(p).isDirectory()) return walk(p); if (!p.endsWith('.bin')) return; writeFileSync(p.replace(/\.bin$/, '.json'), JSON.stringify(readFileSync(p).toString('base64'))); unlinkSync(p); });
const bundle = (d) => readdirSync(d).forEach((f) => {
  const p = join(d, f); if (!statSync(p).isDirectory()) return; if (f === 'distant') return; if (f !== 'tiles' && f !== 'shops') return bundle(p);
  const col = {}, afar = join(d, 'distant'); if (f === 'shops' && existsSync(afar)) { for (const n of readdirSync(afar)) (col[n.split('_')[0]] ||= {})[`~${n.slice(0, -4)}`] = readFileSync(join(afar, n)).toString('base64'); rmSync(afar, { recursive: true }); }
  for (const n of readdirSync(p)) { const m = n.match(/^(-?\d+)_-?\d+\.bin$/); if (!m) continue; (col[m[1]] ||= {})[n.slice(0, -4)] = readFileSync(join(p, n)).toString('base64'); unlinkSync(join(p, n)); }
  for (const i in col) writeFileSync(join(p, `c${i}.json`), JSON.stringify(col[i]));
});
bundle(process.argv[2]); walk(process.argv[2]);
const count = (d) => readdirSync(d).reduce((n, f) => n + (statSync(join(d, f)).isDirectory() ? count(join(d, f)) : 1), 0), files = count(process.argv[2]); console.log(`${files} files`); if (files > 512) { console.error('Too many: a host for text takes 512 at most.'); process.exitCode = 1; }
