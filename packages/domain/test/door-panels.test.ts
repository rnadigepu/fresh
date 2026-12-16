import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DOOR_STYLES, doorPanels, greetingPanel, panelAt } from '../src/index.ts';

test('every fridge type has doors that exactly cover the front, with no overlap', () => {
  for (const style of DOOR_STYLES) {
    const panels = doorPanels(style);
    const area = panels.reduce((a, p) => a + p.w * p.h, 0);
    assert.ok(Math.abs(area - 1) < 1e-9, `${style} covers ${area}`);
    for (const p of panels) assert.ok(p.x >= 0 && p.y >= 0 && p.x + p.w <= 1 + 1e-9 && p.y + p.h <= 1 + 1e-9, style);
  }
});

test('the four-door types have two freezer doors above or below two fridge doors', () => {
  const top = doorPanels('four_top_freezer');
  assert.equal(top.length, 4);
  assert.deepEqual(top.map((p) => p.kind), ['freezer', 'freezer', 'fridge', 'fridge']);
  const bottom = doorPanels('four_bottom_freezer');
  assert.deepEqual(bottom.map((p) => p.kind), ['fridge', 'fridge', 'freezer', 'freezer']);
  assert.ok(bottom[2]!.y > bottom[0]!.y);
});

test('doors in a pair open from the middle: left hinges left, right hinges right', () => {
  for (const style of ['french', 'side_by_side', 'four_top_freezer', 'four_bottom_freezer'] as const) {
    for (const p of doorPanels(style)) assert.equal(p.hinge, p.x === 0 ? 'left' : 'right', style);
  }
});

test('a magnet goes on the door under its centre, and points off the edge land on the last door', () => {
  const panels = doorPanels('four_top_freezer');
  assert.equal(panelAt(panels, 0.2, 0.1), 0);
  assert.equal(panelAt(panels, 0.8, 0.1), 1);
  assert.equal(panelAt(panels, 0.2, 0.9), 2);
  assert.equal(panelAt(panels, 0.8, 0.5), 3);
  assert.equal(panelAt(panels, 1, 1), 3);
});

test('the greeting is written on the left fridge door, never on a freezer', () => {
  assert.equal(greetingPanel(doorPanels('single')), 0);
  assert.equal(greetingPanel(doorPanels('top_freezer')), 1);
  assert.equal(greetingPanel(doorPanels('four_top_freezer')), 2);
  assert.equal(greetingPanel(doorPanels('four_bottom_freezer')), 0);
  assert.equal(greetingPanel(doorPanels('side_by_side')), 1);
});
