// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Keeps the program files of the version that is online now beside the new ones, so that a page opened a few minutes before the change still finds what it loads later.
// Their names contain a hash, so old and new never mix. Only one version back is kept: assets/files.json names what belongs to a version itself.
// usage: node tools/keep-last.mjs <folder of the built website> <address of the website>        used by .github/workflows/publish.yml
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const LIST = 'files.json', NAME = /^[\w-][\w.-]*\.(js|css|woff2?|webp)$/, MOST = 2000, AT_ONCE = 24;      // MOST is far more than a version has. It only stops a list that can't be one

export async function keepLast(dist, home, get = fetch, seconds = 120) {
  const dir = join(dist, 'assets'), own = readdirSync(dir).filter((f) => NAME.test(f)), kept = [], missing = [], end = AbortSignal.timeout(seconds * 1000); writeFileSync(join(dir, LIST), JSON.stringify(own));
  // The whole file or nothing. A page in place of a program is none, and what breaks off or is busy is asked for once more
  const once = async (f) => {
    const r = await get(new URL(`assets/${f}`, home), { signal: AbortSignal.any([end, AbortSignal.timeout(20000)]) }); if (r.status === 404) return null;
    const body = r.status === 200 && !(r.headers.get('content-type') || '').includes('text/html') && new Uint8Array(await r.arrayBuffer()); if (!body?.length) throw new Error(`${f}: ${r.status}`); return body;
  };
  const read = (f) => once(f).catch(() => once(f)).catch(() => null);
  let list = null; try { list = JSON.parse(new TextDecoder().decode(await read(LIST))); } catch { /* the version before has no list */ }
  if (!Array.isArray(list)) return { kept, missing };
  const todo = [...new Set(list)].filter((f) => typeof f === 'string' && NAME.test(f) && !existsSync(join(dir, f))).slice(0, MOST);
  await Promise.all(Array.from({ length: AT_ONCE }, async () => { for (let f; (f = todo.shift());) { const body = await read(f); if (body) { writeFileSync(join(dir, f), body); kept.push(f); } else missing.push(f); } }));
  return { kept, missing };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const { kept, missing } = await keepLast(process.argv[2], process.argv[3]); console.log(`${kept.length} files of the version before stay online, ${missing.length} could not be read${missing.length ? `: ${missing.slice(0, 20).join(', ')}` : ''}`); }
