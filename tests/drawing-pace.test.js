// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { pacing } from '../src/intro/drawing.js';
// a graphics card that draws one picture after the other and needs `ms` for each
const card = (ms) => { let now = 0, busy = 0, lost = false; return { SYNC_GPU_COMMANDS_COMPLETE: 1, SYNC_STATUS: 2, SIGNALED: 3, set now(t) { now = t; }, get behind() { return Math.max(0, busy - now); }, lose() { lost = true; }, fenceSync: () => ({ at: busy = Math.max(now, busy) + ms }), getSyncParameter: (f) => f.at <= now ? 3 : 0, deleteSync() {}, flush() {}, isContextLost: () => lost }; };
const watch = (g, ms = 10000) => { const pace = pacing(g); let drawn = 0, behind = 0; for (let t = 0; t < ms; t += 1000 / 60) { g.now = t; if (pace.free(t)) { drawn++; pace.sent(t); } behind = Math.max(behind, g.behind); } return { drawn, behind }; };

test('a quick graphics card draws every picture', () => { assert.ok(watch(card(4)).drawn > 590); assert.ok(watch(card(20)).drawn > 290); });
test('a slow one is never more than two pictures behind, and has most of its time for the game', () => { for (const ms of [60, 200, 900]) { const { drawn, behind } = watch(card(ms)); assert.ok(behind <= ms * 2, `${behind} ms behind`); assert.ok(drawn > 2 && drawn * ms < 10000 * .7, `${drawn} pictures of ${ms} ms`); } });
test('a lost graphics card holds nothing up', () => { const g = card(Infinity), pace = pacing(g); g.now = 0; pace.sent(0); pace.sent(0); assert.equal(pace.free(20), false); g.lose(); pace.free(40); assert.equal(pace.free(5000), true); });
