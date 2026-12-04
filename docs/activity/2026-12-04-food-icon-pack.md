# 2026-12-04 · Food Icon Pack pictures

## What was done
- The owner asked to use Food Icon Pack and to include all of its ingredient icons.
- `scripts/fetch-food-icons.mjs` now downloads all 451 ingredient icons, pinned to one commit, and simplifies them.
  It keeps 56 Fluent Emoji for foods the pack has no icon for.
- In `packages/domain/src/food-icons.ts`:
  - Name matching covers every pack icon, with everyday names such as mince, rocket, courgette and icing sugar.
  - Older saved picture keys still work.
  - New `searchFoodIcons` for the picker.
- The picture picker has a search box. It first shows pictures that match the item's name, 60 at a time.
- Settings has a new Credits card, as the CC BY 4.0 licence requires.
- Checks: typecheck, all tests (domain 149, ui 28) and lint pass. Checked in the browser with the mock: fridge
  tiles, picker search and the credits card.

## Decisions
- Decision 0016: Food Icon Pack is the main set, Fluent fills the gaps, and credit appears in Settings.

## Next
- Owner: look at the outline-next-to-colour mix on the phone. If it clashes, the pack's dishes and drinks
  (171 more icons) could replace most of the remaining Fluent ones.
- Not checked on a real phone yet.

## PR
- See the PR for branch `feat/food-icon-pack`.
