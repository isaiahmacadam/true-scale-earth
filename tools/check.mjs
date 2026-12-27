// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Every automatic check besides the tests and the build, in one go. It needs no internet and changes nothing.
// usage: node tools/check.mjs     exits with an error when something is wrong. Limits are in tools/limits.json.
// --as-on-main   for pull requests: a fault that main has too, and that has not become worse, is only listed (tools/known-faults.json)
// --no-rides     leaves out the long rides through the city, for a quick look while you work. tools/rides.mjs does them alone
// --list-known-faults   limits that are exceeded and faults that the rides through the city find are only listed. The rules still
// stop the run: no pictures, private details or real shop names, a source for everything, complete tasks. It is for the maintainer,
// who may publish a version whose faults are known. Pull requests never use it.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js';
import { ride } from './rides.mjs';
import { checkLandmarks } from './check-landmarks.mjs';
import { builtProgram } from './program-size.mjs';
import { checkTrunks } from './check-trunks.mjs';
import { checkModels, checkRideable, checkSizes, say } from './check-sizes.mjs';
import { checkBuildingContact } from './check-building-contact.mjs';
import { checkFloating, sayFloating } from './check-floating.mjs';
import { checkOpenings, sayOpening } from './check-openings.mjs';
import { commitsOf, misspelt, privateCommits, privateIn, textOf } from './private.mjs';
import { FIRST, built, limitsOf, measured } from './limits.mjs';
import { knownFaults, noWorse } from './known-faults.mjs';
import { crashed } from './on-main.mjs';
import { incomplete, readExceptions } from './exceptions.mjs';
import { readAll, regions, wrongPacks, wrongRegions, wrongTasks } from './tasks.mjs';
import { wrongWanted } from './photo-spots.mjs';
import { problems } from '../src/city/places.js';

const root = new URL('..', import.meta.url).pathname; process.chdir(root);
const LIMIT = limitsOf(FIRST), MB = 1e6, wrong = [];
const json = (f) => JSON.parse(readFileSync(f, 'utf8'));
const SITES = Object.keys(json('tools/photo-sites.json')).filter((s) => s[0] !== '_');
const lenient = process.argv.includes('--list-known-faults'), known = process.argv.includes('--as-on-main') ? knownFaults() : {}; let listed = 0;
const report = (ok, text, isLimit = false) => { console.log(`${ok ? 'ok   ' : 'WRONG'} ${text}`); if (!ok) { if (isLimit && (lenient || noWorse(text, known))) listed++; else wrong.push(text); } };
const atMost = (what, value, limit, unit = '') => report(value <= limit, `${what}: ${+value.toFixed(value > limit ? 2 : 1)}${unit}, limit ${limit}${unit}${measured(limit, value)}`, true);
const size = (f) => statSync(f).isDirectory() ? readdirSync(f).reduce((n, g) => n + size(`${f}/${g}`), 0) : statSync(f).size;
const texts = (v) => typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(texts) : [];
const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { encoding: 'utf8' }).split('\n').filter((f) => f && existsSync(f));

// 1. no pictures or videos, and only small recordings that everybody may use
// a check of its own that broke off says so by name: that is never excused, or one broken check could hide behind another
const part = (f, short = (t) => t) => { const r = spawnSync(process.execPath, [f], { encoding: 'utf8' }), fine = r.status === 0, said = r.stdout.trim(); if (crashed(r.status, r.stderr) || !said) { console.error(r.stderr); report(false, `${f} stopped with an error`); } else report(fine, (fine ? short(said) : said).split('\n').join('; ')); };
part('tools/check-images.mjs');

part('tools/check-sounds.mjs');

// 2. no keys, private details or notes about how the project is run
const SKIP = /^(package-lock\.json|LICENSE.*|public\/licences\.txt|tools\/private\.mjs|tests\/private\.test\.js)$/;
const found = files.filter((f) => /(^|\/)\.env/.test(f)).map((f) => `settings file ${f}`);
for (const f of files) {
  if (SKIP.test(f)) continue; const t = textOf(readFileSync(f)); if (t) for (const { what, line } of privateIn(t)) found.push(`${what} in ${f}:${line}`);
}
if (process.argv.includes('--as-on-main')) found.push(...privateCommits(commitsOf('HEAD')));
report(!found.length, found.length ? `private: ${found.join('; ')}` : 'no keys or private details');

