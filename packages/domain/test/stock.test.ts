import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  bestDisplay,
  daysUntil,
  expiryBadge,
  expiryStatusOn,
  filterInventory,
  inventoryCounts,
  parseQuantity,
  planStockChange,
  stepFor,
  stepQuantity,
  suggestReason,
  unitsFor,
  type StockItem,
  normaliseItemName,
  parseLocation,
} from '../src/index.ts';

// --- Expiry by local calendar date --------------------------------------------------------------

test('days until expiry use plain calendar dates, so the time zone cannot shift them', () => {
  // In Sydney at 8 am on 2 Dec it is still 1 Dec in UTC; the app passes the LOCAL date.
  assert.equal(daysUntil('2026-12-04', '2026-12-02'), 2);
  assert.equal(daysUntil('2026-12-02', '2026-12-02'), 0);
  assert.equal(daysUntil('2026-11-30', '2026-12-02'), -2);
  assert.equal(daysUntil(null, '2026-12-02'), null);
  assert.equal(daysUntil('not a date', '2026-12-02'), null);
});

test('days until expiry cross month and year ends', () => {
  assert.equal(daysUntil('2027-01-02', '2026-12-30'), 3);
  assert.equal(daysUntil('2028-03-01', '2028-02-28'), 2); // leap year
});

test('expiry status by local date', () => {
  assert.equal(expiryStatusOn('2026-12-01', '2026-12-02'), 'expired');
  assert.equal(expiryStatusOn('2026-12-02', '2026-12-02'), 'today');
  assert.equal(expiryStatusOn('2026-12-05', '2026-12-02'), 'soon');
  assert.equal(expiryStatusOn('2026-12-06', '2026-12-02'), 'ok');
  assert.equal(expiryStatusOn(null, '2026-12-02'), 'none');
});

test('expiry badges show days, then weeks from two weeks out', () => {
  assert.deepEqual(expiryBadge(-1), { kind: 'expired' });
  assert.deepEqual(expiryBadge(0), { kind: 'today' });
  assert.deepEqual(expiryBadge(9), { kind: 'days', n: 9 });
  assert.deepEqual(expiryBadge(13), { kind: 'days', n: 13 });
  assert.deepEqual(expiryBadge(21), { kind: 'weeks', n: 3 });
  assert.equal(expiryBadge(null), null);
});

// --- Units, stepper and typed amounts -----------------------------------------------------------

test('each dimension offers its own units only', () => {
  assert.deepEqual(unitsFor('mass'), ['g', 'kg']);
  assert.deepEqual(unitsFor('volume'), ['ml', 'l']);
  assert.deepEqual(unitsFor('count'), ['each']);
});

test('stepper moves by a sensible step for the unit and never below zero', () => {
  assert.equal(stepFor('l'), 0.1);
  assert.equal(stepFor('each'), 1);
  assert.equal(stepQuantity(0.4, 'l', 1), 0.5); // no 0.5000000001
  assert.equal(stepQuantity(0.05, 'l', -1), 0);
  assert.equal(stepQuantity(130, 'g', 1), 150); // snaps to the step grid
  assert.equal(stepQuantity(130, 'g', -1), 100);
});

test('typed amounts accept a decimal comma and reject nonsense', () => {
  assert.equal(parseQuantity('0.4'), 0.4);
  assert.equal(parseQuantity(' 0,4 '), 0.4);
  assert.equal(parseQuantity('12'), 12);
  assert.equal(parseQuantity(''), null);
  assert.equal(parseQuantity('-1'), null);
  assert.equal(parseQuantity('abc'), null);
  assert.equal(parseQuantity('1.2.3'), null);
});

// --- "How much is left?" becomes a ledger change ------------------------------------------------

test('setting what is left produces the difference in base units', () => {
  assert.deepEqual(planStockChange({ currentBase: 1000, target: 0.4, unit: 'l', reason: 'used_up' }), { ok: true, delta: -600 });
  assert.deepEqual(planStockChange({ currentBase: 2, target: 12, unit: 'each', reason: 'bought' }), { ok: true, delta: 10 });
});

test('a correction may go either way', () => {
  assert.deepEqual(planStockChange({ currentBase: 500, target: 600, unit: 'g', reason: 'correction' }), { ok: true, delta: 100 });
  assert.deepEqual(planStockChange({ currentBase: 500, target: 450, unit: 'g', reason: 'correction' }), { ok: true, delta: -50 });
});

