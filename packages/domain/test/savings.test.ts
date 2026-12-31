import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  changeFromLastMonth,
  recentRescues,
  rescuedCount,
  savedBetween,
  weeklyRescued,
  amountsText,
  monthSavings,
  normalisePriceEstimates,
  shiftDate,
  weeklyWaste,
  withoutUndone,
  type PricedItem,
  type SavingsEntry,
} from '../src/index.ts';

const TODAY = '2026-12-20';

const items: PricedItem[] = [
  { id: 'milk', dimension: 'volume', unitPriceCents: 0.21, priceIsEstimate: false }, // $2.10 per litre, receipt
  { id: 'eggs', dimension: 'count', unitPriceCents: 60, priceIsEstimate: true }, // 60c each, estimate
  { id: 'cheese', dimension: 'mass', unitPriceCents: null, priceIsEstimate: true }, // no price yet
];

const e = (itemId: string, delta: number, reason: SavingsEntry['reason'], date: string, refId: string | null = null) =>
  ({ itemId, delta, reason, date, refId }) satisfies SavingsEntry;

// --- Price estimates ---------------------------------------------------------------------------------

test('price estimates become cents per base unit; per kg and per litre are divided by 1000', () => {
  const out = normalisePriceEstimates(
    {
      prices: [
        { itemId: 'milk', price: 2.1 }, // per litre
        { itemId: 'eggs', price: 0.6 }, // per item
        { itemId: 'cheese', price: 14 }, // per kg
      ],
    },
    [
      { id: 'milk', dimension: 'volume' },
      { id: 'eggs', dimension: 'count' },
      { id: 'cheese', dimension: 'mass' },
    ],
  );
  assert.deepEqual(out, [
    { itemId: 'milk', unitPriceCents: 0.21 },
    { itemId: 'eggs', unitPriceCents: 60 },
    { itemId: 'cheese', unitPriceCents: 1.4 },
  ]);
});

test('unknown items, repeats, impossible prices and junk are dropped', () => {
  const known = [{ id: 'milk', dimension: 'volume' as const }];
  const out = normalisePriceEstimates(
    {
      prices: [
        { itemId: 'someone-elses', price: 3 },
        { itemId: 'milk', price: 2 },
        { itemId: 'milk', price: 9 },
        null,
        'x',
      ],
    },
    known,
  );
  assert.deepEqual(out, [{ itemId: 'milk', unitPriceCents: 0.2 }]);
  assert.deepEqual(normalisePriceEstimates({ prices: [{ itemId: 'milk', price: 5000 }] }, known), []);
  assert.deepEqual(normalisePriceEstimates({ prices: [{ itemId: 'milk', price: -1 }] }, known), []);
  assert.deepEqual(normalisePriceEstimates(null, known), []);
});

// --- Month so far --------------------------------------------------------------------------------------

test('used up and cooked count as saved; thrown away as wasted; corrections and purchases do not count', () => {
  const entries = [
    e('milk', -1000, 'used_up', '2026-12-03'), // $2.10 saved
    e('eggs', -2, 'cooked', '2026-12-10', 'cook-1'), // $1.20 saved (estimate)
    e('eggs', -1, 'thrown_away', '2026-12-11'), // 60c wasted
    e('milk', -500, 'correction', '2026-12-12'),
    e('milk', 1000, 'bought', '2026-12-12'),
    e('milk', -1000, 'used_up', '2026-11-30'), // last month
  ];
  const m = monthSavings(entries, items, TODAY);
  assert.equal(m.saved.cents, 330);
  assert.equal(m.saved.usesEstimates, true);
  assert.deepEqual(m.saved.amounts, { mass: 0, volume: 1000, count: 2 });
  assert.equal(m.wasted.cents, 60);
});

test('items without a price count in amounts only', () => {
  const m = monthSavings([e('cheese', -200, 'used_up', '2026-12-05')], items, TODAY);
  assert.equal(m.saved.cents, 0);
  assert.equal(m.saved.unpriced, 1);
  assert.equal(m.saved.amounts.mass, 200);
});

// --- Weekly waste --------------------------------------------------------------------------------------

test('four seven-day windows ending today, oldest first, with the change against earlier weeks', () => {
  const entries = [
    e('eggs', -4, 'thrown_away', '2026-11-25'), // week 1: $2.40
    e('eggs', -4, 'thrown_away', '2026-12-02'), // week 2: $2.40
    e('eggs', -4, 'thrown_away', '2026-12-09'), // week 3: $2.40
    e('eggs', -1, 'thrown_away', '2026-12-20'), // week 4: 60c
  ];
  const w = weeklyWaste(entries, items, TODAY);
  assert.deepEqual(
    w.weeks.map((x) => [x.from, x.to, x.cents]),
    [
      ['2026-11-23', '2026-11-29', 240],
      ['2026-11-30', '2026-12-06', 240],
      ['2026-12-07', '2026-12-13', 240],
      ['2026-12-14', '2026-12-20', 60],
    ],
  );
  assert.equal(w.changePercent, -75);
});

