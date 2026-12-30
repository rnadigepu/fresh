import test from 'node:test';
import assert from 'node:assert/strict';
import { doorPanels, eatFirst, eatFirstWhen, eatToday, readWidgets, shortNames, widgetHome, type StockItem } from '../src/index.ts';

const item = (name: string, expiryDate: string | null, balance = 1): StockItem => ({
  id: name,
  name,
  dimension: 'count',
  lowThreshold: 0,
  balance,
  expiryDate,
});

test('eat me first picks the food that goes off soonest', () => {
  const pick = eatFirst([item('Milk', '2026-12-22'), item('Spinach', '2026-12-19'), item('Cheese', '2027-01-10')], '2026-12-18');
  assert.equal(pick?.item.name, 'Spinach');
  assert.equal(pick?.days, 1);
});

test('eat me first never suggests food past its date', () => {
  const pick = eatFirst([item('Chicken', '2026-12-17'), item('Yoghurt', '2026-12-20')], '2026-12-18');
  assert.equal(pick?.item.name, 'Yoghurt');
  assert.equal(eatFirst([item('Chicken', '2026-12-10')], '2026-12-18'), null);
});

test('eat me first includes food that goes off today', () => {
  assert.equal(eatFirst([item('Bread', '2026-12-18')], '2026-12-18')?.days, 0);
});

test('eat me first skips used-up food and food with no date', () => {
  assert.equal(eatFirst([item('Eggs', '2026-12-19', 0), item('Rice', null)], '2026-12-18'), null);
});

test('eat me first breaks ties by name so it holds still', () => {
  const a = eatFirst([item('Pears', '2026-12-20'), item('Apples', '2026-12-20')], '2026-12-18');
  const b = eatFirst([item('Apples', '2026-12-20'), item('Pears', '2026-12-20')], '2026-12-18');
  assert.equal(a?.item.name, 'Apples');
  assert.equal(b?.item.name, 'Apples');
});

test('eat today lists only food in stock whose date is today, never past its date', () => {
  const items = [
    item('Spinach', '2026-12-18'),
    item('Milk', '2026-12-18'),
    item('Chicken', '2026-12-17'),
    item('Yoghurt', '2026-12-19'),
    item('Eggs', '2026-12-18', 0),
    item('Rice', null),
  ];
  assert.deepEqual(eatToday(items, '2026-12-18').map((i) => i.name), ['Milk', 'Spinach']);
  assert.deepEqual(eatToday([item('Chicken', '2026-12-17')], '2026-12-18'), []);
});

test('a short list of names stays short', () => {
  assert.equal(shortNames([]), '');
  assert.equal(shortNames(['Milk']), 'Milk');
  assert.equal(shortNames(['Milk', 'Spinach']), 'Milk and Spinach');
  assert.equal(shortNames(['Milk', 'Spinach', 'Tofu']), 'Milk and 2 more');
});

test('the days line reads naturally', () => {
  assert.equal(eatFirstWhen(0), 'Today');
  assert.equal(eatFirstWhen(1), 'Tomorrow');
  assert.equal(eatFirstWhen(4), '4 days');
});

test('saved widgets are checked: missing ones show, garbled places are dropped', () => {
  assert.deepEqual(readWidgets(null).eat, { x: null, y: null, hidden: false });
  assert.deepEqual(readWidgets({ eat: { x: 0.2, y: 0.5, hidden: true } }).eat, { x: 0.2, y: 0.5, hidden: true });
  assert.deepEqual(readWidgets({ eat: { x: 2, y: 0.5 } }).eat, { x: null, y: null, hidden: false });
  assert.deepEqual(readWidgets({ eat: { x: 0.3 } }).eat, { x: null, y: null, hidden: false });
  assert.deepEqual(readWidgets({ eat: 'yes', other: { x: 0 } }), { eat: { x: null, y: null, hidden: false } });
});

const overlaps = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) =>
  a.x < b.x + b.w - 1e-6 && a.x + a.w > b.x + 1e-6 && a.y < b.y + b.h - 1e-6 && a.y + a.h > b.y + 1e-6;

test('a widget starts clear of everything already on the door and of the button', () => {
  for (const style of ['single', 'french', 'four_bottom_freezer'] as const) {
    const panels = doorPanels(style);
    const size = { w: 0.25, h: 0.12 };
    const note = { x: 0.6, y: 0.1, w: 0.3, h: 0.15 };
    const button = { x: 0.3, y: 0.85, w: 0.4, h: 0.1 };
    const at = widgetHome(panels, size, [note], button);
    const box = { ...at, ...size };
    assert.ok(!overlaps(box, note), `${style} ${JSON.stringify(box)}`);
    assert.ok(!overlaps(box, button), `${style} ${JSON.stringify(box)}`);
    assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.w <= 1 + 1e-9 && box.y + box.h <= 1 + 1e-9);
  }
});

test('a widget on a full door still lands on the fridge', () => {
  const panels = doorPanels('single');
  const at = widgetHome(panels, { w: 0.3, h: 0.2 }, [{ x: 0, y: 0, w: 1, h: 1 }]);
  assert.ok(at.x >= 0 && at.y >= 0 && at.x + 0.3 <= 1 && at.y + 0.2 <= 1);
});
