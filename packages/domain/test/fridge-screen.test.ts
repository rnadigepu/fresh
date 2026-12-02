import { test } from 'node:test';
import assert from 'node:assert/strict';
import { burnInOffset, fridgeScreenSummary, isNight, syncState, withPending, type StockItem } from '../src/index.ts';

const TODAY = '2026-12-10';
const item = (id: string, over: Partial<StockItem> = {}): StockItem => ({
  id,
  name: id,
  dimension: 'count',
  lowThreshold: 1,
  balance: 5,
  expiryDate: null,
  ...over,
});

test('use first: the in-stock item expiring soonest, expired ones included', () => {
  const s = fridgeScreenSummary(
    [
      item('Milk', { expiryDate: '2026-12-14' }),
      item('Lettuce', { expiryDate: '2026-12-12' }),
      item('Old yogurt', { expiryDate: '2026-12-08', balance: 0 }), // none left: not shown
      item('Ham', { expiryDate: '2026-12-09' }), // expired yesterday: still needs a decision
      item('Rice'), // no date
    ],
    TODAY,
  );
  assert.equal(s.useFirst?.id, 'Ham');
  assert.equal(s.useFirst?.daysLeft, -1);
});

test('use first is empty when nothing in stock has a date', () => {
  assert.equal(fridgeScreenSummary([item('Rice')], TODAY).useFirst, null);
});

test('running low: at or below the limit, emptiest first, at most four', () => {
  const s = fridgeScreenSummary(
    [
      item('Milk', { dimension: 'volume', lowThreshold: 500, balance: 400 }), // 80%
      item('Eggs', { lowThreshold: 2, balance: 0 }), // 0%
      item('Butter', { dimension: 'mass', lowThreshold: 100, balance: 50 }), // 50%
      item('Cheese', { dimension: 'mass', lowThreshold: 100, balance: 300 }), // fine
      item('Bread', { lowThreshold: 1, balance: 1 }), // 100%
      item('Jam', { lowThreshold: 1, balance: 1 }),
    ],
    TODAY,
  );
  assert.deepEqual(
    s.runningLow.map((i) => i.id),
    ['Eggs', 'Butter', 'Milk', 'Bread'],
  );
});

test('edits waiting to sync show at once, never below zero', () => {
  const items = [item('Eggs', { balance: 2 }), item('Milk', { balance: 3 })];
  const shown = withPending(items, [
    { entryId: 'a', itemId: 'Eggs', delta: -1, reason: 'used_up' },
    { entryId: 'b', itemId: 'Eggs', delta: -5, reason: 'used_up' },
    { entryId: 'c', itemId: 'Milk', delta: 2, reason: 'bought' },
  ]);
  assert.deepEqual(
    shown.map((i) => i.balance),
    [0, 5],
  );
  assert.equal(items[0]!.balance, 2); // original untouched
});

test('night is 22:00 to 06:00 by default, across midnight', () => {
  assert.equal(isNight(22), true);
  assert.equal(isNight(3), true);
  assert.equal(isNight(6), false);
  assert.equal(isNight(14), false);
  assert.equal(isNight(13, 12, 14), true); // a window within one day
});

test('burn-in offset moves every 3 minutes within ±4 px and loops', () => {
  assert.deepEqual(burnInOffset(0), { x: 0, y: 0 });
  assert.deepEqual(burnInOffset(2.9), { x: 0, y: 0 });
  assert.deepEqual(burnInOffset(3), { x: 4, y: 0 });
  assert.deepEqual(burnInOffset(27), { x: 0, y: 0 }); // 9 positions, then round again
  for (let m = 0; m < 60; m++) {
    const o = burnInOffset(m);
    assert.ok(Math.abs(o.x) <= 4 && Math.abs(o.y) <= 4);
  }
});

test('sync state: synced, syncing with edits waiting, offline when cut off or stale', () => {
  const now = 1_000_000;
  assert.equal(syncState({ connected: true, lastSyncedAt: now - 1000, now, pending: 0 }), 'synced');
  assert.equal(syncState({ connected: true, lastSyncedAt: now - 1000, now, pending: 2 }), 'syncing');
  assert.equal(syncState({ connected: false, lastSyncedAt: now - 1000, now, pending: 0 }), 'offline');
  assert.equal(syncState({ connected: true, lastSyncedAt: now - 6 * 60_000, now, pending: 0 }), 'offline');
  assert.equal(syncState({ connected: true, lastSyncedAt: null, now, pending: 0 }), 'offline');
});
