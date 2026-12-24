// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Builds the page for contributors from the real regions, tasks, photo spots and names.
// usage: node tools/contribute-page.mjs dist/contribute/index.html        .github/workflows/publish.yml runs it, the game itself never shows this page
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { CREDIT } from '../src/ui/credit.js';
import { cityMap } from './city-map.mjs';
import { corners as views } from './corners.mjs';
import { forAgents } from './for-agents.mjs';
import { photoSpots } from './photo-spots.mjs';
import { LOVE, listed, models as onList, nextSteps } from './next-steps.mjs';
import { CONFIRMED, FIRST, REPO, confirmed, free, readAll, regions, weight } from './tasks.mjs';

const ORDER = ['lower-mainland', 'vancouver-island', 'seattle'], place = (r) => (ORDER.indexOf(r.id) + 1) || 99;

export function contributePage(root = new URL('..', import.meta.url).pathname.replace(/\/$/, '')) {
  const read = (f) => readFileSync(`${root}/${f}`, 'utf8'), tasks = readAll(root);
  const [text, enrich] = [...read('packs/README.md').matchAll(/```\n(Please[\s\S]+?)```/g)].map((m) => m[1]);          // the texts for agents have one home
  const models = onList(read('APPROVED_MODELS.md'));
  const helpers = Object.values(JSON.parse(read('public/places.json'))).flatMap((p) => p.areas.flatMap((a) => a.by.map(({ who, what }) => ({ who, what }))));
  for (const t of tasks) if (t.state === 'done' && t.by) helpers.push({ who: t.by.replace(/^\[(.+?)\]\(.*\)$/, '$1'), what: t.title });
  const { svg, ...map } = cityMap('vancouver', root), [x0, y0, x1, y1] = map.sheet, inside = ([x, y]) => x > x0 + 60 && x < x1 - 60 && y > y0 + 60 && y < y1 - 60, corners = JSON.parse(read('cities/vancouver/corners.json')), names = [...corners.names, ...corners.water.map((w) => [...w, 'water'])].map(([n, x, y, kind = 'hood']) => [n, x, y, kind]);
  const steps = nextSteps(root), review = read('docs/REVIEWS.md').match(/```\n(Please[\s\S]+?)```/)[1], open = [...tasks.filter((t) => free(t, tasks)), ...steps.asks];
  const asks = open.map((t) => ({ id: t.id, title: t.title, size: t.size, three: t.three, w: +weight(t).toFixed(2), ...(t.auto && { text: t.text }) }));
  const data = { repo: REPO, regions: regions(root).sort((a, b) => place(a) - place(b)), ...map, names, corners: views(steps.levels).map(({ name, place, ask }) => ({ name, place, ask })), spots: photoSpots('vancouver', root).spots.filter((s) => inside(s.at)), first: FIRST, weights: Object.fromEntries(['mistake', 'idea'].map((name) => [name, weight(confirmed([{ number: 1, labels: [{ name }] }])[0])])), text, enrich, review, confirmed: CONFIRMED, asks, models, helpers,
    tasks: tasks.map(({ id, title, state, size, three, after }) => ({ id, title, state, size, three, after })) };
  // the browser runs only this page's own code and talks only to GitHub's public list
  const html = read('site/contribute.html'), own = [...html.matchAll(/<script(?: type="module")?>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`).join(' ');
  const rule = `default-src 'none'; script-src ${own}; style-src 'unsafe-inline'; img-src 'self'; font-src 'self'; connect-src https://api.github.com; base-uri 'none'; form-action 'none'`;
  return { svg, html: html.replace('"RULE"', () => `"${rule}"`).replace('SHEETW', x1 - x0).replace('SHEETH', y1 - y0).replace('CREDIT', CREDIT).replace('REPO"', `${REPO}"`).replace('LOVE', LOVE).replaceAll('MODELS', listed(models)).replace('NEWEST', models.filter((m) => m.endsWith(' or higher')).map((m) => m.split(' ').slice(1, 3).join(' ')).join(', ') + ' or later').replace('>DATA<', () => `>${JSON.stringify(data).replaceAll('<', '\\u003c')}<`) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = process.argv[2]; if (!out) { console.log('Where should the page go? For example: node tools/contribute-page.mjs dist/contribute/index.html'); process.exit(1); }
  const { html, svg } = contributePage(), beside = (f) => join(dirname(out), f); mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, html); writeFileSync(beside('map.svg'), svg);
  for (const w of [500, 600]) copyFileSync(new URL(`../node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-${w}-normal.woff2`, import.meta.url), beside(`barlow-${w}.woff2`));
  const files = forAgents(); for (const f in files) { const to = beside(`../${f}`); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, files[f]); }         // what agents read, from the root of the website
  console.log(`The page for contributors is in ${out}, with ${Object.keys(files).length} pages for agents beside it`);
}
