// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Judges a change only by what it makes worse. Runs a check, and when that finds something, runs the same check on the version of main
// that the change is built on. What main has too, and what has not become worse, is named but doesn't stop anybody.
// usage: node tools/on-main.mjs node tools/check.mjs --as-on-main --no-rides
//        node tools/on-main.mjs python tools/check_shapes.py vancouver
// Both games use the proposed tools/ after the comparison build. If those checks cannot finish on the older game,
// discard their partial output and retry once with its own tools/. If neither works the comparison fails.
// On main itself there is nothing to compare with, so there every fault counts. Limits stay as they are: they are the goal.
//        AGAINST=<commit> node tools/on-main.mjs --online node tools/rides.mjs --part 1/6
// With --online it compares with the version that players have, for the daily publish. Then the list of known faults excuses nothing, or the game could
// get a little worse each day up to the numbers in it, and nothing passes when that version is not named or can't be built.
import { execFileSync, spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { knownFaults, noWorse, readFault } from './known-faults.mjs';

export const wrongIn = (text) => text.split('\n').filter((l) => l.startsWith('WRONG ')).map((l) => l.trimEnd());
// "WRONG building at 120, -45: 2.4 m higher than the scan"
const readPlace = (line) => { const m = line.match(/^(.* at )(-?[\d.]+), (-?[\d.]+): ([\d.]+)(\D.*)$/); return m && { what: m[1] + m[5], x: +m[2], y: +m[3], by: +m[4] }; };
// a broken rule, such as a key in a file, and a check that crashed are never excused, also when main has the same
const NEVER = /^WRONG (private:|new libraries|.*stopped with an error)/;
// the parts of one ride are different places, so each is compared with itself
const fault = (l) => { const f = readFault(l); return f && [f[0].replace(/part # of #/, l.match(/part \d+ of \d+/)?.[0] ?? '$&'), f[1]]; };
export function made(here, main) {
  const was = new Map(), places = main.map(readPlace).filter(Boolean), same = new Set(main); for (const f of main.map(fault)) if (f) was.set(f[0], Math.max(f[1], was.get(f[0]) ?? 0)); const before = Object.fromEntries(was);
  // A place can explain just one report. At a tie, let a previous match move to another eligible place.
  const used = new Map();
  function match(p, seen) {
    for (const q of places) {
      if (seen.has(q) || q.what !== p.what || !(p.by <= q.by && Math.hypot(q.x - p.x, q.y - p.y) <= 3)) continue;
      seen.add(q);
      if (!used.has(q) || match(used.get(q), seen)) { used.set(q, p); return true; }
    }
    return false;
  }
  return here.filter((l) => {
    if (NEVER.test(l)) return true;
    const p = readPlace(l); if (p) return !match(p, new Set());
    const f = fault(l); return !(same.has(l) || (f && f[1] <= (before[f[0]] ?? -1)));
  });
}

// Build the old game with its own build tools first. Only then replace its checks, including their helpers,
// limits and list of known faults. Remove obsolete tools too, so that a missing import fails on either side.
function sameChecks(at) {
  const start = Date.now();
  rmSync(`${at}/tools`, { recursive: true, force: true });
  cpSync('tools', `${at}/tools`, { recursive: true });
  const changes = git('-C', at, 'status', '--short', '--untracked-files=all', '--', 'tools');
  console.log(`note  Both versions use the proposed tools/ including limits.json and known-faults.json (${Date.now() - start} ms).`);
  if (changes) console.log(changes);
}
function unfinished(r) {
  if (r.broke) return 'the check broke off';
  if (r.out.includes('The rides found nothing new, 0 results.') && !(r.rides.length && r.rides.every((r) => r.missing))) return 'no rides reported results';
  const stopped = wrongIn(r.out).find((l) => l.endsWith('stopped with an error'));
  if (stopped) return stopped;
  if (!r.out.trim() || (r.code && !wrongIn(r.out).length)) return `the check ended without a result (exit ${r.code})`;
}

// what is shown of each place, and nothing else, goes over to the version it is compared with: a place that is new there stays out, and its facts stay its own.
// a word that means nothing doesn't go over either, or the fault would stand on both sides and a hidden place come back
export const samePlaces = (here, there) => Object.fromEntries(Object.entries(there).map(([id, p]) => [id, /^(latest|hidden|[0-9a-f]{40})$/.test(here[id]?.show) ? { ...p, show: here[id].show } : p]));

const git = (...a) => execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(), tried = (f) => { try { return f(); } catch { return null; } };
// a check that was killed has no code, one that broke off halfway has not looked at the rest, and one that found something ends with 1: nothing else may pass
export const crashed = (code, err) => code === null || code > 1 || /^(Node\.js v\d|Traceback \(most recent call last\))/m.test(err);
const run = ([program, ...args], cwd, { early = false, names } = {}) => new Promise((done) => {
  const rides = [], stdio = ['ignore', 'pipe', 'pipe'], env = { ...process.env }; let out = '', err = '';
  if (args[0] === 'tools/rides.mjs' || args[0] === './tools/rides.mjs') {
    // Keep the ride names and their faults together, independent of progress messages and completion order.
    stdio.push('ipc');
    env.TSE_TRY_RIDES = early ? '1' : '';
    env.TSE_COMPARE_RIDES = names?.length ? JSON.stringify(names) : '';
  }
  const p = spawn(program, args, { cwd, stdio, env });
  p.on('message', (r) => rides.push(r));
  p.stdout.on('data', (d) => { out += d; process.stdout.write(d); });
  p.stderr.on('data', (d) => { err += d; process.stderr.write(d); });
  p.on('error', () => done({ code: 1, out, rides, broke: true }));
  p.on('close', (code) => done({ code: code ?? 1, out, rides, broke: crashed(code, err) }));
});

// Only the dispatcher is new on a named retry. Each ride, including its limits, comes from the older game.
async function retry(command, at, names) {
  rmSync(`${at}/tools`, { recursive: true, force: true });
  git('-C', at, 'restore', '--source=HEAD', '--worktree', '--', 'tools');
  if (!names.length) return run(command, at);
  cpSync('tools/rides.mjs', `${at}/tools/rides.mjs`);
  return run(command, at, { names });
}

// An old fault can only explain one in the same ride and city. An absent ride has no old faults.
function compare(wrong, proposed, result, other) {
  if (!proposed.length) return { mine: made(wrong, wrongIn(result.out)), notes: [] };
  const mine = [], notes = [], counted = new Set(wrong); let total = 0;
  for (const [k, { ride, faults }] of proposed.entries()) {
    const older = result.rides[k], name = ride.join(' ');
    if (older?.ride.join(' ') !== name) throw new Error(`Missing result for ${name}.`);
    const lines = faults.filter((line) => counted.has(line)); total += lines.length;
    mine.push(...made(lines, older.faults));
    if (older.missing) {
      const why = lines.length ? 'These faults count. If this ride needs a new export, publish the export first and the ride afterwards.' : 'No faults to fix.';
      notes.push(`note  No previous ride for ${name} on ${other}. ${why} ${faults.join(' / ')}`.trimEnd());
    }
  }
  if (total !== wrong.length) throw new Error('Some faults could not be matched to a ride.');
  return { mine, notes };
}

// the version that this one is built on. GitHub checks a pull request already put together with main, so there it is the first parent
function base(online) {
  if (online) return process.env.AGAINST;
  const parents = [...git('cat-file', '-p', 'HEAD').split('\n\n')[0].matchAll(/^parent (\w+)$/gm)].map((m) => m[1]); if (process.env.GITHUB_EVENT_NAME === 'pull_request' && parents.length === 2) return parents[0];
  if (process.env.GITHUB_ACTIONS) return null; tried(() => git('fetch', '-q', 'https://github.com/isaiahmacadam/true-scale-earth', 'main')); const main = ['FETCH_HEAD', 'origin/main', 'main'].map((r) => tried(() => git('rev-parse', '--verify', '-q', `${r}^{commit}`))).find(Boolean), at = main && tried(() => git('merge-base', 'HEAD', main));
  return at && (at !== git('rev-parse', 'HEAD') || git('status', '--porcelain')) ? at : null;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.chdir(new URL('..', import.meta.url).pathname); const online = process.argv[2] === '--online', command = process.argv.slice(online ? 3 : 2), other = online ? 'the version that is online' : 'main';
  if (online && !/^[0-9a-f]{40}$/.test(process.env.AGAINST || '')) throw new Error(`Couldn't compare. AGAINST has to be the whole commit that is online, not ${process.env.AGAINST || 'empty'}`);
  const here = await run(command), known = online ? {} : knownFaults(), wrong = wrongIn(here.out).filter((l) => !noWorse(l, known)); process.exitCode = here.code || +(wrong.length > 0);
  const problem = unfinished(here);
  if (problem) { console.error(`Couldn't compare with ${other}. ${problem} on the proposed version.`); console.log('The check itself broke off, so nobody knows what else is wrong. The message is above.'); process.exitCode = 1; }
  else if (wrong.length) {
    const sha = base(online); if (!sha) console.log('note  there is no other version to compare with, so every fault above counts');
    else {
      const at = '.cache/_main'; console.log(`\nnote  ${wrong.length} found. The same check now runs on ${other}, to see which of them are new\n`);
      try {
        if (tried(() => git('cat-file', '-e', `${sha}^{commit}`)) === null) git('fetch', '-q', '--depth=1', 'origin', sha);
        mkdirSync('.cache', { recursive: true }); tried(() => git('worktree', 'remove', '--force', at)); rmSync(at, { recursive: true, force: true }); git('worktree', 'prune'); git('worktree', 'add', '-q', '--detach', at, sha);
        // built as it is: for the website with the places put back that are put back today, for a pull request exactly as main is
        if (existsSync('dist')) { if (online) { const f = `${at}/public/places.json`; writeFileSync(f, JSON.stringify(samePlaces(JSON.parse(readFileSync('public/places.json', 'utf8')), JSON.parse(readFileSync(f, 'utf8'))), null, 2)); }
          for (const c of [...online ? [['node', 'tools/apply-places.mjs', 'before']] : [], ['npm', 'run', '-s', 'build']]) if ((await run(c, at)).code) throw new Error(`${c.join(' ')} failed on ${other}, so there is nothing to compare with`); }
        sameChecks(at);
        const names = here.rides.map((r) => r.ride);
        let result = await run(command, at, { early: true, names }), why = unfinished(result);
        if (why) {
          console.log(`note  On ${other}, ${why}. See the error above. Retrying once with its own checks.`);
          result = await retry(command, at, names); why = unfinished(result);
          if (why) throw new Error(`With its own checks, ${why} on ${other}. See the output above for ${command.join(' ')}.`);
        }
        const { mine, notes } = compare(wrong, here.rides, result, other);
        if (mine.length) console.log(`\n${mine.length} of them come from this change:\n${mine.join('\n')}`);
        else console.log(`\nNothing here comes from this change. ${online ? 'The version that is online' : 'Main'} has the same ${wrong.length}, and none has become worse.`);
        for (const note of notes) console.log(note);
        process.exitCode = mine.length ? 1 : 0;
      } catch (e) {
        console.error(`Couldn't compare with ${other}. ${e.message}`); process.exitCode = 1;
      } finally { tried(() => git('worktree', 'remove', '--force', at)); }
    }
  }
}
