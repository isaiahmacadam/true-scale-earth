// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The long rides, walks and flights through every finished city, as many side by side as this computer has processors.
// tools/check.mjs runs them all. The checks on GitHub share them between several computers, which takes minutes instead of half an hour:
// usage: node tools/rides.mjs [--part 2/6] [--as-on-main | --list-known-faults]     the two switches are explained in tools/check.mjs
import { execFile } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { pathToFileURL } from 'node:url';
// On retry this file runs with the tools of the live version. Keep these imports compatible.
import { knownFaults, noWorse } from './known-faults.mjs';
import { built } from './limits.mjs';
import { JOBS } from './world-checks.mjs';

// every ride belongs to exactly one part. They are listed slowest first, so dealing them out in turn keeps the parts about equal
export const share = (all, part) => { const [k, n] = part.split('/').map(Number); if (!(k >= 1 && k <= n)) throw new Error(`--part must look like 2/6, not ${part}`); return all.filter((_, i) => i % n === k - 1); };

export async function ride(tell, part = '1/1') {
  const cities = readdirSync('cities').filter((c) => !c.startsWith('area-') && existsSync(`cities/${c}/city.json`) && built(c));
  // Adding a ride or a city can shift every later part. Both attempts use the names from the proposed game.
  const names = process.send && process.env.TSE_COMPARE_RIDES, early = process.send && process.env.TSE_TRY_RIDES === '1';
  const queue = names ? JSON.parse(names) : share(cities.flatMap((city) => Object.keys(JOBS).map((job) => [job, city])), part);
  if (names) for (const [, city] of queue) if (existsSync(`cities/${city}/city.json`) && !built(city)) throw new Error(`No built city for ${city}.`);
  const said = queue.map(() => ''), running = new Set(); let next = 0, over = 0, stopped = false;
  await Promise.all(Array.from({ length: Math.min(availableParallelism(), queue.length) }, async () => {
    while (!stopped && next < queue.length) {
      const k = next++, t0 = Date.now(), [job, city] = queue[k];
      if (names && (!Object.hasOwn(JOBS, job) || !cities.includes(city))) { said[k] = null; continue; }
      said[k] = await new Promise((done) => {
        const child = execFile(process.execPath, ['tools/world-checks.mjs', job, city], { maxBuffer: 1e8 }, (error, out, err) => {
          running.delete(child); if (stopped) return done('');
          console.error(`      ${++over} of ${queue.length} rides and walks done: ${job} ${city}, ${Math.round((Date.now() - t0) / 1e3)} s`);
          // Only the first attempt on the comparison game can be discarded in favour of a retry.
          if (error && early) { stopped = true; for (const other of running) other.kill('SIGKILL'); }
          done(error ? `${out}\nWRONG ${job} ${city} stopped with an error\n${err}` : out);
        });
        running.add(child);
      });
    }
  }));
  for (const [k, text] of said.entries()) {
    const lines = (text ?? '').split('\n');
    process.send?.({ ride: queue[k], missing: text === null, faults: lines.filter((l) => l.startsWith('WRONG ')).map((l) => l.trimEnd()) });
    if (text) process.stdout.write(text);
    for (const line of lines) if (/^(ok   |WRONG) /.test(line)) tell(line.startsWith('ok'), line);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.chdir(new URL('..', import.meta.url).pathname); const args = process.argv, i = args.indexOf('--part'), lenient = args.includes('--list-known-faults'), known = args.includes('--as-on-main') ? knownFaults() : {}; let wrong = 0, lines = 0;
  await ride((ok, line) => { lines++; if (!ok && !(lenient && !line.endsWith('stopped with an error')) && !noWorse(line, known)) wrong++; }, i < 0 ? undefined : args[i + 1]);
  console.log(wrong ? `\n${wrong} to fix. CONTRIBUTING.md explains each rule.` : `\nThe rides found nothing new, ${lines} results.`); process.exitCode = wrong ? 1 : 0;
}
