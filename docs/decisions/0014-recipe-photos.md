# 0014 Recipe photos from Pexels

- Status: accepted
- Date: 2026-12-03
- Deciders: owner, Claude Code

## Context
Recipe ideas are written by the AI, so no real photo of each dish exists. The owner wants pictures on recipes so
they look appealing.

## Options
1. **Free stock photos (Pexels)**: real food photos of a similar dish. Free. Chosen.
2. AI-made picture per recipe: matches the dish, but costs per picture, is slower and needs another AI provider.
3. Paid recipe database with photos: monthly fee, and would replace or mix with the AI recipes.

## Decision
- The `recipes` function looks up one landscape Pexels photo per safe recipe, using only the title's main words
  (`photoQuery` in packages/domain), **after** the allergy filter. Any photo in the AI's answer is thrown away first.
- Photos are stored with the recipe batch, so cached answers do not search again.
- `cleanRecipePhoto` (packages/domain, tested) keeps a photo only if the picture is on `images.pexels.com` and the
  credit links to `www.pexels.com`, both over https.
- Every photo shows "Photo: name / Pexels". A missing key, slow search (4 s, in config), no match, or a photo that
  fails to load all fall back to the food icon.
- Key: `PEXELS_API_KEY` in Supabase secrets (`scripts/set-pexels-key.mjs`, `docs/runbooks/add-pexels-key.md`).

## Consequences
- The photo is a similar dish, not this exact recipe.
- Free API limits (about 200 searches an hour, 20,000 a month) are shared by all households. Past them, recipes show
  icons. Before launch: ask Pexels for higher limits, or cache photos per search words.
- Privacy drafts updated: Pexels receives recipe title words only; phones load images from Pexels.
