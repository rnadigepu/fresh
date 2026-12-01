import test from 'node:test';
import assert from 'node:assert/strict';
import { convert, toBase, UnitError } from '../src/index.ts';

test('converts within a dimension', () => {
  assert.equal(convert(1, 'kg', 'g'), 1000);
  assert.equal(convert(500, 'ml', 'l'), 0.5);
  assert.ok(Math.abs(convert(1, 'cup', 'ml') - 236.5882365) < 1e-6);
});

test('refuses to convert across dimensions', () => {
  assert.throws(() => convert(1, 'cup', 'g'), UnitError);
});

test('rejects non-finite quantities', () => {
  assert.throws(() => toBase(Number.NaN, 'g'), UnitError);
});
