// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Carries out public/places.json when the game is published.
// usage: node tools/apply-places.mjs before    puts places back to their last checked version, run before the build
//        node tools/apply-places.mjs after     takes hidden places out of the finished build in dist/
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync } from 'node:fs';

process.chdir(new URL('..', import.meta.url).pathname);
for (const [id, { show }] of Object.entries(JSON.parse(readFileSync('public/places.json', 'utf8')))) {
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error(`"${id}" is not a place`);
  const dirs = [`cities/${id}`, `public/data/${id}`];
  if (process.argv[2] === 'before' && /^[0-9a-f]{40}$/.test(show)) {
    for (const d of dirs) execFileSync('git', ['cat-file', '-e', `${show}:${d}`]);     // stops here if that version doesn't have the place
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
    execFileSync('git', ['checkout', show, '--', ...dirs]); console.log(`${id}: back to ${show.slice(0, 7)}`);
  }
  if (process.argv[2] === 'after' && show === 'hidden' && existsSync(`dist/data/${id}`)) { rmSync(`dist/data/${id}`, { recursive: true }); console.log(`${id}: hidden`); }
}
