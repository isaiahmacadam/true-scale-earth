// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Real things that break a normal rule, from cities/<city>/exceptions.json. Used by check-sizes.mjs, check_shapes.py and check_lists.py alike.
import { existsSync, readFileSync } from 'node:fs';

export const readExceptions = (city, root = new URL('..', import.meta.url).pathname) => {
  const f = `${root}cities/${city}/exceptions.json`; return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')).list : [];
};
// every entry says which rule, where, the measured value, why, and how we know
export const incomplete = (list) => list.filter((e) => !['size', 'scan', 'list'].includes(e.rule) || e.at?.length !== 2 || !Number.isFinite(e.value) || !e.why || !e.source || !e.date);
// an exception covers one object at one size: within 3 m of its place and 2 m (or 10%) of its value
export const covers = (e, rule, what, [x, y], value) => e.rule === rule && (rule === 'scan' || e.what === what) && Math.hypot(e.at[0] - x, e.at[1] - y) <= 3 && Math.abs(e.value - value) <= Math.max(2, Math.abs(e.value) * .1);
