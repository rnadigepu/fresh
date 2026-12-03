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

## Follow-up: make sure it is allergy free (owner request)
- If the searched recipe does not pass the allergy filter, the server asks the AI once more to rewrite it safely
  (swap every unsafe ingredient, tag allergens fully). The rewrite goes through the same filter. Only if that also
  fails does the person see "no safe recipe". Audit records `retried` (true/false).
- Cost: at most one extra AI call, only on searches that failed the filter. Wait time can roughly double then.
- Not checked: the server code with a type checker (Deno is not set up locally; running it changed package.json,
  which I reverted). Checked by reading.
