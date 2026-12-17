# 2026-12-18 Fridge magnets and sticky note

## Done
- PR #66 (Firefly fridge, picker) and PR #67 (Fresh Splash theme) merged. Migration `four_door_fridges` applied
  to fresh-dev with the owner's OK.
- Part 2: hold and drag magnets and a new sticky note on the Home door. Domain rules `dropOnDoor`, `noteHome`,
  `tidyNote` with 8 tests. Migration for the note columns (not yet applied). Decision 0024, DESIGN.md.

## Checked (web preview, sample data)
- Hold and drag a magnet across the seam: lands wholly on the other door; fridge stays shut.
- Quick slide without holding: nothing moves. Quick tap on a magnet: fridge opens.
- Tap the note, write, save: shows on the door. Drag the note onto "Open fridge": it stops just above it.
- No button inside a button. Types clean, domain 189 and UI 38 tests pass.

## Not checked
- On a phone (touch, haptic, scrolling while holding), a fridge screen, a screen reader, saving to the real database.

## Next
- Owner review. Apply `20261218010000_fridge_note.sql` to fresh-dev (owner OK needed).

## Later the same day
- PR #69 merged after the owner OK; note migration applied to fresh-dev.
- Drag a magnet to a bin to remove it (asks first, then deletes the cut-out). Rule `droppedOn` with a test.
- Checked in the web preview: bin shows while dragging, turns red over it, confirm sheet, magnet gone after Remove.
- Owner asked for an X and a wiggle: the held magnet now wiggles and the target is an X. Checked in preview: wiggle
  runs (3 and -3 degrees), X turns red, confirm sheet, Keep it leaves the magnet in place.
- Not checked: on a phone (wiggle feel, Reduce Motion); deleting the cut-out from real storage.
