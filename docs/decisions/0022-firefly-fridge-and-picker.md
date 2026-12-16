# 0022 Firefly-style fridge on Home, with a type and colour picker

Date: 2026-12-16. Status: accepted (owner). Updates 0020.

## Decision
- The Home fridge is drawn in the style of the Firefly welcome video for every household: pale doors with a dark
  cartoon outline, soft outlined handles, a highlight down each door, and a warm light that shows as the doors open.
- Each door swings on its own hinge. Pairs open from the middle. Freezer doors open too, so food is never covered.
- People pick their fridge type and colour in a new optional sign-up step ("Your fridge", step 4 of 5) or in
  Settings. Types: one door, two doors, side by side, freezer on top, freezer at the bottom, and two new four-door
  types (two freezer doors above, or below, two fridge doors). Colours: eight swatches, Firefly blue first.
- The photo flow from 0020 stays: it still copies magnets, and also sets type and colour, which the picker can change
  afterwards. Saving the picker never touches the magnets.
- The real fridge's handle colour is no longer drawn: Firefly handles are the same for everyone.

## Why
Owner request: the Home fridge should match the welcome video, and people should be able to make it look like
theirs.

## Notes
- Migration `20261216010000_four_door_fridges.sql` widens the allowed door styles. Until it is applied, saving a
  four-door type fails with "Could not save your fridge".
- Door layouts are a domain rule (`doorPanels`, `panelAt`, `greetingPanel`), with tests.
- Colours live in `@fresh/ui` (`fridgeArt`, `fridgeColours`).
- The AI photo reader still only knows the original five types.
- Next (separate PR, agreed with the owner): drag magnets to move them, and an editable sticky note.
