import test from 'node:test';
import assert from 'node:assert/strict';
import { doorPanels, droppedOn, dropOnDoor, noteHome, tidyNote, DOOR_STYLES } from '../src/index.ts';

const inside = (b: { x: number; y: number; w: number; h: number }, p: { x: number; y: number; w: number; h: number }) =>
  b.x >= p.x - 1e-9 && b.y >= p.y - 1e-9 && b.x + b.w <= p.x + p.w + 1e-9 && b.y + b.h <= p.y + p.h + 1e-9;

test('a dropped magnet lands wholly on the door under its centre', () => {
  const panels = doorPanels('french');
  // Dragged across the middle seam, centre on the right door.
  const b = dropOnDoor(panels, { x: 0.45, y: 0.2, w: 0.12, h: 0.08 });
  assert.ok(inside(b, panels[1]!), JSON.stringify(b));
  assert.equal(b.w, 0.12);
  assert.equal(b.h, 0.08);
});

test('a magnet dragged off the fridge stays on it', () => {
  const panels = doorPanels('single');
  const b = dropOnDoor(panels, { x: 0.95, y: -0.3, w: 0.2, h: 0.1 });
  assert.ok(inside(b, panels[0]!), JSON.stringify(b));
});

test('a magnet taller than a freezer door sits at its top instead of spilling over', () => {
  const panels = doorPanels('top_freezer');
  const b = dropOnDoor(panels, { x: 0.3, y: 0.05, w: 0.2, h: 0.34 });
  assert.equal(b.y, 0);
  assert.equal(b.h, 0.34);
});

test('a drop that lands nowhere near moves nothing else', () => {
  const panels = doorPanels('four_bottom_freezer');
  const b = dropOnDoor(panels, { x: 0.6, y: 0.8, w: 0.1, h: 0.05 });
  assert.deepEqual(b, { x: 0.6, y: 0.8, w: 0.1, h: 0.05 });
});

test('the note starts wholly on one door, away from the greeting door when there is another', () => {
  for (const style of DOOR_STYLES) {
    const panels = doorPanels(style);
    const note = { w: 0.3, h: 0.18 };
    const at = noteHome(panels, note);
    const box = { ...at, ...note };
    assert.ok(panels.some((p) => inside(box, p)), `${style}: ${JSON.stringify(box)}`);
  }
  const french = doorPanels('french');
  const at = noteHome(french, { w: 0.3, h: 0.18 });
  assert.ok(at.x >= 0.5, 'french: on the right door, the greeting is on the left');
});

test('note text is trimmed, tidy and capped; empty means no note', () => {
  assert.equal(tidyNote('  Buy milk  ', 80), 'Buy milk');
  assert.equal(tidyNote('a\r\n\r\n\r\n\r\nb', 80), 'a\n\nb');
  assert.equal(tidyNote('   \n ', 80), null);
  assert.equal(tidyNote(42, 80), null);
  assert.equal(tidyNote('x'.repeat(100), 80)?.length, 80);
  // Emoji are not cut in half.
  assert.equal(tidyNote('🥛🥛🥛', 2), '🥛🥛');
});

test('nothing is dropped over the "Open fridge" button: it moves up just clear of it', () => {
  const panels = doorPanels('french');
  const button = { x: 0.3, y: 0.85, w: 0.4, h: 0.1 };
  const b = dropOnDoor(panels, { x: 0.15, y: 0.8, w: 0.3, h: 0.18 }, button);
  assert.ok(b.y + b.h <= button.y + 1e-9, JSON.stringify(b));
  assert.ok(inside(b, panels[0]!));
  // Beside the button is fine.
  assert.deepEqual(dropOnDoor(panels, { x: 0.02, y: 0.8, w: 0.2, h: 0.1 }, button), { x: 0.02, y: 0.8, w: 0.2, h: 0.1 });
});

test('the note never starts over the "Open fridge" button', () => {
  const button = { x: 0.3, y: 0.85, w: 0.4, h: 0.11 };
  for (const style of DOOR_STYLES) {
    const at = noteHome(doorPanels(style), { w: 0.34, h: 0.17 }, button);
    const e = 1e-6;
    const overlaps =
      at.x < button.x + button.w - e && at.x + 0.34 > button.x + e && at.y < button.y + button.h - e && at.y + 0.17 > button.y + e;
    assert.ok(!overlaps, `${style}: ${JSON.stringify(at)}`);
  }
});

test('a magnet counts as dropped on the bin when its centre is over it', () => {
  const bin = { x: 0.4, y: 0.02, w: 0.2, h: 0.1 };
  assert.equal(droppedOn({ x: 0.42, y: 0.03, w: 0.12, h: 0.06 }, bin), true);
  // Only a corner over the bin is not enough: easy to do by accident.
  assert.equal(droppedOn({ x: 0.55, y: 0.1, w: 0.12, h: 0.08 }, bin), false);
  assert.equal(droppedOn({ x: 0.1, y: 0.5, w: 0.1, h: 0.1 }, bin), false);
});
