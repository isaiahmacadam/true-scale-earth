// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Gets the built website ready for Cloudflare, so that it behaves there as it does on GitHub Pages. The game notices that a new map is online by a file that is missing or newer than
// itself. So a missing file has to be answered with 404 and never with the start page, and every file has to carry the date of its version, which Cloudflare leaves out by itself.
// It is a Worker without a program: files only, for which Cloudflare sets no limit of traffic or visits and sends no bill.
// usage: node tools/cloudflare.mjs <folder of the built website> <settings.json to write> [--test]        used by .github/workflows/publish.yml, and with --test by test-online.yml
// The test website is a Worker of its own (docs/TEST_SITE.md), so nothing that happens there can touch the one that visitors see. No search engine shall list it, whatever its address
import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { HOME } from '../src/settings.js'; import { markOf } from '../src/core/newer.js';

// Kept for ten minutes, as on GitHub. One date for all files, because a version belongs together. Search engines shall list only the real address
export const headers = (now = new Date(), test = false) => `/*\n  Cache-Control: public, max-age=${test ? 0 : 600}\n  Last-Modified: ${now.toUTCString()}\n${test ? '  X-Robots-Tag: noindex\n' : ''}\nhttps://:name.:account.workers.dev/*\n  X-Robots-Tag: noindex\n\n/m/*\n  Access-Control-Allow-Origin: *\n`;
export const settings = (dir, test = false) => ({ name: test ? 'true-scale-earth-test' : 'true-scale-earth', compatibility_date: '2026-12-01', workers_dev: true, preview_urls: false, assets: { directory: resolve(dir), not_found_handling: '404-page' } });
export const MISSING = `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Not found: True Scale Earth</title>
<style>body{margin:0;min-height:100vh;display:grid;place-content:center;padding:24px;font:500 18px/1.5 system-ui,sans-serif;background:#fff;color:#14181b}h1{margin:0 0 8px;font-size:28px}a{color:#d1001c}</style>
<h1>This page isn't here</h1><p>The city is: <a href="${HOME}">truescale.earth</a></p></html>
`;
export function prepare(dir, now, test = false) {
  writeFileSync(join(dir, '_headers'), headers(now, test)); if (!existsSync(join(dir, '404.html'))) writeFileSync(join(dir, '404.html'), MISSING);
  // the files of the city once more, in a folder named after their map: the website may fetch them from here, see `mirror` in src/city/format.js
  const mark = existsSync(join(dir, 'index.html')) && markOf(readFileSync(join(dir, 'index.html'), 'utf8')); if (mark && /^\w+$/.test(mark)) cpSync(join(dir, 'data'), join(dir, 'm', mark), { recursive: true });
  return settings(dir, test);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const test = process.argv.includes('--test'), [dir, to] = process.argv.slice(2).filter((a) => a !== '--test'); if (!to || !existsSync(join(dir, 'index.html'))) { console.error('usage: node tools/cloudflare.mjs <folder of the built website> <settings.json to write> [--test]'); process.exit(1); }
  writeFileSync(to, JSON.stringify(prepare(dir, undefined, test))); console.log(`The ${test ? 'test ' : ''}website is ready for Cloudflare`);
}
