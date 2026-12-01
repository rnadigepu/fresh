import test from 'node:test';
import assert from 'node:assert/strict';
import { daysLeft, expiryStatus } from '../src/index.ts';

const now = new Date('2026-11-30T10:00:00Z');

test('days left and status', () => {
  assert.equal(daysLeft('2026-12-02', now), 2);
  assert.equal(expiryStatus('2026-12-02', now), 'soon');
  assert.equal(expiryStatus('2026-11-30', now), 'today');
  assert.equal(expiryStatus('2026-11-28', now), 'expired');
  assert.equal(expiryStatus('2026-12-30', now), 'ok');
  assert.equal(expiryStatus(null, now), 'none');
});
