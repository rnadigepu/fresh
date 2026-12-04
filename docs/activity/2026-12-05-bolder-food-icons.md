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

## Later the same day: one style only
- Owner asked to remove all coloured icons and keep one style.
- Removed every Microsoft Fluent Emoji picture. The app now uses only Food Icon Pack: 451 ingredients, 73 dishes,
  79 drinks and 121 kitchen things (724 pictures, about 1.8 MB of SVG text).
- Left out 10 brand-named drinks (Coca-Cola, Pepsi, Red Bull and others) because they may show trademarks, and 2
  drinks that duplicate ingredient pictures (red wine, white wine).
- Kitchen things are offered in the picker only. They are never matched from a food's name, so "Pot noodles" is
  never a pot.
- Each old coloured key maps to the closest pack picture (`LEGACY_ICONS`). Bread, bagel and croissant all show
  cornbread; cake and doughnut show a bundt tin; leftovers show a storage box. There is no exact bread or cake picture.
- Tests: some expectations now point at the pack picture (quiche, prosecco, oat milk, chocolate chips). None removed.
