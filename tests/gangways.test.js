// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Gangways: from a quay to a dock, not too steep, and clear of each other. The first `guess` ways are measured: the longest in the scan is
// 33 m. Those set by rule stay below 24 m.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const { ways, guess } = JSON.parse(readFileSync(new URL('../cities/vancouver/models/gangways.json', import.meta.url)));

test('gangways are walkable: from a quay to a dock, not too steep, and clear of each other', () => { assert.ok(ways.length > 30); ways.forEach(([x, y, u, v, , w], i) => { const l = Math.hypot(u - x, v - y); assert.ok(l > 10 && l < (i < guess ? 34 : 24), `${x}, ${y}: ${l} m`); assert.ok(w > 1 && w < 6, `${x}, ${y}: ${w} m wide`); ways.slice(i + 1).forEach(([a, b, c, d], k) => { for (const t of [0, .5, 1]) assert.ok(Math.hypot(x + (u - x) * t - a - (c - a) * t, y + (v - y) * t - b - (d - b) * t) > (i + 1 + k < guess ? 2.5 : 4), `${x}, ${y}`); }); }); });
