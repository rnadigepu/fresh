import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isFullSwipe, project, rubberband, swipeEnd } from '../src/index.ts';

const W = 340;
const OPEN = 152;

test('a small slow drag goes back, a longer one stays open', () => {
  assert.equal(swipeEnd(-40, 0, W, OPEN), 'close');
  assert.equal(swipeEnd(-110, 0, W, OPEN), 'open');
});

test('a slow drag past most of the row does the last action, just short of it does not', () => {
  assert.equal(swipeEnd(-220, 0, W, OPEN), 'commit');
  assert.equal(swipeEnd(-200, 0, W, OPEN), 'open');
});

test('a quick flick does the last action, but not from a tiny movement', () => {
  assert.equal(swipeEnd(-110, -1800, W, OPEN), 'commit');
  assert.equal(swipeEnd(-30, -1800, W, OPEN), 'open');
});

test('flicking back is a change of mind, however far out the row is', () => {
  assert.equal(swipeEnd(-110, 900, W, OPEN), 'close');
  assert.notEqual(swipeEnd(-230, 900, W, OPEN), 'commit');
});

test('nothing is removed before the row has been measured', () => {
  assert.equal(isFullSwipe(-10, 0), false);
  assert.equal(swipeEnd(-10, 0, 0, OPEN), 'close');
});

test('past an edge the row follows less and less, never backwards', () => {
  const near = rubberband(20, W);
  const far = rubberband(200, W);
  assert.ok(near > 0 && near < 20);
  assert.ok(far > near && far / 200 < near / 20);
  assert.equal(rubberband(20, 0), 0);
});

test('project follows the direction of travel and is zero at rest', () => {
  assert.equal(project(0), 0);
  assert.ok(project(-1000) < -90 && project(1000) > 90);
});
