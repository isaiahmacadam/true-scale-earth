// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { resolve } from 'node:path'; import { corners, SHOWN } from '../tools/corners.mjs'; import { nextSteps } from '../tools/next-steps.mjs'; import { contributePage } from '../tools/contribute-page.mjs';
const { html: page, svg } = contributePage(), data = JSON.parse(page.match(/<script id="data" type="application\/json">(.*?)<\/script>/s)[1]);

test('the page for contributors carries the real tasks, spots, models and names', () => {
  assert.ok(data.tasks.length > 5 && data.spots.length > 5 && data.regions.length > 1 && data.helpers.length); assert.equal(data.regions[0].id, 'lower-mainland');
  assert.ok(data.models.every((m) => /\d/.test(m))); assert.match(data.text, /^Task: .+$/m); assert.match(data.enrich, /<number of the issue>/);
});
test('it begins with how to contribute and the game at its best, then what we would love most, and allows itself nothing but its own code and the public list on GitHub', () => {
  assert.match(page, /<h1[^>]*>How to contribute<\/h1>/); assert.ok(page.indexOf('<h1') < page.indexOf('../preview.jpg') && page.indexOf('../preview.jpg') < page.indexOf("What we'd love most is real details: ") && page.indexOf("What we'd love most is real details: ") < page.indexOf('Do you know this corner?'));
  const ways = [...page.matchAll(/<li><a href="#(\w+)">/g)].map((m) => m[1]); assert.deepEqual(ways, ['detail', 'photo', 'ai', 'code']); for (const w of ways) assert.match(page, new RegExp(`class="view[^"]*" id="${w}" hidden`)); assert.doesNotMatch(page.replace(/<script id="data".*?<\/script>/s, ''), /guess(ed)? /i); assert.ok(data.weights.mistake > data.weights.idea);
  const rule = page.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1], own = [...page.matchAll(/<script(?: type="module")?>([\s\S]*?)<\/script>/g)]; assert.equal(own.length, 2); for (const [, code] of own) assert.ok(rule.includes(`'sha256-${createHash('sha256').update(code).digest('base64')}'`)); assert.match(rule, /default-src 'none'/); assert.match(rule, /connect-src https:\/\/api\.github\.com;/);
});
test('it is light for everybody at first, and every colour of words can be read in light and in dark', () => {
  assert.match(page, /name="theme-color" content="#ffffff"/); assert.doesNotMatch(page, /prefers-color-scheme/);
  const colours = (block) => Object.fromEntries([...block.matchAll(/--(\w+): (#\w{6});/g)].map((m) => [m[1], m[2]])), light = colours(page.match(/:root \{([^}]*)\}/)[1]), dark = { ...light, ...colours(page.match(/\[data-theme='dark'\] \{([^}]*)\}/)[1]) };
  const bright = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0), contrast = (a, b) => { const [x, y] = [bright(a), bright(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const c of [light, dark]) { assert.ok(contrast(c.ink, c.paper) > 7); assert.ok(contrast(c.soft, c.paper) > 4.5); assert.ok(contrast(c.on, c.red) > 4.5); }
});
test('each corner has a place, one question and a view, and the map shows every building with what we know of it', () => {
  const file = JSON.parse(readFileSync('cities/vancouver/corners.json', 'utf8')); assert.ok(data.corners.length > 3); assert.equal(new Set(data.corners.map((c) => c.name)).size, data.corners.length);
  for (const c of file.vancouver) { assert.match(c.name, /^[a-z0-9-]+$/); assert.ok(c.place && c.at.length === 2 && c.cam.length === 6, c.name); assert.match(c.ask, /^[^?]{10,70}\?$/, c.name); }
  const [x0, y0, x1, y1] = data.sheet; for (const [x, y] of [...data.names.map(([, x, y]) => [x, y]), ...data.spots.map((s) => s.at)]) assert.ok(x > x0 && x < x1 && y > y0 && y < y1);
  assert.ok(data.guessed > data.sure && data.sure > 100); assert.match(svg, /^<svg [^>]*viewBox/); assert.doesNotMatch(svg, /NaN|undefined/); assert.ok(svg.length < 900000, 'the map is too heavy');
});
test('a question about a corner is gone once it is answered, and the next one from the data takes its place', () => {
  const dir = mkdtempSync(`${tmpdir()}/corners-`); for (const d of ['cities', 'packs', 'public', 'node_modules', 'APPROVED_MODELS.md', 'src']) symlinkSync(resolve(d), `${dir}/${d}`); rmSync(`${dir}/packs`); cpSync('packs', `${dir}/packs`, { recursive: true });
  const names = () => corners(nextSteps(dir).levels).map((c) => c.name), was = names(), all = nextSteps(dir); assert.equal(was.length, SHOWN); assert.deepEqual(data.corners.map((c) => c.name), was); for (const n of was) assert.ok(all.asks.some((a) => a.id === `vancouver/corner/${n}` && a.size === 'tiny'));
  mkdirSync(`${dir}/packs/vancouver/answers`, { recursive: true }); writeFileSync(`${dir}/packs/vancouver/answers/corner-${was[0]}.json`, JSON.stringify({ ask: `vancouver/corner/${was[0]}`, found: true, answer: 'x', by: 'x' }));
  const now = names(); rmSync(dir, { recursive: true }); assert.ok(!now.includes(was[0])); assert.equal(now.length, SHOWN); assert.deepEqual(now.slice(0, -1), was.slice(1));
});
test('it offers asks of every size, each with all that is needed', () => {
  for (const size of ['tiny', 'small', 'medium']) assert.ok(data.asks.some((a) => a.size === size), size); assert.ok(data.asks.every((a) => a.title && a.w > 0 && (a.size !== 'tiny' || a.text.length > 150))); assert.match(data.review, /<number>/);
});
test('the page has no examples or drafts left in it, and only links to pages that we mean', () => {
  assert.doesNotMatch(page.replace(/<script id="data".*?<\/script>/s, ''), /example|draft|lorem/i);
  for (const a of data.asks) for (const [link] of (a.text || '').matchAll(/https?:\S+/g)) assert.match(link, /^https:/);                   // an ask may quote the source of a guess, as plain text
  for (const [, host] of page.replace(/"asks":\[.*?\](?=,"models")/s, '').matchAll(/https?:\/\/([\w.-]+)/g)) assert.ok(['truescale.earth', 'github.com', 'x.com', 'www.instagram.com', 'api.github.com', 'www.openstreetmap.org', 'www.w3.org'].includes(host), host);
});
