import { test } from 'node:test';
import assert from 'node:assert/strict';
import { portionChoices } from '../src/index.ts';

test('loose food offers all, half and a quarter', () => {
  assert.deepEqual(portionChoices(500, 'mass'), [
    { part: 'all', base: 500 },
    { part: 'half', base: 250 },
    { part: 'quarter', base: 125 },
  ]);
});

test('counted food offers all, half and one piece, never repeated', () => {
  assert.deepEqual(portionChoices(8, 'count').map((p) => p.base), [8, 4, 1]);
  assert.deepEqual(portionChoices(2, 'count').map((p) => p.base), [2, 1]);
  assert.deepEqual(portionChoices(1, 'count').map((p) => p.base), [1]);
});

test('nothing to bin when nothing is left', () => {
  assert.deepEqual(portionChoices(0, 'volume'), []);
  assert.deepEqual(portionChoices(2, 'volume').map((p) => p.base), [2, 1]);
});
