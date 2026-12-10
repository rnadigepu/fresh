import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eggCount, fridgeBadge, fridgeLayout, fridgeSectionOf, fridgeTileSize, type FridgeItem } from '../src/index.ts';

const item = (o: Partial<FridgeItem> & { name: string }): FridgeItem => ({
  id: o.name,
  category: null,
  location: null,
  dimension: 'count',
  balance: 1,
  expiryDate: null,
  ...o,
});
const today = '2026-12-10';

test('each food goes to the section it belongs in', () => {
  const cases: [FridgeItem, string][] = [
    [item({ name: 'Milk', category: 'dairy' }), 'dairy'],
    [item({ name: 'Free range eggs', category: 'dairy' }), 'eggs'],
    [item({ name: 'Chicken thighs', category: 'meat' }), 'meat'],
    [item({ name: 'Carrots', category: 'produce' }), 'produce'],
    [item({ name: 'Orange juice', category: 'drinks' }), 'drinks'],
    [item({ name: 'Ketchup', category: 'pantry' }), 'sauces'],
    [item({ name: 'Soy sauce', category: 'pantry' }), 'sauces'],
    [item({ name: 'Frozen peas', category: 'frozen' }), 'freezer'],
    [item({ name: 'Sourdough bread', category: 'bakery' }), 'other'],
    [item({ name: 'Mystery tub', category: null }), 'other'],
  ];
  for (const [i, s] of cases) assert.equal(fridgeSectionOf(i), s, i.name);
});

test('where a person keeps it wins over its type', () => {
  assert.equal(fridgeSectionOf(item({ name: 'Milk', category: 'dairy', location: 'door_rack' })), 'sauces');
  assert.equal(fridgeSectionOf(item({ name: 'Cola', category: 'drinks', location: 'door_rack' })), 'drinks');
  assert.equal(fridgeSectionOf(item({ name: 'Bread', category: 'bakery', location: 'freezer' })), 'freezer');
  assert.equal(fridgeSectionOf(item({ name: 'Herbs', category: 'other', location: 'crisper' })), 'produce');
  assert.equal(fridgeSectionOf(item({ name: 'Salami', category: 'other', location: 'meat_drawer' })), 'meat');
});

test('sections come in drawing order, soonest first, empty ones and used-up food left out', () => {
  const layout = fridgeLayout(
    [
      item({ name: 'Yogurt', category: 'dairy', expiryDate: '2026-12-15' }),
      item({ name: 'Cream', category: 'dairy', expiryDate: '2026-12-11' }),
      item({ name: 'Butter', category: 'dairy' }),
      item({ name: 'Peas', category: 'frozen' }),
      item({ name: 'Carrots', category: 'produce', balance: 0 }),
      item({ name: 'Apples', category: 'produce', expiryDate: '2026-12-20' }),
    ],
    today,
  );
  assert.deepEqual(
    layout.map((s) => [s.section, s.items.map((i) => i.name)]),
    [
      ['dairy', ['Cream', 'Yogurt', 'Butter']],
      ['produce', ['Apples']],
      ['freezer', ['Peas']],
    ],
  );
});

test('the badge shows days left, coloured by how close it is', () => {
  assert.equal(fridgeBadge(null, today, 3), null);
  assert.deepEqual(fridgeBadge('2026-12-09', today, 3), { text: 'Expired', tone: 'expired' });
  assert.deepEqual(fridgeBadge('2026-12-10', today, 3), { text: 'Today', tone: 'soon' });
  assert.deepEqual(fridgeBadge('2026-12-13', today, 3), { text: '3d', tone: 'soon' });
  assert.deepEqual(fridgeBadge('2026-12-14', today, 3), { text: '4d', tone: 'ok' });
  assert.deepEqual(fridgeBadge('2027-01-07', today, 3), { text: '4w', tone: 'ok' });
});

test('the egg tray counts eggs kept by the piece', () => {
  assert.equal(eggCount([item({ name: 'Milk', category: 'dairy' })]), null);
  assert.equal(eggCount([item({ name: 'Eggs', category: 'dairy', balance: 6 }), item({ name: 'Duck eggs', category: 'dairy', balance: 2 })]), 8);
  assert.equal(eggCount([item({ name: 'Eggs', category: 'dairy', dimension: 'mass', balance: 300 })]), null);
});

test('food gets smaller as the fridge fills, and names go when tiles get small', () => {
  assert.deepEqual(fridgeTileSize(0), { tile: 52, names: true });
  assert.deepEqual(fridgeTileSize(8), { tile: 52, names: true });
  assert.deepEqual(fridgeTileSize(9), { tile: 44, names: true });
  assert.deepEqual(fridgeTileSize(19), { tile: 38, names: false });
  assert.deepEqual(fridgeTileSize(60), { tile: 32, names: false });
  for (let n = 1; n < 80; n++) assert.ok(fridgeTileSize(n).tile <= fridgeTileSize(n - 1).tile, `never grows at ${n}`);
});
