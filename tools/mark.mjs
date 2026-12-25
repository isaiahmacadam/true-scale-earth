// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Writes into the page which map it belongs to: a few letters that change as soon as one byte of public/data does. The game asks for its files with them, so that a browser
// never mixes files of two maps, and notices by them that a new map has gone online under a running game: src/core/newer.js.
import { createHash } from 'node:crypto'; import { existsSync, readFileSync, readdirSync } from 'node:fs'; import { join } from 'node:path';

export function mark(dir) { const h = createHash('sha256'); if (!existsSync(dir)) return ''; for (const f of readdirSync(dir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name)).sort()) h.update(f.slice(dir.length)).update(readFileSync(f)); return h.digest('hex').slice(0, 10); }
let dir = 'public/data';
export default () => ({ name: 'mark', apply: 'build', configResolved(c) { dir = join(c.publicDir, 'data'); }, transformIndexHtml: () => [{ tag: 'meta', attrs: { name: 'map', content: mark(dir) }, injectTo: 'head' }] });
