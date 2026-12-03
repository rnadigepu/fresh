# 2026-12-03 Recipe photos

## Done
- PR 28 merged (one savings tile).
- Recipe cards and the recipe page show a Pexels stock photo of a similar dish, with the photographer credit. No
  photo means the food icon, as before.
- Server: `supabase/functions/_shared/pexels.ts`, called by the `recipes` function after the allergy filter.
- Domain: `cleanRecipePhoto` and `photoQuery`, with tests (4 new).
- Key script and runbook for `PEXELS_API_KEY`. Privacy drafts updated.

## Decisions
- Free stock photos from Pexels (owner). See `docs/decisions/0014-recipe-photos.md`.

## Checked
- Typecheck, lint, 156 tests.
- In a browser at 390x844 with made-up data (temporary mock, never committed): a recipe with a sample Pexels photo shows it with the credit on the card and the recipe page; one without keeps its icon.

## Not checked
- A real Pexels search: no key yet, and the function is not redeployed. On a phone: nothing.

## Next
- Owner gets a free Pexels key and runs `node scripts/set-pexels-key.mjs`; then redeploy `recipes` after merge.

## PRs
- Recipe photos (this branch)
