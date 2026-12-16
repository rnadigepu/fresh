# 2026-12-16 Firefly-style fridge and fridge picker

## Done
- Home fridge redrawn in the Firefly video's style; each door swings on its own hinge with a warm glow.
- Two new four-door types (freezers on top or at the bottom): domain rules `doorPanels`, `panelAt`,
  `greetingPanel` with 5 new tests (181 pass), and migration `20261216010000_four_door_fridges.sql`.
- New "Your fridge" picker (type + 8 colours): sign-up step 4 of 5 and Settings > Change type and colour.
- Decision 0022, DESIGN.md.

## Checked (web preview, sample data)
- 4-door fridges (freezers on top, and at the bottom) draw correctly; all 4 doors swing and the glow rises.
- Picker: every type and colour previews live; Save returns Home showing the pink 4-door fridge.
- Type-check clean with the real data file; lint clean on changed files (2 errors already on main, untouched).

## Not checked
- On a phone. The sign-up step itself (needs a new account); the picker screen it uses was checked via Settings.
- Photo magnets on the new doors (the preview has no magnet pictures).
- Migration not yet applied to fresh-dev.

## Next
- Apply the migration (owner OK). PR 2: drag magnets and an editable sticky note.
