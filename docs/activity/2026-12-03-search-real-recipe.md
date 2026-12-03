# 2026-12-03 Search gives the real recipe, made safe

## Done (owner request)
- Recipe prompt v5. A search now gives exactly 1 recipe: the dish as it is normally made, not limited to the fridge.
  Ingredients the household must avoid are swapped for safe ones that do the same job, and the steps changed to
  match. The swapped-out ingredient is never named. If no safe version exists, the closest safe dish, under its
  own name, with the note on screen.
- Domain `SEARCH_RESULTS` is 1. "You have" / "You need" still show, so the shopping gap is clear.
- Safety is unchanged: the recipe still goes through `filterRecipes` on the server and in the app.

## Checked
- 137 domain and 28 UI tests, typecheck.

## Not checked
- A real AI answer: needs merge and the `recipes` function redeployed. If the AI's one recipe fails the allergy
  filter, the person sees "could not find recipes" and can press "Show different ideas".
