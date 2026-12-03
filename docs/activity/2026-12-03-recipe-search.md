# 2026-12-03 Search your own recipe

## Done
- Recipes: the "Expiring-first recipes" title and "Allergy-checked" badge are gone (owner request). In their place, a "Search your own recipe" box: type any dish and get up to 3 versions made from the fridge where it fits.
- Search results pass the same allergy, foods-to-avoid and diet filter as every idea (server and app). If the dish cannot be made safely, the AI is asked for the closest safe dishes, under their own names.
- Domain: `parseRecipeSearch` keeps one line of plain words, at most 60 characters (tests). Recipe prompt v3. The search text is not logged.
- Privacy draft: searched dishes are sent to the AI.

## Checked
- Typecheck, lint, 126 domain and 28 UI tests.
- Browser with made-up data (temporary mock, never committed): typing, search, "Ideas for ..." with Clear, cuisine chips reset the search.

## Not checked
- A real AI search (needs the `recipes` function redeployed after merge). On a phone.

## PRs
- Recipe search (this branch)
