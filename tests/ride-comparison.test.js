// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Use the real dispatcher and comparison, but only tiny offline rides.
function town(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'ride-comparison-')), env = { ...process.env, GIT_ALLOW_PROTOCOL: 'none' };
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const key of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_COMMON_DIR']) delete env[key];
  for (const dir of ['tools', 'src', 'cities/test', 'public/data/test']) mkdirSync(join(cwd, dir), { recursive: true });
  for (const f of ['rides.mjs', 'on-main.mjs', 'known-faults.mjs', 'limits.mjs']) copyFileSync(new URL('../tools/' + f, import.meta.url), join(cwd, 'tools', f));
  const put = (file, value) => { mkdirSync(join(cwd, file, '..'), { recursive: true }); writeFileSync(join(cwd, file), value); };
  for (const f of ['tools/known-faults.json', 'tools/limits.json', 'cities/test/city.json', 'public/data/test/city.json']) put(f, '{}');
  const git = (...args) => execFileSync('git', args, { cwd, env, encoding: 'utf8' }).trim();
  const save = () => {
    git('init', '-q'); git('add', '.'); git('-c', 'user.name=Test', '-c', 'user.email=test', '-c', 'commit.gpgSign=false', 'commit', '-qm', 'Old town');
    env.AGAINST = git('rev-parse', 'HEAD');
    copyFileSync(new URL('../tools/rides.mjs', import.meta.url), join(cwd, 'tools/rides.mjs'));
  };
  const compare = (part) => spawnSync(process.execPath, ['tools/on-main.mjs', '--online', process.execPath, 'tools/rides.mjs', '--part', part], { cwd, env, encoding: 'utf8', timeout: 15000 });
  return { put, save, compare };
}

test('after a new export and a new ride, the retry measures each ride by name', (t) => {
  const { put, save, compare } = town(t);
  const jobs = (fresh) => `import { count${fresh ? ', extra' : ''} } from '../src/game.mjs';
    export const JOBS = { a: 1, ${fresh ? 'added: extra,' : ''} b: count, c: 3 };
    if (process.argv[1].endsWith('world-checks.mjs')) {
      const job = process.argv[2]; console.log((JOBS[job] ? 'WRONG ' : 'ok    ') + job + ' stops: ' + JOBS[job] + ', limit 0');
    }`;
  put('tools/world-checks.mjs', jobs(false)); put('src/game.mjs', 'export const count = 4;'); save();
  put('tools/world-checks.mjs', jobs(true)); put('src/game.mjs', 'export const count = 4, extra = 7;');
  const same = compare('1/2');     // a and b today, a and c before
  assert.equal(same.status, 0, same.stdout + same.stderr);
  assert.equal(same.stdout.match(/WRONG b stops: 4/g)?.length, 2); assert.doesNotMatch(same.stdout, /WRONG c stops/);
  const added = compare('2/2');    // added and c
  assert.equal(added.status, 1, added.stdout + added.stderr);
  assert.match(added.stdout, /1 of them come from this change:\nWRONG added stops: 7/);
  assert.match(added.stdout, /publish the export first.*ride/i);
  assert.match(added.stdout.trim().split('\n').at(-1), /no previous ride.*added test.*WRONG added stops: 7/i);
  assert.equal(added.stdout.match(/WRONG c stops: 3/g)?.length, 2);
  const onlyNew = compare('2/4');
  assert.equal(onlyNew.status, 1, onlyNew.stdout + onlyNew.stderr);
  assert.match(onlyNew.stdout.trim().split('\n').at(-1), /no previous ride.*added test.*WRONG added stops: 7/i);
  put('src/game.mjs', 'export const count = 5, extra = 7;');
  const worse = compare('1/2'); assert.equal(worse.status, 1); assert.match(worse.stdout, /come from this change:\nWRONG b stops: 5/);
  const mixed = compare('1/1');
  assert.equal(mixed.status, 1); assert.match(mixed.stdout, /2 of them come from this change:\nWRONG added stops: 7, limit 0\nWRONG b stops: 5/);
  assert.match(mixed.stdout.trim().split('\n').at(-1), /no previous ride.*added test.*WRONG added stops: 7/i);
  put('src/game.mjs', 'export const count = 4, extra = 0;');
  const clean = compare('2/2');
  assert.equal(clean.status, 0, clean.stdout + clean.stderr);
  assert.match(clean.stdout, /No previous ride for added test.*No faults/);
  assert.equal(compare('2/4').status, 0);
});

test('an absent ride cannot excuse a broken rule or a fault from another ride with the same text', (t) => {
  const { put, save, compare } = town(t);
  put('tools/rides.mjs', "throw new Error('this old dispatcher only knows part numbers');");
  put('src/game.mjs', 'export const count = 4;');
  put('tools/world-checks.mjs', `export const JOBS = { kept: 1 };
    if (process.argv[1].endsWith('world-checks.mjs')) console.log('WRONG stops: 4, limit 0');`);
  save();
  put('src/game.mjs', 'export const extra = 5;');
  put('tools/world-checks.mjs', `import { extra } from '../src/game.mjs';
    export const JOBS = { added: 1, kept: 1, rule: 1 };
    if (process.argv[1].endsWith('world-checks.mjs')) console.log(process.argv[2] === 'rule' ? 'WRONG new libraries' : 'WRONG stops: ' + extra + ', limit 0');`);
  const result = compare('1/1');
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /3 of them come from this change:\nWRONG stops: 5, limit 0\nWRONG stops: 5, limit 0\nWRONG new libraries/);
  assert.match(result.stdout, /No previous ride for added test/);
  assert.match(result.stdout, /No previous ride for rule test/);
});