test('the reason must match the direction, so savings and waste stay honest', () => {
  assert.deepEqual(planStockChange({ currentBase: 500, target: 400, unit: 'g', reason: 'bought' }), { ok: false, problem: 'bought_must_increase' });
  assert.deepEqual(planStockChange({ currentBase: 500, target: 600, unit: 'g', reason: 'used_up' }), { ok: false, problem: 'use_must_decrease' });
  assert.deepEqual(planStockChange({ currentBase: 500, target: 600, unit: 'g', reason: 'thrown_away' }), { ok: false, problem: 'use_must_decrease' });
});

test('no change, negative or non-numeric amounts are rejected', () => {
  assert.deepEqual(planStockChange({ currentBase: 500, target: 0.5, unit: 'kg', reason: 'correction' }), { ok: false, problem: 'no_change' });
  assert.deepEqual(planStockChange({ currentBase: 500, target: -1, unit: 'g', reason: 'correction' }), { ok: false, problem: 'negative' });
  assert.deepEqual(planStockChange({ currentBase: 500, target: Number.NaN, unit: 'g', reason: 'correction' }), { ok: false, problem: 'not_a_number' });
});

test('the suggested reason follows the direction of the change', () => {
  assert.equal(suggestReason(500, 800), 'bought');
  assert.equal(suggestReason(500, 200), 'used_up');
});

test('quantities are shown in the most readable unit', () => {
  assert.deepEqual(bestDisplay(400, 'volume'), { value: 400, unit: 'ml' });
  assert.deepEqual(bestDisplay(1500, 'volume'), { value: 1.5, unit: 'l' });
  assert.deepEqual(bestDisplay(200, 'mass'), { value: 200, unit: 'g' });
  assert.deepEqual(bestDisplay(2250, 'mass'), { value: 2.25, unit: 'kg' });
  assert.deepEqual(bestDisplay(5, 'count'), { value: 5, unit: 'each' });
  assert.deepEqual(bestDisplay(400, 'volume', 'l'), { value: 0.4, unit: 'l' }); // the item's own unit wins
});

// --- Fridge list filters ------------------------------------------------------------------------

const items: StockItem[] = [
  { id: 'milk', name: 'Milk', dimension: 'volume', lowThreshold: 500, balance: 400, expiryDate: '2026-12-06' },
  { id: 'eggs', name: 'Eggs', dimension: 'count', lowThreshold: 2, balance: 2, expiryDate: null },
  { id: 'lettuce', name: 'Lettuce', dimension: 'count', lowThreshold: 0, balance: 1, expiryDate: '2026-12-04' },
  { id: 'cheddar', name: 'Cheddar', dimension: 'mass', lowThreshold: 100, balance: 200, expiryDate: '2026-12-23' },
  { id: 'old', name: 'Old soup', dimension: 'volume', lowThreshold: 0, balance: 300, expiryDate: '2026-11-30' },
];
const today = '2026-12-02';

test('filter counts: low uses the item limit, expiring includes expired and soon', () => {
  assert.deepEqual(inventoryCounts(items, today), { all: 5, low: 2, expiring: 2 });
});

test('low filter shows only items at or below their limit', () => {
  assert.deepEqual(filterInventory(items, 'low', today).map((i) => i.id), ['eggs', 'milk']);
});

test('expiring filter shows soonest first, expired at the top', () => {
  assert.deepEqual(filterInventory(items, 'expiring', today).map((i) => i.id), ['old', 'lettuce']);
});

test('all items: low first, then by expiry, then by name', () => {
  assert.deepEqual(filterInventory(items, 'all', today).map((i) => i.id), ['eggs', 'milk', 'old', 'lettuce', 'cheddar']);
});

test('item names are tidied; empty or too long names are refused', () => {
  assert.equal(normaliseItemName('  Greek   yogurt '), 'Greek yogurt');
  assert.equal(normaliseItemName('   '), null);
  assert.equal(normaliseItemName(''), null);
  assert.equal(normaliseItemName('a'.repeat(80)), 'a'.repeat(80));
  assert.equal(normaliseItemName('a'.repeat(81)), null);
});

test('only known shelf locations are kept', () => {
  assert.equal(parseLocation('crisper'), 'crisper');
  assert.equal(parseLocation('Crisper'), null);
  assert.equal(parseLocation(null), null);
});