test('no earlier waste means no change figure', () => {
  assert.equal(weeklyWaste([e('eggs', -1, 'thrown_away', TODAY)], items, TODAY).changePercent, null);
  assert.equal(weeklyWaste([], items, TODAY).changePercent, null);
});

test('dates shift across month and year ends', () => {
  assert.equal(shiftDate('2026-12-31', 1), '2027-01-01');
  assert.equal(shiftDate('2026-03-01', -1), '2026-02-28');
});

// --- Text --------------------------------------------------------------------------------------------------

test('amounts read naturally', () => {
  assert.equal(amountsText({ mass: 1200, volume: 500, count: 6 }), '1.2 kg, 500 ml and 6 items');
  assert.equal(amountsText({ mass: 0, volume: 1500, count: 0 }), '1.5 L');
  assert.equal(amountsText({ mass: 0, volume: 0, count: 1 }), '1 item');
  assert.equal(amountsText({ mass: 0, volume: 0, count: 0 }), '');
});

// --- Rescued food --------------------------------------------------------------------------------------

test('rescued: totals between dates, distinct items, and weekly value', () => {
  const entries = [
    e('milk', -1000, 'used_up', '2026-12-01'), // $2.10
    e('eggs', -1, 'cooked', '2026-12-18', 'c1'), // 60c
    e('eggs', -1, 'cooked', '2026-12-19', 'c2'), // 60c
    e('eggs', -1, 'thrown_away', '2026-12-19'),
  ];
  assert.equal(savedBetween(entries, items, '2026-12-01', '2026-12-31').cents, 330);
  assert.equal(rescuedCount(entries, '2026-12-01', '2026-12-31'), 2);
  assert.deepEqual(weeklyRescued(entries, items, TODAY), [0, 210, 0, 120]);
});

test('change from last month compares the same days, and is empty without a last month', () => {
  const entries = [
    e('eggs', -2, 'used_up', '2026-11-10'), // $1.20 by day 20
    e('eggs', -9, 'used_up', '2026-11-25'), // after day 20: not compared
    e('eggs', -3, 'used_up', '2026-12-05'), // $1.80
  ];
  assert.equal(changeFromLastMonth(entries, items, TODAY), 50);
  assert.equal(changeFromLastMonth(entries.slice(2), items, TODAY), null);
  // 31 March is compared with all of a 28-day February.
  assert.equal(
    changeFromLastMonth([e('eggs', -1, 'used_up', '2026-02-28'), e('eggs', -2, 'used_up', '2026-03-31')], items, '2026-03-31'),
    100,
  );
});

test('recent rescues: newest first, no waste, and no invented value without a price', () => {
  const r = recentRescues(
    [
      e('milk', -500, 'used_up', '2026-12-01'),
      e('cheese', -100, 'cooked', '2026-12-03', 'c1'),
      e('eggs', -1, 'thrown_away', '2026-12-04'),
      e('gone', -1, 'used_up', '2026-12-05'),
    ],
    items,
  );
  assert.deepEqual(
    r.map((x) => [x.itemId, x.cents]),
    [['cheese', null], ['milk', 105]],
  );
});

// --- Undo --------------------------------------------------------------------------------------------

test('food binned and then put back with Undo is neither wasted nor saved', () => {
  const row = (id: string, delta: number, reason: SavingsEntry['reason'], refId: string | null = null) => ({
    id,
    ...e('milk', delta, reason, TODAY, refId),
  });
  const kept = withoutUndone([
    row('undo1', 500, 'correction', 'bin1'),
    row('bin1', -500, 'thrown_away'),
    row('undo2', 200, 'correction', 'use1'),
    row('use1', -200, 'used_up'),
    row('bin2', -100, 'thrown_away'),
    row('cook1', -300, 'cooked', 'bin2'), // a link on anything but a correction is not an undo
    row('fix1', 50, 'correction'), // an ordinary correction stays
  ]);
  assert.deepEqual(
    kept.map((x) => x.id),
    ['bin2', 'cook1', 'fix1'],
  );
  const month = monthSavings(kept, items, TODAY);
  assert.equal(month.wasted.amounts.volume, 100);
  assert.equal(month.saved.amounts.volume, 300);
});