for (const [change, before, after] of [
  ['renamed', { road: 4 }, { street: 35 }],
  ['misspelt', { road: 4 }, { raod: 35 }],
  ['split', { road: 4 }, { east: 17, west: 18 }],
  ['partly moved', { road: 4 }, { road: 2, west: 33 }],
  ['partly moved with identical reports', { road: 4 }, { road: 4, west: 4 }],
  ['absent from an empty list', {}, { road: 35 }],
]) test('a worse game stops when a ride is ' + change, (t) => {
  const { put, save, compare } = town(t);
  const rides = (jobs, fresh) => `${fresh ? "import { extra } from '../src/game.mjs';" : ''}
    export const JOBS = ${JSON.stringify(jobs)};
    if (process.argv[1].endsWith('world-checks.mjs')) console.log('WRONG stops: ' + JOBS[process.argv[2]] + ', limit 0');`;
  put('src/game.mjs', 'export const count = 4;'); put('tools/world-checks.mjs', rides(before, false)); save();
  put('src/game.mjs', 'export const extra = 1;'); put('tools/world-checks.mjs', rides(after, true));
  const result = compare('1/1');
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /come from this change:\nWRONG stops:/);
  assert.match(result.stdout, /No previous ride/);
});

test('a new city earlier in the list cannot shift the first comparison', (t) => {
  const { put, save, compare } = town(t);
  put('tools/world-checks.mjs', `export const JOBS = { road: 1 };
    if (process.argv[1].endsWith('world-checks.mjs')) console.log(process.argv[3] === 'test' ? 'WRONG test stops: 4, limit 0' : 'ok    clear');`);
  save(); put('cities/first/city.json', '{}'); put('public/data/first/city.json', '{}');
  for (const part of ['2/2', '1/1']) {
    const result = compare(part);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.equal(result.stdout.match(/WRONG test stops: 4/g)?.length, 2);
    assert.doesNotMatch(result.stdout, /Retrying/);
  }
});

test('a city with its first built map passes only if its own rides are clean', (t) => {
  const { put, save, compare } = town(t);
  put('cities/first/city.json', '{}');
  put('tools/world-checks.mjs', `import { readFileSync } from 'node:fs';
    export const JOBS = { road: 1 };
    if (process.argv[1].endsWith('world-checks.mjs')) {
      const city = process.argv[3], stops = JSON.parse(readFileSync('public/data/' + city + '/city.json')).stops ?? 4;
      console.log(stops ? 'WRONG ' + city + ' stops: ' + stops + ', limit 0' : 'ok    clear');
    }`);
  save();
  for (const stops of [0, 1]) {
    put('public/data/first/city.json', JSON.stringify({ stops }));
    const result = compare('1/1');   // the existing city still reports four stops on both sides
    assert.equal(result.status, stops, result.stdout + result.stderr);
    assert.equal(result.stdout.match(/WRONG test stops: 4/g)?.length, 2);
    assert.match(result.stdout, /No previous ride for road first/);
    if (stops) assert.match(result.stdout, /1 of them come from this change:\nWRONG first stops: 1/);
    assert.doesNotMatch(result.stdout + result.stderr, /Retrying|Couldn't compare/);
  }
});

test('only the first comparison on the old game stops its peers when a ride breaks', (t) => {
  const { put, save, compare } = town(t);
  put('src/game.mjs', 'export const old = true;');
  const rides = `import { old } from '../src/game.mjs';
    import { appendFileSync, readFileSync } from 'node:fs';
    export const JOBS = { broken: 1, slow: 1 };
    if (process.argv[1].endsWith('world-checks.mjs')) {
      if (old && process.argv[2] === 'broken') throw new Error('failed early');
      if (old && process.argv[2] === 'slow') {
        await new Promise(r => setTimeout(r, 1200)); appendFileSync('finished', 's');
        console.log('slow ride finished ' + readFileSync('finished', 'utf8').length);
      }
      console.log('WRONG stops: 4, limit 0');
    }`;
  put('tools/world-checks.mjs', rides.replace('if (old &&', 'if (false &&')); save();
  put('src/game.mjs', 'export const old = false;'); put('tools/world-checks.mjs', rides);
  const result = compare('1/1'); assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /WRONG broken test stopped with an error/);
  assert.equal(result.stdout.match(/slow ride finished/g)?.length, 1, 'only the retry should finish the slow ride');
  assert.match(result.stdout, /slow ride finished 1/, 'the first attempt stopped the child before it wrote a result');
  assert.equal(result.stdout.match(/WRONG stops: 4/g)?.length, 4, 'both rides finish in the proposed game and on retry');
});
