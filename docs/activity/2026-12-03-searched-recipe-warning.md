# 2026-12-03 Searched recipe: original with an allergy warning

## Done (owner decision 0015)
- A dish the person searches for is now shown as it is normally made (prompt v6), not changed and not hidden.
  The household's allergies are not sent to the AI for a search.
- Domain `searchWarning` (tests): allergens, avoided foods, diets broken, ingredients with missing allergen info.
  Never who is affected.
- App: red "Not safe for everyone in your household" box above the card and on the recipe screen; no
  "Checked for all" badge on such a dish; search footnote says it is shown as normally made.
- Suggestions (Recipes ideas, Home, tab bar, door screen) are still allergy-filtered; a searched dish is never
  added to them. The PR 36 safe-rewrite retry is removed.
- Docs: decision 0015, DECISIONS.md row 33, CLAUDE.md safety rule names the exception, WORKFLOWS.md.

## Checked
- 141 domain and 28 UI tests, typecheck.
- Browser with made-up data (temporary mock with a peanut ingredient, never committed): ideas hide the dish;
  searching it shows the warning ("Contains: Peanuts"), the recipe screen shows the full warning and no
  "Checked for all"; Home does not show it.

## Not checked
- A real AI answer and its allergen tags (needs merge and redeploy). On a phone.
- Lint locally shows 2 errors in swipe-row.tsx and savings.ts that are also on main; CI lint passes.
