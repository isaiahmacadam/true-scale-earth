// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Carries out public/places.json when the game is published.
// usage: node tools/apply-places.mjs before    puts places back to their last checked version, run before the build
//        node tools/apply-places.mjs after     takes hidden places, and those still being built, out of the finished build in dist/
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

process.chdir(new URL('..', import.meta.url).pathname);
const places = JSON.parse(readFileSync('public/places.json', 'utf8')), closed = ['hidden', 'building'];
for (const [id, { show }] of Object.entries(places)) {
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error(`"${id}" is not a place`);
  const dirs = [`cities/${id}`, `public/data/${id}`];
  if (process.argv[2] === 'before' && /^[0-9a-f]{40}$/.test(show)) {
    for (const d of dirs) execFileSync('git', ['cat-file', '-e', `${show}:${d}`]);     // stops here if that version doesn't have the place
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
    execFileSync('git', ['checkout', show, '--', ...dirs]); console.log(`${id}: back to ${show.slice(0, 7)}`);
  }
  if (process.argv[2] === 'after' && closed.includes(show)) { rmSync(`dist/data/${id}`, { recursive: true, force: true }); places[id].show = 'hidden'; console.log(`${id}: hidden`); }
}
// the start page offers what this list has, so on the website a place that is being built is a hidden one
if (process.argv[2] === 'after' && existsSync('dist')) writeFileSync('dist/places.json', JSON.stringify(places, null, 2) + '\n');
