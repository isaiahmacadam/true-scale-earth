import assert from 'node:assert/strict';
import { test } from 'node:test';
import { built } from '../tools/limits.mjs';

test('a city whose data is only being checked has no map yet, so the checks and rides leave it out', () => {
  assert.equal(built('vancouver'), true); assert.equal(built('a-city-that-was-only-looked-up'), false);
});
