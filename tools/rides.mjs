// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The long rides, walks and flights through every finished city, as many side by side as this computer has processors.
// tools/check.mjs runs them all. The checks on GitHub share them between several computers, which takes minutes instead of half an hour:
// usage: node tools/rides.mjs [--part 2/6] [--as-on-main | --list-known-faults]     the two switches are explained in tools/check.mjs
import { execFile } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { pathToFileURL } from 'node:url';
import { knownFaults, noWorse } from './known-faults.mjs';
import { JOBS } from './world-checks.mjs';

// every ride belongs to exactly one part. They are listed slowest first, so dealing them out in turn keeps the parts about equal
export const share = (all, part) => { const [k, n] = part.split('/').map(Number); if (!(k >= 1 && k <= n)) throw new Error(`--part must look like 2/6, not ${part}`); return all.filter((_, i) => i % n === k - 1); };
// Each city is dealt out on its own: another city must not move a ride to another part, or tools/on-main.mjs compares it with rides that main did elsewhere
export const dealt = (cities, jobs, part) => cities.flatMap((city) => share(jobs.map((job) => [job, city]), part));

export async function ride(tell, part = '1/1') {
  const cities = readdirSync('cities').filter((c) => !c.startsWith('area-') && existsSync(`cities/${c}/city.json`)), queue = dealt(cities, Object.keys(JOBS), part), said = queue.map(() => ''); let next = 0, over = 0;
  await Promise.all(Array.from({ length: Math.min(availableParallelism(), queue.length) }, async () => {
    while (next < queue.length) {
      const k = next++, t0 = Date.now();
      said[k] = await new Promise((done) => execFile(process.execPath, ['tools/world-checks.mjs', ...queue[k]], { maxBuffer: 1e8 }, (error, out, err) => done((console.error(`      ${++over} of ${queue.length} rides and walks done: ${queue[k].join(' ')}, ${Math.round((Date.now() - t0) / 1e3)} s`), error) ? `${out}WRONG ${queue[k].join(' ')} stopped with an error\n${err}` : out)));
    }
  }));
  for (const text of said) { process.stdout.write(text); for (const line of text.split('\n')) if (/^(ok   |WRONG) /.test(line)) tell(line.startsWith('ok'), line); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.chdir(new URL('..', import.meta.url).pathname); const args = process.argv, i = args.indexOf('--part'), lenient = args.includes('--list-known-faults'), known = args.includes('--as-on-main') ? knownFaults() : {}; let wrong = 0, lines = 0;
  await ride((ok, line) => { lines++; if (!ok && !(lenient && !line.endsWith('stopped with an error')) && !noWorse(line, known)) wrong++; }, i < 0 ? undefined : args[i + 1]);
  console.log(wrong ? `\n${wrong} to fix. CONTRIBUTING.md explains each rule.` : `\nThe rides found nothing new, ${lines} results.`); process.exitCode = wrong ? 1 : 0;
}
