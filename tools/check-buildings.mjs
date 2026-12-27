// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// node tools/check-buildings.mjs closed [city] [model or tile ...] [--out folder] [--part 1/4] [--resume]
// 'protrusions' and 'shapes' run the other building checks. 'all' runs the three in sequence.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js';
import { landOf } from './rock.mjs';
import { model } from './building-models.mjs';
import { Survey } from './building-rays.mjs';

const json = (file, fallback) => fallback && !existsSync(file) ? fallback : JSON.parse(readFileSync(file));
const save = (file, data) => { const tmp = file + '.' + process.pid; writeFileSync(tmp, JSON.stringify(data) + '\n'); renameSync(tmp, file); };
const root = new URL('../', import.meta.url);

export function cityData(city) {
  const base = new URL('public/data/' + city + '/', root), files = new URL('cities/' + city + '/', root);
  const raw = (file) => { const b = gunzipSync(readFileSync(new URL(file, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
  const man = json(new URL('city.json', base)), terrain = landOf(raw('terrain.bin'), man, base);
  const models = [...new Set([...(man.models || []), ...json(new URL('landmarks.json', files), {})._models?.files || []])];
  const specs = json(new URL('rooms.json', files), {}), openings = json(new URL('open-backs.json', files), {}).openings || {};
  return { base, root: files, raw, man, terrain, specs, openings, models };
}

export async function checkClosed(city = 'vancouver', only = [], { out, part = '1/1', resume, before } = {}) {
  const data = cityData(city), { man, models, terrain } = data, ground = (x, y) => Math.max(0, terrain.ground(x, y));
  const tiles = man.tiles.map(([x, y]) => x + '_' + y), work = [...models, ...tiles];
  const [number, total] = part.split('/').map(Number);
  if (!/^\d+\/\d+$/.test(part) || !(number > 0 && number <= total)) throw Error('Use --part 1/4 for the first of four parts');
  for (const id of only) if (!work.includes(id) && !['models', 'tiles'].includes(id)) throw Error('No such building or tile: ' + id);
  if (out) mkdirSync(out, { recursive: true });
  const findings = [], counts = { models: 0, tiles: 0, buildings: 0, samples: 0, rays: 0, seconds: 0 };
  let worker;
  try {
    for (const [i, name] of work.entries()) {
      const hand = i < models.length, type = hand ? 'models' : 'tiles';
      if (i % total !== number - 1 || only.length && !only.includes(name) && !only.includes(type)) continue;
      const file = out && join(out, city + '-' + name + '.json');
      let result = resume && file && existsSync(file) && json(file);
      if (!result) {
        await before?.(name);
        const survey = new Survey(ground), start = performance.now();
        let buildings = 0;
        if (hand) await model(survey, name, data);
        else {
          worker ||= await (await import('./building-tiles.mjs')).tileWorker(data);
          buildings = await worker.check(survey, name);
        }
        const seconds = (performance.now() - start) / 1000;
        result = { name, counts: { [type]: 1, buildings, samples: survey.samples, rays: survey.rays, seconds }, findings: Array.from(survey.spots.values(), ({ sums, ...spot }) => spot) };
        if (file) save(file, result);
        if (out) console.error(name, seconds.toFixed(2) + 's', result.findings.length, 'spots');
      }
      for (const k in counts) counts[k] += result.counts[k] || 0;
      for (const f of result.findings) findings.push(f);
    }
  } finally { worker?.close(); }
  counts.flagged = new Set(findings.map((s) => s.name)).size;
  findings.sort((a, b) => b.score - a.score || b.area - a.area);
  const report = { counts, findings };
  if (out) {
    const suffix = total === 1 ? '' : '-' + number + '-' + total;
    save(join(out, 'city' + suffix + '.json'), report);
    const names = new Set(), views = [];
    for (const { name, eye, at } of findings) {
      if (names.has(name)) continue; names.add(name);
      const local = ([x, y, z]) => [x, y, z - ground(x, y)];
      views.push({ name: 'opening-' + (views.length + 1) + '-' + name.replace(/[^a-z0-9-]/gi, '-'), at: eye.slice(0, 2), cam: [...local(eye), ...local(at)] });
      if (views.length === 20) break;
    }
    save(join(out, 'views' + suffix + '.json'), { [city]: views });
  }
  return report;
}

async function main([mode = 'closed', city = 'vancouver', ...args]) {
  if (!['closed', 'protrusions', 'shapes', 'all'].includes(mode)) throw Error('Expected closed, protrusions, shapes or all');
  const only = [], options = {};
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--part' || arg === '--out') options[arg.slice(2)] = args[++i];
    else if (arg === '--resume') options.resume = true;
    else only.push(arg);
  }
  for (const step of mode === 'all' ? ['closed', 'protrusions', 'shapes'] : [mode]) {
    if (step === 'closed') {
      const { counts, findings } = await checkClosed(city, only, options);
      console.log(city, counts);
      for (const s of findings.slice(0, +process.env.SHOW || 20)) console.log(s.name, s.level, s.kind, s.area.toFixed(2), 'm² in', s.views, 'views at', s.at.map((v) => v.toFixed(2)).join(', '));
      if (findings.length) process.exitCode = 1;
    } else {
      const shape = step === 'shapes', file = shape ? 'pipeline/check_building_shapes.py' : 'tools/check-poking.mjs';
      const r = spawnSync(shape ? 'python' : process.execPath, [file, ...shape ? [] : [city, ...only]], { cwd: root, env: { ...process.env, CITY: city }, stdio: 'inherit' });
      if (r.error) throw r.error;
      if (r.status !== 0) process.exitCode = 1;
    }
  }
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) await main(process.argv.slice(2));
