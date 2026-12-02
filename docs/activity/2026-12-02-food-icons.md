# 2026-12-02 Food icons

## Done
- Owner asked for food icons. Flaticon was not used: its free licence needs a credit for every icon, and its terms do not allow bulk downloading. The owner chose Microsoft Fluent Emoji (MIT licence, one consistent style) instead.
- `scripts/fetch-food-icons.mjs` downloads 75 Flat-style food icons from Microsoft's GitHub repo into `apps/mobile/assets/food/` (with the licence) and generates `food-icons.generated.ts`.
- `packages/domain/src/food-icons.ts`: picks an icon from the food name (specific names first, whole words only), then the category, then a plate. 6 tests, including one that every icon key has a downloaded picture.
- Fridge list, Update stock and scan confirmation tiles now show the food icon on a soft category colour. This closes the placeholder-tile gap in DESIGN.md.

## Next
- Done after Milestone 4 merged: recipe cards show an icon from the recipe title or main ingredient (`recipeIconFor`). The icon rule now shares the allergy filter's whole-word matcher.

## PRs
- Food icons PR (this branch)
