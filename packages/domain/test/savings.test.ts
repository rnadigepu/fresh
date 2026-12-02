import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  amountsText,
  loopProgress,
  monthSavings,
  normalisePriceEstimates,
  shiftDate,
  weeklyWaste,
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

// --- Loop ------------------------------------------------------------------------------------------------

test('the loop shows the first step not done this week, and counts meals by cooking', () => {
  assert.equal(loopProgress([], TODAY).current, 'shop');
  const shopped = [e('milk', 1000, 'bought', '2026-12-19')];
  assert.equal(loopProgress(shopped, TODAY).current, 'track');
  const tracked = [...shopped, e('milk', -100, 'used_up', '2026-12-19')];
  assert.equal(loopProgress(tracked, TODAY).current, 'cook');
  const cooked = [
    ...tracked,
    e('eggs', -2, 'cooked', '2026-12-20', 'cook-1'),
    e('milk', -50, 'cooked', '2026-12-20', 'cook-1'),
    e('eggs', -1, 'cooked', '2026-12-18', 'cook-2'),
  ];
  const p = loopProgress(cooked, TODAY);
  assert.equal(p.current, 'save');
  assert.equal(p.mealsCooked, 2);
  // Older than 7 days does not count.
  assert.equal(loopProgress([e('milk', 1000, 'bought', '2026-12-10')], TODAY).current, 'shop');
});

// --- Text --------------------------------------------------------------------------------------------------

test('amounts read naturally', () => {
  assert.equal(amountsText({ mass: 1200, volume: 500, count: 6 }), '1.2 kg, 500 ml and 6 items');
  assert.equal(amountsText({ mass: 0, volume: 1500, count: 0 }), '1.5 L');
  assert.equal(amountsText({ mass: 0, volume: 0, count: 1 }), '1 item');
  assert.equal(amountsText({ mass: 0, volume: 0, count: 0 }), '');
});
