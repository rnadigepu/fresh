import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CATEGORIES,
  defaultShelfLifeDays,
  matchExistingItem,
  normaliseScanResult,
  planScanLine,
  scanSummary,
} from '../src/index.ts';

const sample = JSON.parse(readFileSync(new URL('./fixtures/receipt-sample.json', import.meta.url), 'utf8'));

test('a messy model answer becomes clean lines; junk is dropped', () => {
  const r = normaliseScanResult(sample);
  assert.deepEqual(
    r.lines.map((l) => l.name),
    ['Milk 1L', 'Eggs x12', 'lettuce', 'Cheddar 200g', 'Greek yogurt', 'Bread', 'Plastic bag'],
  );
  assert.equal(r.store, 'Corner Market');
  assert.equal(r.totalCents, 2200);
});

test('anything not an object, or without a name, is dropped', () => {
  assert.deepEqual(normaliseScanResult({ items: ['x', null, 3, { name: '   ' }] }).lines, []);
  assert.deepEqual(normaliseScanResult(null).lines, []);
  assert.deepEqual(normaliseScanResult({ items: 'nope' }).lines, []);
});

test('uncertain or incomplete lines are flagged for a check', () => {
  const r = normaliseScanResult(sample);
  const yogurt = r.lines.find((l) => l.name === 'Greek yogurt')!;
  assert.equal(yogurt.needsCheck, true); // low confidence, no quantity, no unit
  assert.equal(yogurt.quantity, 1);
  assert.equal(yogurt.unit, 'each');
  const milk = r.lines.find((l) => l.name === 'Milk 1L')!;
  assert.equal(milk.needsCheck, false);
});

test('impossible values are corrected and flagged', () => {
  const bag = normaliseScanResult(sample).lines.find((l) => l.name === 'Plastic bag')!;
  assert.equal(bag.unit, 'each'); // "lbs" is not a fridge unit here
  assert.equal(bag.quantity, 1); // negative quantity replaced
  assert.equal(bag.category, 'other'); // unknown category
  assert.equal(bag.confidence, 1); // clamped
  assert.equal(bag.priceCents, null); // negative price dropped
  assert.equal(bag.expiresInDays, null); // absurd expiry dropped
  assert.equal(bag.needsCheck, true);
});

test('prices become whole cents', () => {
  const r = normaliseScanResult(sample);
  assert.equal(r.lines.find((l) => l.name === 'Milk 1L')!.priceCents, 210);
  assert.equal(r.lines.find((l) => l.name === 'Cheddar 200g')!.priceCents, 520);
});

test('expiry falls back to an estimate by type when the model gives none', () => {
  const r = normaliseScanResult(sample);
  const lettuce = r.lines.find((l) => l.name === 'lettuce')!;
  assert.equal(lettuce.expiresInDays, defaultShelfLifeDays('produce'));
  assert.equal(lettuce.expiryIsEstimate, true);
  const eggs = r.lines.find((l) => l.name === 'Eggs x12')!;
  assert.equal(eggs.expiresInDays, 21);
  assert.equal(eggs.expiryIsEstimate, false);
});

test('shelf life estimates exist for every category; pantry has none', () => {
  for (const c of CATEGORIES) assert.ok(defaultShelfLifeDays(c) === null || defaultShelfLifeDays(c)! > 0);
  assert.equal(defaultShelfLifeDays('pantry'), null);
});

test('at most 60 lines are kept from one scan', () => {
  const many = { items: Array.from({ length: 80 }, (_, i) => ({ name: `Item ${i}`, quantity: 1, unit: 'each', confidence: 1 })) };
  assert.equal(normaliseScanResult(many).lines.length, 60);
});

// --- Matching scanned lines to what is already in the fridge ------------------------------------

const fridge = [
  { id: 'milk', name: 'Milk', dimension: 'volume' as const },
  { id: 'eggs', name: 'Free range eggs', dimension: 'count' as const },
  { id: 'cheddar', name: 'Cheddar', dimension: 'mass' as const },
  { id: 'tomatoes', name: 'Tomatoes', dimension: 'count' as const },
];

test('sizes and counts printed on receipts are ignored when matching', () => {
  assert.equal(matchExistingItem('Milk 1L', fridge)?.id, 'milk');
  assert.equal(matchExistingItem('Cheddar 200g', fridge)?.id, 'cheddar');
  assert.equal(matchExistingItem('MILK', fridge)?.id, 'milk');
});

test('singular and plural match', () => {
  assert.equal(matchExistingItem('Tomato', fridge)?.id, 'tomatoes');
});

test('different foods do not match, even if they share a word', () => {
  assert.equal(matchExistingItem('Eggs x12', fridge), null); // "free range eggs" is a different name
  assert.equal(matchExistingItem('Almond milk', fridge), null);
  assert.equal(matchExistingItem('Bread', fridge), null);
});

// --- Turning a confirmed line into a stock change -----------------------------------------------

test('a matching item with a compatible unit is restocked in its base unit', () => {
  const [milkLine] = normaliseScanResult({ items: [{ name: 'Milk 1L', quantity: 1, unit: 'l', confidence: 1 }] }).lines;
  assert.deepEqual(planScanLine(milkLine!, fridge[0]!), { kind: 'restock', itemId: 'milk', deltaBase: 1000 });
});

test('a unit that cannot convert to the matched item makes a new item instead', () => {
  const [line] = normaliseScanResult({ items: [{ name: 'Milk', quantity: 2, unit: 'each', confidence: 1 }] }).lines;
  assert.deepEqual(planScanLine(line!, fridge[0]!), {
    kind: 'new',
    dimension: 'count',
    displayUnit: 'each',
    quantityBase: 2,
  });
});

test('no match makes a new item in the scanned unit', () => {
  const [line] = normaliseScanResult({ items: [{ name: 'Butter', quantity: 0.25, unit: 'kg', confidence: 1 }] }).lines;
  assert.deepEqual(planScanLine(line!, null), { kind: 'new', dimension: 'mass', displayUnit: 'kg', quantityBase: 250 });
});

test('summary counts lines and names the ones that need a check', () => {
  const s = scanSummary(normaliseScanResult(sample).lines);
  assert.equal(s.count, 7);
  assert.deepEqual(s.needsCheck, ['Greek yogurt', 'Plastic bag']);
});
