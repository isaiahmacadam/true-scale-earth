// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The places on the start page: which ones are offered, and that one still being built never reaches the website.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { cpSync, mkdirSync, mkdtempSync, existsSync, readFileSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { execFileSync } from 'node:child_process';
import { offered, rename } from '../src/city/offered.js';
const read = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')), places = { vancouver: { name: 'Vancouver', show: 'latest' }, town: { name: 'Town', show: 'building' }, gone: { name: 'Gone', show: 'hidden' } };

test('every other place is offered with an address of its own, except a hidden one', () => {
  assert.deepEqual(offered(places, 'vancouver').map((p) => [p.name, p.href]), [['Town', './?city=town']]); assert.deepEqual(offered(places, 'town').map((p) => [p.name, p.href]), [['Vancouver', './']]);
  assert.match(offered(places, 'vancouver')[0].says, /being built/i); assert.deepEqual(offered(undefined, 'vancouver'), []);
});

test('the start page shows the name of the place in the address from the first moment', () => {
  const page = { title: 'True Scale Earth: Vancouver', name: { firstChild: { data: 'Vancouver' } }, line: { textContent: 'Our first city' }, querySelector(q) { return q === '.pick' ? this.name : this.line; } };
  rename('vancouver', page); assert.equal(page.title, 'True Scale Earth: Vancouver'); rename('lake-louise', page); assert.equal(page.title, 'True Scale Earth: Lake Louise'); assert.equal(page.name.firstChild.data, 'Lake Louise');
});

test('publishing takes a place that is being built out of the website and out of its list', () => {
  const at = mkdtempSync(`${tmpdir()}/places-`); for (const d of ['tools', 'public', 'dist/data/town', 'dist/data/vancouver']) mkdirSync(`${at}/${d}`, { recursive: true });
  cpSync(new URL('../tools/apply-places.mjs', import.meta.url), `${at}/tools/apply-places.mjs`); for (const d of ['public', 'dist']) writeFileSync(`${at}/${d}/places.json`, JSON.stringify(places));
  execFileSync(process.execPath, [`${at}/tools/apply-places.mjs`, 'after']); const now = JSON.parse(readFileSync(`${at}/dist/places.json`, 'utf8'));
  assert.ok(!existsSync(`${at}/dist/data/town`) && existsSync(`${at}/dist/data/vancouver`)); assert.deepEqual(offered(now, 'vancouver'), []); assert.equal(now.town.show, 'hidden');
});

test('the list calls every place by the name in its city.json', () => { for (const [id, p] of Object.entries(read('public/places.json'))) assert.equal(p.name, read(`cities/${id}/city.json`).name); });
