# 2026-12-02 Milestone 4: recipes and cooking

## Done
- Anthropic key stored in Supabase secrets by the owner; real fridge scans confirmed working on iPhone.
- Fixed `scripts/set-anthropic-key.mjs` for folders with spaces (PR #14, merged).
- Recipe rules in `packages/domain/src/recipes.ts`: tidy the model's answer, match ingredients to the fridge, rank by expiry, quick filters, cook plan, timers.
- Stronger allergen filter: names, titles and steps are checked for allergen, avoided-food and diet words, not only the model's tags. 7 new safety tests (91 domain tests in total).
- Migration `20261203010000_recipes.sql`: `recipe_batches` cache (members read, server writes) and `cook_recipe` (one transaction, retry-safe). Security tests 27 to 29. Applied to fresh-dev.
- `recipes` edge function (Claude Haiku 5.5, low effort, structured output, server-side filtering, cache, monthly cap, sample answer without a key). Deployed to fresh-dev.
- Screens: Recipe ideas (design 10), Cook (design 11), Recipe steps with timers (design 12).

- Owner tested the preview and asked to choose a cuisine before seeing recipes: added a cuisine picker (household favourites first, any cuisine, more), cuisine sent to the server and checked against the known list. 2 new tests.

## Decisions
- Recipes on the cheaper model; no calories for now. See `docs/decisions/0010-recipes-and-cooking.md`, DECISIONS.md row 28.

## Security note
- An API key was pasted where it was visible during setup. The owner was told to revoke it and create a new one; the new key went in through the hidden prompt only.

## Next
- Owner tests recipes and cooking in the PR preview.
- After merge: enrol in the Apple Developer Program (BUILD_PLAN.md), then Sign in with Apple and Google.
- Open: nutrition data source for calories.

## PRs
- #14 key script fix
- Milestone 4 PR (this branch)
