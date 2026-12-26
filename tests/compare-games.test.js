// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// A city small enough to run the actual comparison, including its checkout, without a network or a build.
test('measure the two games with one copy of the checks', async (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'compare-games-')), env = { ...process.env, GIT_ALLOW_PROTOCOL: 'none' };
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const k of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_COMMON_DIR']) delete env[k];
  const put = (f, s) => writeFileSync(join(cwd, f), s), git = (...args) => execFileSync('git', args, { cwd, env, encoding: 'utf8' }).trim();
  for (const dir of ['tools', 'src', 'cities', 'public/data']) mkdirSync(join(cwd, dir), { recursive: true });
  for (const f of ['on-main.mjs', 'limits.mjs', 'known-faults.mjs']) copyFileSync(new URL('../tools/' + f, import.meta.url), join(cwd, 'tools', f));
  put('tools/known-faults.json', '{}'); put('tools/limits.json', '0');
  const check = `import { readFileSync } from 'node:fs';
import { measure } from './measure.mjs';
const read = f => JSON.parse(readFileSync(f));
const n = measure(read('src/game.json') + read('cities/city.json') + read('public/data/map.json'));
console.log('WRONG stops: ' + n + ', limit ' + read('tools/limits.json')); process.exitCode = 1;`;
  const simple = 'export const measure = n => n;', strict = 'export const measure = n => n + 10;';
  put('tools/rides.mjs', check);
  put('tools/measure.mjs', simple + "\nif (process.env.BROKEN_OLD_CHECK) throw new Error('old check failed');");
  put('src/engine.mjs', 'export const speed = 1;');
  put('src/game.json', '1'); put('cities/city.json', '1'); put('public/data/map.json', '2');
  git('init', '-q'); git('add', '.'); git('-c', 'user.name=Test', '-c', 'user.email=test', '-c', 'commit.gpgSign=false', 'commit', '-qm', 'Original game');
  env.AGAINST = git('rev-parse', 'HEAD');
  const compare = () => spawnSync(process.execPath, ['tools/on-main.mjs', '--online', process.execPath, 'tools/rides.mjs'], { cwd, env, encoding: 'utf8' });
  await t.test('a stricter check on the same game passes, including its new helper', () => {
    put('tools/measure.mjs', strict); const r = compare();
    assert.equal(r.status, 0, r.stdout + r.stderr); assert.doesNotMatch(r.stdout, /retrying/i); assert.equal(r.stdout.match(/WRONG stops: 14,/g)?.length, 2);
  });
  for (const [name, rule] of [['same', simple], ['stricter', strict]]) await t.test('a worse game stops with the ' + name + ' check', () => {
    put('tools/measure.mjs', rule);
    for (const f of ['src/game.json', 'cities/city.json', 'public/data/map.json']) {
      put(f, '3'); const r = compare(); put(f, f.startsWith('public') ? '2' : '1');
      assert.equal(r.status, 1, f); assert.match(r.stdout, /come from this change/); assert.doesNotMatch(r.stdout, /couldn't compare/i);
    }
  });
  put('src/engine.mjs', 'export const speed = 1, extra = 0;');
  put('tools/measure.mjs', "import { extra } from '../src/engine.mjs'; export const measure = n => n + extra;");
  for (const worse of [false, true]) await t.test('a new export is missing on the old game, and its own check ' + (worse ? 'catches the regression' : 'confirms the same result'), () => {
    put('src/game.json', worse ? '2' : '1'); const r = compare();
    assert.equal(r.status, +worse, r.stdout + r.stderr); assert.match(r.stderr, /extra/);
    assert.match(r.stdout, /retrying.*own checks/i); assert.match(r.stdout, worse ? /come from this change/ : /Nothing here comes/);
    assert.doesNotMatch(r.stdout + r.stderr, /couldn't compare/i);
  });
  await t.test('if neither set of checks runs, stop without judging the game', () => {
    env.BROKEN_OLD_CHECK = '1'; const r = compare(); delete env.BROKEN_OLD_CHECK;
    assert.equal(r.status, 1); assert.match(r.stderr, /old check failed/); assert.match(r.stderr, /couldn't compare/i);
    assert.doesNotMatch(r.stdout, /come from this change|Nothing here comes/);
  });
  await t.test('throw away the incomplete result from a ride that broke off halfway', () => {
    put('src/game.json', '2'); put('tools/measure.mjs', simple);
    put('tools/rides.mjs', check + "\nif (!('extra' in engine)) console.log('WRONG stops: 100, limit 0\\nWRONG quays vancouver stopped with an error'); import * as engine from '../src/engine.mjs';");
    const r = compare(); assert.equal(r.status, 1); assert.match(r.stdout, /quays vancouver stopped/);
    assert.match(r.stdout, /retrying.*own checks/i); assert.match(r.stdout, /come from this change/);
  });
});
