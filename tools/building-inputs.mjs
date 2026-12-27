// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const root = new URL('../', import.meta.url);
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 32e6 }).trimEnd();
const files = (...args) => git(...args).split('\0').filter(Boolean);
const contents = (name) => readFileSync(new URL(name, root));

export function changes(base) {
  const commit = git('rev-parse', '--verify', '--end-of-options', base + '^{commit}');
  return [...files('diff', '--name-only', '--no-renames', '-z', commit, '--'), ...files('ls-files', '--others', '--exclude-standard', '-z')];
}

// The playable name often points to an assembly, e.g. waterfront imports waterfront-station.
// Walk the imports, including those of the room, to find the owners of a changed plan.
export function affected(city, { models, specs, man }, changed) {
  const path = 'cities/' + city + '/', packed = 'public/data/' + city + '/', selected = new Set();
  const tiles = man.tiles.map(([x, y]) => x + '_' + y);
  const both = () => new Set([...tiles, ...models]);
  const sources = new Set();
  for (const file of changed) {
    if (file.startsWith('src/') || /^tools\/(check-buildings|building-.*|rock)\.mjs$/.test(file)) return both();
    if (file.startsWith(packed)) {
      const part = file.slice(packed.length).match(/^(?:tiles|shops)\/(-?\d+_-?\d+)\.bin$/);
      if (!part) return both();
      selected.add(part[1]);
    }
    if (!file.startsWith(path)) continue;
    const local = file.slice(path.length);
    if (/^(models|rooms)\//.test(local)) sources.add(file);
    else if (/^(rooms|city|landmarks|open-backs)\.json$/.test(local)) return both();
  }
  if (!sources.size) return selected;
  const deps = new Map();
  function touches(file, seen = new Set()) {
    if (sources.has(file)) return true;
    if (seen.has(file) || !file.startsWith(path)) return false;
    seen.add(file);
    if (!deps.has(file)) {
      const imports = contents(file).toString().matchAll(/(?:from\s*|import\s*\(?\s*)['"](\.[^'"]+)['"]/g);
      deps.set(file, [...imports].map((m) => join(dirname(file), m[1])));
    }
    return deps.get(file).some((name) => touches(name, seen));
  }
  for (const name of models) if (touches(path + 'models/' + name + '.js')) selected.add(name);
  for (const room of specs.buildings || []) if (touches(path + 'rooms/' + room.file + '.js')) selected.add(room.model || room.file);
  for (const room of specs.rooms || []) if (touches(path + 'rooms/' + room.file + '.js')) {
    // A shop may span the edge of its tile. Use the packed origins instead of rounding the address.
    for (const tile of tiles) {
      const [i, j] = tile.split('_').map(Number), [x, y] = room.at;
      const dx = x - man.grid[0] - i * man.tile, dy = y - man.grid[1] - j * man.tile;
      if (dx > -50 && dx < man.tile + 50 && dy > -50 && dy < man.tile + 50) selected.add(tile);
    }
  }
  return selected;
}

// Store a checkpoint only with the inputs it saw. Neither branch names nor timestamps are
// sufficient when running locally on an uncommitted fix. Every tile can supply a neighbouring
// window or roof, so changing one must invalidate those views, too.
export function stamp(city) {
  const packed = 'public/data/' + city + '/', hash = createHash('sha256');
  const add = (h, file) => { if (existsSync(new URL(file, root))) h.update(file).update(contents(file)); };
  const paths = ['src', 'tools/building-*.mjs', 'tools/check-buildings.mjs', 'tools/rock.mjs', 'cities/' + city, packed];
  for (const file of files('ls-files', '-co', '--exclude-standard', '-z', '--', ...paths).sort()) {
    if (!file.startsWith(packed + 'shops/')) add(hash, file);
  }
  return (name, hand) => {
    const h = hash.copy().update(name);
    if (!hand) add(h, packed + 'shops/' + name + '.bin');
    return h.digest('hex');
  };
}
