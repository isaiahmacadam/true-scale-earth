// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The forms in which a file of the map may hold its numbers, see docs/DATA_FORMAT.md. The bytes in FOLDED are the same as in tests/container_test.py: what Python writes, the game reads.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { loosen, parse } from '../src/city/format.js';

const FOLDED = JSON.parse(readFileSync(new URL('folded.json', import.meta.url))), TYPES = { uint8: Uint8Array, int8: Int8Array, uint16: Uint16Array, int16: Int16Array, uint32: Uint32Array, int32: Int32Array };
const file = (arrays, blob) => {
  let head = Buffer.from(JSON.stringify({ meta: { step: 2 }, arrays })); head = Buffer.concat([head, Buffer.alloc(-(head.length + 4) & 3, ' ')]); const n = Buffer.alloc(4); n.writeUInt32LE(head.length); return Uint8Array.from(Buffer.concat([n, head, blob])).buffer;
};

test('numbers whose bytes were sorted come back as they were, in every type and up to its ends', () => {
  for (const [type, list, hex] of FOLDED) { const b = Buffer.from(hex, 'hex'), { a, meta } = parse(file({ a: [type + '~', 0, list.length] }, b)); assert.ok(a instanceof TYPES[type], type); assert.deepEqual([...a], list, type); assert.equal(meta.step, 2); }
});

test('steps are added up, folded or not, and wrap around at the end of their type', () => {
  const b = Buffer.from(Int16Array.of(5, 7, 1, -1, 32767, 0).buffer), want = [5, 7, 6, 6, -32763, 6]; assert.deepEqual([...parse(file({ a: ['int16', 0, 6, 2] }, b)).a], want);
  const [type, list, hex] = FOLDED.find((f) => f[0] === 'int16'), sum = Int16Array.from(list); for (let i = 1; i < sum.length; i++) sum[i] += sum[i - 1]; assert.deepEqual([...parse(file({ a: [`${type}~`, 0, list.length, 1] }, Buffer.from(hex, 'hex'))).a], [...sum]);
});

test('a list that had to be worked out does not hold on to the whole file', () => {
  const b = Buffer.alloc(4096), { plain, step, fold } = parse(file({ plain: ['uint16', 0, 8], step: ['uint16', 0, 8, 1], fold: ['uint16~', 0, 8] }, b)); assert.ok(plain.buffer.byteLength > 4096); assert.equal(step.buffer.byteLength, 16); assert.equal(fold.buffer.byteLength, 16); assert.equal(loosen(plain).buffer.byteLength, 16);
});

test('a form that this version does not know is an error, never wrong ground', () => assert.throws(() => parse(file({ a: ['int16?', 0, 2] }, Buffer.alloc(8)))));
