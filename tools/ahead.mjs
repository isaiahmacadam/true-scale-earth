// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What the game should know before it loads anything: how large the first files of a city are, for a bar that shows the true progress, and
// where each hand-made landmark stands, so that those around the player are built first. Taken from the city's own data while the game is
// built, so nothing has to be kept by hand. Without this file the game still starts, it only builds everything before it does.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
import { FIRST } from '../src/core/ahead.js';

const root = fileURLToPath(new URL('../', import.meta.url));
export async function ahead(dir) {
  const { id, models = [] } = JSON.parse(readFileSync(`${dir}/city.json`)), at = {}, size = {};
  for (const n of models) { const f = ['private', 'models'].map((k) => `${root}cities/${id}/${k}/${n}.js`).find(existsSync), p = f && (await import(f)).at; if (p) at[n] = [p.x, p.y, p.radius || 0].map(Math.round); }      // one without a place, such as the ferries, is everywhere: it comes with the first
  for (const n of FIRST) for (const f of [`${dir}/${n}`, `${dir}/${n}.bin`]) if (existsSync(f)) size[n] = statSync(f).size; return { at, size };
}

let data = 'public/data'; const cities = () => readdirSync(data).filter((c) => existsSync(`${data}/${c}/city.json`)), file = async (c) => JSON.stringify(await ahead(`${data}/${c}`));
export default () => ({
  name: 'ahead', configResolved(c) { data = `${c.publicDir}/data`; },
  async generateBundle() { if (this.environment?.config.consumer === 'worker') return; for (const c of cities()) this.emitFile({ type: 'asset', fileName: `data/${c}/ahead.json`, source: await file(c) }); },
  configureServer(s) { s.middlewares.use((q, r, next) => { const c = q.url.match(/\/data\/([a-z0-9-]+)\/ahead\.json/)?.[1]; if (!c || !cities().includes(c)) return next(); r.setHeader('content-type', 'application/json'); file(c).then((t) => r.end(t), next); }); },
});
