// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Gangways: from a quay to a dock, not too steep, and clear of each other.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const { ways } = JSON.parse(readFileSync(new URL('../cities/vancouver/models/gangways.json', import.meta.url)));

test('gangways are walkable: from a quay to a dock, not too steep, and clear of each other', () => { assert.ok(ways.length > 30); ways.forEach(([x, y, u, v], i) => { const l = Math.hypot(u - x, v - y); assert.ok(l > 10 && l < 24, `${x}, ${y}: ${l} m`); for (const [a, b, c, d] of ways.slice(i + 1)) for (const t of [0, .5, 1]) assert.ok(Math.hypot(x + (u - x) * t - a - (c - a) * t, y + (v - y) * t - b - (d - b) * t) > 4, `${x}, ${y}`); }); });
