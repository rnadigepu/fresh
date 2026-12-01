import test from 'node:test';
import assert from 'node:assert/strict';
import { balance, balances, planCook, newlyLow, type ItemInfo, type LedgerEntry } from '../src/index.ts';

const mk = (itemId: string, delta: number, reason: LedgerEntry['reason'] = 'bought'): LedgerEntry => ({
  id: crypto.randomUUID(), householdId: 'h1', itemId, delta, reason, createdBy: 'u1', createdAt: new Date().toISOString(),
});

const items = new Map<string, ItemInfo>([
  ['milk', { id: 'milk', dimension: 'volume', lowThreshold: 500 }],
  ['cheddar', { id: 'cheddar', dimension: 'mass', lowThreshold: 100 }],
]);

test('balance sums signed deltas', () => {
  const e = [mk('milk', 1000), mk('milk', -350, 'used_up')];
  assert.equal(balance(e, 'milk'), 650);
});

test('cook deducts all lines together', () => {
  const r = planCook({
    householdId: 'h1', recipeId: 'r1', userId: 'u1', items,
    currentBalances: new Map([['milk', 400], ['cheddar', 200]]),
    lines: [{ itemId: 'milk', quantity: 50, unit: 'ml' }, { itemId: 'cheddar', quantity: 50, unit: 'g' }],
  });
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.entries.length, 2);
    assert.deepEqual(r.entries.map((x) => x.delta).sort((a, b) => a - b), [-50, -50]);
  }
});

test('cook with a shortage deducts nothing unless partial is allowed', () => {
  const base = {
    householdId: 'h1', recipeId: 'r1', userId: 'u1', items,
    currentBalances: new Map([['milk', 30], ['cheddar', 200]]),
    lines: [{ itemId: 'milk', quantity: 50, unit: 'ml' as const }, { itemId: 'cheddar', quantity: 50, unit: 'g' as const }],
  };
  const strict = planCook(base);
  assert.equal(strict.ok, false);
  const partial = planCook({ ...base, allowPartial: true });
  assert.ok(partial.ok);
  if (partial.ok) assert.deepEqual(partial.entries.find((e) => e.itemId === 'milk')?.delta, -30);
});

test('unit that does not match the item throws', () => {
  assert.throws(() => planCook({
    householdId: 'h1', recipeId: 'r1', userId: 'u1', items,
    currentBalances: new Map([['milk', 400]]),
    lines: [{ itemId: 'milk', quantity: 50, unit: 'g' }],
  }));
});

test('detects items that just became low', () => {
  const before = balances([mk('milk', 800), mk('cheddar', 200)]);
  const after = balances([mk('milk', 800), mk('milk', -400, 'cooked'), mk('cheddar', 200)]);
  assert.deepEqual(newlyLow([...items.values()], before, after).map((i) => i.id), ['milk']);
});
