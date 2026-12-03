# 2026-12-03 Fix: recipe search ignored the dish

## What went wrong
- After deploy, searches reached the server, but the AI returned 5 general fridge recipes instead of the dish
  (prompt v3 only had the search as one line in the middle, and rule 1 still said "suggest 5").

## Done
- Prompt v4: a search is the whole task. "Make 3 versions of exactly that dish, with its name in every title",
  and the search line is now the last line of the request. Config `promptVersion.recipes: 4` (old cached answers
  are not reused).
- Domain: `recipeMatchesSearch` and `searchResults` (tests). After the allergy filter, a search keeps only ideas
  named after the dish, at most 3. If none is, the closest safe ideas show with a line saying so.
- Server and app both apply it. Audit now records `searched` and `matched` (true/false only, never the text).

## Checked
- Typecheck, lint, 136 domain and 28 UI tests.
- Browser with made-up data (temporary mock, never committed): "chicken" shows only the chicken dish;
  "pizza" shows the closest ideas with the note.

## Not checked
- A real AI search: needs the `recipes` function redeployed after merge, and the app update on the phone.

## Next
- Merge, redeploy `recipes`, search on the phone, then check `audit_log` for `matched: true`.