const names = files.flatMap((f) => { const t = textOf(readFileSync(f)); return t ? misspelt(t).map(({ line }) => `${f}:${line}`) : []; });
report(!names.length, names.length ? `the creator is called Isaiah Macadam, spelled wrong in ${names.join(', ')}` : 'the name of the creator is spelled right everywhere');

const pack = json('package.json'), extra = Object.keys({ ...pack.dependencies, ...pack.devDependencies, ...pack.optionalDependencies }).filter((d) => !LIMIT.libraries.includes(d));
report(!extra.length, extra.length ? `new libraries need the maintainer's yes: ${extra.join(', ')}` : `only the ${LIMIT.libraries.length} agreed libraries`);

// 3. every kind of object is about as big as the real thing
const models = [...checkModels(), ...await checkRideable()];
report(!models.length, models.length ? `sizes: ${models.map(say).join('; ')}` : 'vehicles and street furniture have normal sizes, and only the listed vehicles can be ridden');

// a boat to take at every dock that people can walk onto
part('tools/find-berths.mjs', (t) => t.split('\n').at(-1));

// 4. every city: who made it and how sure we are, sources, size and roads
const cities = readdirSync('cities').filter((c) => !c.startsWith('area-') && existsSync(`cities/${c}/city.json`)), places = json('public/places.json');
for (const city of cities) {
  const dir = `cities/${city}`, data = `public/data/${city}`, conf = json(`${dir}/city.json`), missing = [];
  const sources = existsSync(`${dir}/sources.json`) ? json(`${dir}/sources.json`) : [];
  if (!sources.length) missing.push('sources.json is missing or empty');
  sources.forEach((s, i) => {
    for (const k of ['what', 'name', 'by', 'surveyed', 'licence', 'url']) if (!s[k]) missing.push(`source ${i + 1} has no "${k}"`);
    if (s.url && !/^https:\/\//.test(s.url)) missing.push(`source ${i + 1} needs an https link`);
  });
  if (conf.open_data && !sources.some((s) => s.url?.startsWith(conf.open_data.portal))) missing.push(`${conf.open_data.portal} is used but not listed`);
  const own = existsSync(`${dir}/models`) ? readdirSync(`${dir}/models`, { recursive: true }).filter((m) => /\.(js|json)$/.test(m)) : [];
  for (const m of own) if (!/\b(source|scan|lidar|openstreetmap|own design)\b/i.test(readFileSync(`${dir}/models/${m}`, 'utf8').slice(0, 900))) missing.push(`models/${m} doesn't say where its facts come from`);
  report(!missing.length, missing.length ? `${city} sources: ${missing.join('; ')}` : `${city}: ${sources.length} sources and ${own.length} models say where they come from`);

  if (!built(city)) { console.log(`      ${city}: only its data is checked so far, so there is no map to look at. Its position and sources: python pipeline/check_place.py ${city}`); continue; }
  const LIMIT = limitsOf(city);
  const unsure = places[city] ? problems(city, places[city], { scan: !!conf.lidar_base, sources: sources.map((s) => s.name) }) : [`${city} is not in public/places.json`];
  report(!unsure.length, unsure.length ? `certainty: ${unsure.join('; ')}` : `${city}: ${places[city].areas.length} area(s) say how sure we are and who made them`);
  // colours and styles that a person set need photo links from at least two photographers
  const looks = Object.entries(existsSync(`${dir}/landmarks.json`) ? json(`${dir}/landmarks.json`) : {}).filter(([k, v]) => !k.startsWith('_') && (v.color || v.roof || v.style)), photos = looks.flatMap(([, v]) => v.photos || []);
  const badLinks = photos.filter((p) => !/^https:\/\//.test(p.link) || !p.by || !p.date || !p.seen || !p.learned || !SITES.some((s) => URL.parse(p.link)?.hostname === s)).length;
  report(!badLinks, badLinks ? `${city} landmarks.json: ${badLinks} photo links lack a photographer, a date, when it was seen or what was learned, or come from a site that is not in tools/photo-sites.json` : `${city}: ${photos.length} photo links say who took them, when, and what we learned`);
  atMost(`${city} buildings with a chosen look but without photos from two people`, looks.filter(([, v]) => new Set((v.photos || []).map((p) => p.by)).size < 2).length, LIMIT.looksWithoutPhotos);
  const trunks = await checkTrunks(city);
  report(!trunks.errors.length, trunks.errors.length ? trunks.errors.map((k) => `${city} ${k}: ${trunks.counts[k]} near ${trunks.faults[k][0]}`).join(', ') : `${city}: ${(trunks.counts.other || 0) + (trunks.counts.listed || 0) + (trunks.counts.optional || 0)} trunks and ${trunks.counts.sampled || 0} inland waters, on wheels and on foot`);
  const exceptions = readExceptions(city), half = incomplete(exceptions), sizes = checkSizes(city);
  report(!half.length, half.length ? `${city} exceptions.json: ${half.length} entries lack a rule, place, value, reason, source or date` : `${city}: ${exceptions.length} exceptions have a reason and a source`);
  atMost(`${city} exceptions that nobody has explained yet`, exceptions.filter((e) => e.why === 'unexplained').length, LIMIT.unexplained);
  atMost(`${city} objects outside their normal size, of ${sizes.count.buildings + sizes.count.trees + sizes.count.boats}`, sizes.bad.length, LIMIT.oddSizes);
  if (sizes.bad.length > LIMIT.oddSizes) for (const o of sizes.bad.slice(0, 40)) console.log(`      ${say(o)}`);

  // a city with its own list of street lamps shows those (kind 8) and no made-up ones (kind 11, one every 34 m)
  if (json(`${dir}/city.json`).open_data?.sets?.lamps) {
    const made = json(`${data}/city.json`).tiles.reduce((n, [i, j]) => { const b = gunzipSync(readFileSync(`${data}/tiles/${i}_${j}.bin`)); return n + parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)).ok.reduce((m, k) => m + ((k & 63) === 11), 0); }, 0);
    report(!made, made ? `${city}: ${made} made-up street lamps, although city.json names a list of the real ones. Run pipeline/open_data.py, then steps 06 to 09` : `${city}: every street lamp comes from the city's own list or was placed by hand`);
  }

  const gaps = await checkOpenings(city); for (const [kind, what] of [['glass', 'looks through glass that end on water or nothing'], ['air', 'looks down through glass from the air that end on water below the roof'], ['side', 'places where the mapped ground ends beside a model with an open side'], ['post', 'posts that stand in a table, a bench or a sunshade']]) { const l = gaps.filter((o) => o.kind === kind); atMost(`${city} ${what}`, l.length, (LIMIT.openings[kind] ?? 0)); if (l.length > (LIMIT.openings[kind] ?? 0)) for (const o of l) console.log(`       ${sayOpening(o)}`); }
  const contact = await checkBuildingContact(city);
  report(!contact.untested.length, `${city}: approached ${contact.tried} of ${contact.buildings} buildings, checked ${contact.panels} standing panels`);
  if (contact.untested.length) console.log('No approach found for', contact.untested);
  for (const [mode, [tried, missed]] of Object.entries(contact.rows)) {
    report(!missed, `${city}: ${mode} missed ${missed} of ${tried} buildings`);
    for (const q of contact.examples[mode] || []) console.log(`      ${q.of} part ${q.p} from ${q.at.join(', ')} towards ${q.to.join(', ')}`);
  }
  const hang = checkFloating(city); atMost(`${city} building parts that hang in the air, of ${hang.parts}`, hang.places.length, LIMIT.floating); for (const o of hang.places.slice(0, 20)) console.log(`      ${sayFloating(o)}`);

  report(JSON.stringify(json(`${data}/city.json`).sources) === JSON.stringify(sources), `${city}: the game shows the credits from sources.json (if not, run pipeline/09_pack.py)`);
  // shops carry invented names only: every text in a tile or in its file of shops must be listed in shops.json as {"name": ..., "kind": ..., "source": ..., "date": ...}
  const shops = existsSync(`${dir}/shops.json`) ? json(`${dir}/shops.json`) : [], invented = new Set(['', ...shops.flatMap((s) => [s.name, s.line, ...(s.at || []).map((p) => p[4])])]);
  const meta = (f) => { const b = gunzipSync(readFileSync(f)); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)).meta; }, fronts = `${data}/shops`;
  const names = new Set([...readdirSync(`${data}/tiles`).flatMap((f) => texts(meta(`${data}/tiles/${f}`))), ...(existsSync(fronts) ? readdirSync(fronts).flatMap((f) => meta(`${fronts}/${f}`).names) : [])]);
  const kinds = new Map(), mixed = shops.filter((s) => kinds.has(s.name) ? kinds.get(s.name) !== s.kind : !kinds.set(s.name, s.kind)).map((s) => s.name);   // one name, one chain
  report(!mixed.length, mixed.length ? `${city}: the same invented name is used for different kinds of shop: ${mixed.join(', ')}` : `${city}: each invented shop name stands for one kind of shop`);
  const unknown = [...names].filter((n) => !invented.has(n)).length, bare = shops.filter((s) => !s.name || !s.kind || !s.source || !s.date).length;
  report(!unknown && !bare, `${city}: ${names.size} shop names in the tiles, ${unknown} of them not listed as invented, ${bare} entries in shops.json incomplete`);

  const tiles = readdirSync(`${data}/tiles`).map((f) => size(`${data}/tiles/${f}`)).sort((a, b) => b - a), pairs = readdirSync(`${data}/tiles`).map((f) => size(`${data}/tiles/${f}`) + (existsSync(`${data}/shops/${f}`) ? size(`${data}/shops/${f}`) : 0)).sort((a, b) => b - a);
  atMost(`${city} total size`, size(data) / MB, LIMIT.cityMB, ' MB');
  atMost(`${city} largest tile`, tiles[0] / 1e3, LIMIT.tileKB, ' KB');
  // a tile comes with its shops. The nine heaviest pairs count, everything but the tiles further away, and what main.js asks for only after the landmarks have loaded or once the ride has begun
  atMost(`${city} download before you can ride, at most`, (size(data) - ['sky.bin', 'network.bin', 'gardens.bin', 'beaches.bin', 'porches.bin', 'across.bin', 'seawall.bin', 'mountains.bin', 'races.json', 'wires.json', 'parks.json', 'yards.bin'].reduce((n, f) => n + (existsSync(`${data}/${f}`) ? size(`${data}/${f}`) : 0), 0) - pairs.reduce((a, b) => a + b, 0) + pairs.slice(0, 9).reduce((a, b) => a + b, 0)) / MB, LIMIT.startMB, ' MB');

  // every landmark: how heavy it is
  const heavy = await checkLandmarks(city), over = heavy.filter((l) => ['triangles', 'calls', 'KB', 'colours'].some((k) => l[k] > LIMIT.landmark[k])), most = (k) => Math.max(...heavy.map((l) => l[k]));
  report(!over.length, over.length ? `${city} landmarks that are too heavy: ${over.map((l) => `${l.name} (${l.triangles} triangles, ${l.calls} draw calls, ${l.KB.toFixed(1)} KB, ${l.colours} colours)`).join('; ')}` : `${city}: ${heavy.length} landmarks, the heaviest with ${most('triangles')} triangles, ${most('calls')} draw calls and ${most('KB').toFixed(1)} KB`);
  const unmade = heavy.filter((l) => l.bare); report(!unmade.length, unmade.length ? `${city} landmarks with a surface that has no material, so it is not drawn: ${unmade.map((l) => `${l.name} (${l.bare} triangles)`).join('; ')}` : `${city}: every surface of the landmarks says what it is made of`);
}

