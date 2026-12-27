// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// node tools/check-buildings.mjs closed [city] [model or tile ...] [--out folder] [--part 1/4] [--resume]
// --changed <base> selects edited tiles and the owners of changed models, rooms and plans.
// --shapes <file> joins other evidence by building ID. No measurement can excuse a visible opening.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js';
import { landOf } from './rock.mjs';
import { model } from './building-models.mjs';
import { Neighbours } from './building-neighbours.mjs';
import { Survey } from './building-rays.mjs';
import { affected, changes, stamp } from './building-inputs.mjs';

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

export async function checkClosed(city = 'vancouver', only = [], { out, part = '1/1', resume, before, changed, shapes } = {}) {
  const data = cityData(city), { man, models, terrain } = data, ground = (x, y) => Math.max(0, terrain.ground(x, y));
  const tiles = man.tiles.map(([x, y]) => x + '_' + y), work = [...models, ...tiles];
  const [number, total] = part.split('/').map(Number);
  if (!/^\d+\/\d+$/.test(part) || !(number > 0 && number <= total)) throw Error('Use --part 1/4 for the first of four parts');
  for (const id of only) if (!work.includes(id) && !['models', 'tiles'].includes(id)) throw Error('No such building or tile: ' + id);
  if (out) mkdirSync(out, { recursive: true });
  const nearby = new Neighbours(data), findings = [], counts = { models: 0, tiles: 0, buildings: 0, samples: 0, rays: 0, seconds: 0 };
  const targets = changed && affected(city, data, changes(changed)), key = out && stamp(city);
  const extra = shapes && json(shapes);
  if (extra && (extra.version !== 1 || extra.city !== city || !Array.isArray(extra.findings))) throw Error('Expected version 1 shapes for ' + city);
  let worker;
  try {
    for (const [i, name] of work.entries()) {
      const hand = i < models.length, type = hand ? 'models' : 'tiles';
      if (i % total !== number - 1 || targets && !targets.has(name) || only.length && !only.includes(name) && !only.includes(type)) continue;
      const file = out && join(out, city + '-' + name + '.json'), input = out && key(name, hand);
      let result = resume && file && existsSync(file) && json(file);
      if (!result || result.input !== input) {
        await before?.(name);
        const survey = new Survey(ground, nearby), start = performance.now();
        let buildings = 0;
        if (hand) await model(survey, name, data);
        else {
          worker ||= await (await import('./building-tiles.mjs')).tileWorker(data);
          buildings = await worker.check(survey, name);
        }
        const seconds = (performance.now() - start) / 1000;
        result = { name, input, counts: { [type]: 1, buildings, samples: survey.samples, rays: survey.rays, seconds }, findings: Array.from(survey.spots.values(), ({ sums, ...spot }) => spot) };
        if (file) save(file, result);
        if (out) console.error(name, seconds.toFixed(2) + 's', result.findings.length, 'spots');
      }
      for (const k in counts) counts[k] += result.counts[k] || 0;
      for (const f of result.findings) {
        const blocker = nearby.blocker(f.name, f.at, f.eye);
        findings.push(blocker ? { ...f, blocker } : f);
      }
    }
  } finally { worker?.close(); }
  counts.flagged = new Set(findings.map((s) => s.name)).size;
  counts.clear = new Set(findings.filter((s) => !s.blocker && s.kind !== 'inverted roof').map((s) => s.name)).size;
  findings.sort((a, b) => !!a.blocker - !!b.blocker || b.score - a.score || b.area - a.area);
  const report = { city, part, counts, findings };
  if (extra) {
    const names = new Set(findings.map((s) => s.name));
    report.shapes = { ...extra, findings: extra.findings.filter((s) => names.has(s.name)) };
  }
  if (out) {
    const suffix = total === 1 ? '' : '-' + number + '-' + total;
    save(join(out, 'city' + suffix + '.json'), report);
    const names = new Set(), views = [];
    for (const { name, eye, at, level } of findings) {
      if (names.has(name)) continue; names.add(name);
      const range = Math.hypot(...eye.map((n, i) => n - at[i])), fov = Math.min(62, 2 * Math.atan(14 / range) * 180 / Math.PI);
      const room = data.specs.buildings?.find((b) => (b.model || b.file) === name) || data.specs.rooms?.find((b) => b.file === name);
      const stand = !room ? eye.slice(0, 2) : level.endsWith('/inside') ? room.at : [room.at[0] + (room.r || 0) + 150, room.at[1]];
      views.push({ name: 'opening-' + (views.length + 1) + '-' + name.replace(/[^a-z0-9-]/gi, '-'), at: stand, flat: true, fov, cam: [...eye, ...at] });
      if (views.length === 20) break;
    }
    save(join(out, 'views' + suffix + '.json'), { [city]: views });
  }
  return report;
}

async function main([mode = 'closed', city = 'vancouver', ...args]) {
  if (!['closed', 'protrusions', 'all'].includes(mode)) throw Error('Expected closed, protrusions or all');
  const only = [], options = {};
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (['--part', '--out', '--changed', '--shapes'].includes(arg)) {
      if (!args[i + 1] || args[i + 1].startsWith('--')) throw Error('Missing value for ' + arg);
      options[arg.slice(2)] = args[++i];
    }
    else if (arg === '--resume') options.resume = true;
    else only.push(arg);
  }
  if (options.resume && !options.out) throw Error('--resume needs --out');
  for (const step of mode === 'all' ? ['closed', 'protrusions'] : [mode]) {
    if (step === 'closed') {
      const { counts, findings } = await checkClosed(city, only, options);
      console.log(city, counts);
      for (const s of findings.slice(0, +process.env.SHOW || 20)) console.log(s.name, s.level, s.kind, s.area.toFixed(2), 'm² in', s.views, 'views at', s.at.map((v) => v.toFixed(2)).join(', '));
      if (findings.length) process.exitCode = 1;
    } else {
      const file = 'tools/check-poking.mjs';
      if (!existsSync(new URL(file, root))) throw Error('This checkout lacks ' + file);
      const r = spawnSync(process.execPath, [file, city, ...only], { cwd: root, stdio: 'inherit' });
      if (r.error) throw r.error;
      if (r.status !== 0) process.exitCode = 1;
    }
  }
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) await main(process.argv.slice(2));
