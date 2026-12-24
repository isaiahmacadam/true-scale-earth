// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Keeps the program files of the version that is online now beside the new ones, so that a page opened a few minutes before the change still finds what it loads later.
// Their names contain a hash, so old and new never mix. Only one version back is kept: assets/files.json names what belongs to a version itself.
// usage: node tools/keep-last.mjs <folder of the built website> <address of the website>        used by .github/workflows/publish.yml
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const LIST = 'files.json', NAME = /^[\w-][\w.-]*\.(js|css|woff2|webp)$/, MOST = 400;

export async function keepLast(dist, home, get = fetch) {
  const dir = join(dist, 'assets'), own = readdirSync(dir).filter((f) => NAME.test(f)), kept = []; writeFileSync(join(dir, LIST), JSON.stringify(own));
  const ask = async (f) => { const r = await get(new URL(`assets/${f}`, home), { signal: AbortSignal.timeout(20000) }); return r.ok ? r : null; };
  const list = await ask(LIST).then((r) => r?.json()).catch(() => null); if (!Array.isArray(list)) return kept;
  await Promise.all(list.filter((f) => typeof f === 'string' && NAME.test(f) && !existsSync(join(dir, f))).slice(0, MOST).map(async (f) => {
    const r = await ask(f).catch(() => null); if (r) { writeFileSync(join(dir, f), new Uint8Array(await r.arrayBuffer())); kept.push(f); }
  }));
  return kept;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const kept = await keepLast(process.argv[2], process.argv[3]); console.log(`${kept.length} files of the version before stay online`); }
