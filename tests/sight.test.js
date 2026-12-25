// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from 'three';
import { Sight } from '../src/core/sight.js';

// a graphics card that answers when it is told to
function card() { const asked = []; let open = null; const gl = { QUERY_RESULT: 1, QUERY_RESULT_AVAILABLE: 2, createQuery: () => { const q = { done: false, yes: false }; asked.push(q); return q; }, beginQuery(_, q) { assert.equal(open, null, 'one question at a time'); open = q; q.done = false; }, endQuery() { assert.ok(open); open = null; }, getQueryParameter: (q, what) => (what === 2 ? q.done : q.yes) }; return { asked, getContext: () => gl }; }
const draw = (m, r) => { m.onBeforeRender(r); m.onAfterRender(r); };

test('whether something is in sight: yes until the card says no, and yes again when it comes back into the view', () => {
  const r = card(), s = new Sight(true), m = new THREE.Mesh(); let own = 0; m.onBeforeRender = () => own++; s.ask(m); assert.equal(s.any(r), false, 'nothing was drawn');
  draw(m, r); assert.equal(s.any(r), true, 'no answer yet'); draw(m, r); assert.equal(r.asked.length, 1, 'it waits for the first answer'); Object.assign(r.asked[0], { done: true, yes: false }); assert.equal(s.any(r), false, 'hidden');
  draw(m, r); Object.assign(r.asked[0], { done: true, yes: true }); assert.equal(s.any(r), true, 'in sight'); draw(m, r); Object.assign(r.asked[0], { done: true, yes: false }); assert.equal(s.any(r), false);
  assert.equal(s.any(r), false, 'outside the view'); draw(m, r); assert.equal(s.any(r), true, 'back in the view: yes until there is an answer'); assert.equal(own, 5, 'its own work before drawing goes on');
});
test('where asking was not measured the answer is always yes, and nothing is asked', () => { const r = card(), s = new Sight(false), m = s.ask(new THREE.Mesh()); draw(m, r); assert.equal(s.any(r), true); assert.equal(r.asked.length, 0); });

// Water that nobody asks about would move in jerks whenever it is the only water in the picture.
test('every surface of water is asked about', () => {
  const dir = new URL('../src/', import.meta.url); let n = 0; for (const f of readdirSync(dir, { recursive: true })) { if (!f.endsWith('.js')) continue; const t = readFileSync(new URL(f, dir), 'utf8'); if (!/waterMaterial\(/.test(t)) continue; n++; assert.ok(/sight\.ask\(/.test(t), `${f} makes water without sight.ask()`); } assert.ok(n >= 2);
});