// 5. the open work: complete tasks, and no two people on the same file
const tasks = readAll(), badTasks = [...wrongTasks(tasks), ...wrongRegions(regions()), ...wrongPacks(regions()), ...wrongWanted()];
report(!badTasks.length, badTasks.length ? `open work: ${badTasks.join('; ')}` : `${tasks.length} tasks for contributors are complete and don't overlap`);

// 6. size of the program itself, when it has been built
if (existsSync('dist/assets')) { const { start, parts } = builtProgram(); atMost('program that everybody waits for at the start, compressed', start, LIMIT.startKB, ' KB'); if (parts.length) atMost(`largest part of the program that loads later (${parts[0][0]}), compressed`, parts[0][1], LIMIT.partKB, ' KB'); }
else console.log('note  run "npm run build" first to check the size of the program too');

// 7. rides, walks and flights through every finished city
if (process.argv.includes('--no-rides')) console.log('note  the rides through the city were left out');
else await ride((ok, line) => { if (!ok) { if ((lenient && !line.endsWith('stopped with an error')) || noWorse(line, known)) listed++; else wrong.push(line.slice(6)); } });
if (listed) console.log(`note  ${listed} known faults are listed above and don't stop this run`);

console.log(wrong.length ? `\n${wrong.length} to fix. CONTRIBUTING.md explains each rule.` : '\nAll checks passed.'); process.exitCode = wrong.length ? 1 : 0;
