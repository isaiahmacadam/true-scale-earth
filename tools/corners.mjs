// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The corners that the Contribute page shows, as views for tools/views.mjs. The questions come from tools/next-steps.mjs, so nobody has to keep a list.
// usage: node tools/corners.mjs <file.json> [city]        then: VIEWS=<file.json> node tools/views.mjs <folder>        .github/workflows/publish.yml does both
import { writeFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url'; import { nextSteps } from './next-steps.mjs';

export const SHOWN = 8;                             // each picture takes about half a minute on GitHub's computers
export const corners = (levels, city = 'vancouver') => levels.find((l) => l.id === city).corners.slice(0, SHOWN);

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) { const [out, city = 'vancouver'] = process.argv.slice(2), list = corners(nextSteps().levels, city); writeFileSync(out, JSON.stringify({ [city]: list })); console.log(`${list.length} corners in ${out}`); }
