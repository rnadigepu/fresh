# 2026-12-05 · Bolder, larger Food Icon Pack pictures

## What was done
- Owner asked for the Food Icon Pack pictures to look bolder and larger.
- `scripts/fetch-food-icons.mjs` adds an outline (width 56 in the 2048 box) in the same colour, so the lines are thicker. Regenerated the pictures.
- `IconTile` draws pack pictures at 84% of the tile (Fluent stays at 62%), because pack drawings have a wide margin inside their box.
- Also built a private preview page comparing 7 free icon sets for the owner to choose from.
- Checks: typecheck, tests (domain 149, ui 28) and lint pass. Browser check on the fridge list with the mock.

## Decisions
- None new.

## Next
- Owner: check on the phone. The outline width (56) and size (84%) are easy to tune.

## PR
- See the PR for branch `feat/bolder-food-icons`.
