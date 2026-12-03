# 0015 A searched dish shows as normally made, with an allergy warning

- Status: accepted
- Date: 2026-12-03
- Deciders: owner, Claude Code

## Context
The safety rule says allergies and avoided foods must never appear in suggestions. When a person types a dish
("butter chicken"), the owner wants the real recipe, not a changed one, and a clear warning when it is not safe
for someone in the household.

## Options
1. Original recipe, warning, and a "Make it allergy-free" button.
2. **Original recipe with a warning only.** Chosen by the owner.
3. Keep searches safe-only (swap unsafe ingredients).

## Decision
- Scope: ONLY a dish the person searched for. Suggestions the app makes (Recipes ideas, Home "Cook tonight",
  the tab bar, the door screen) still go through `filterRecipes`, on the server and in the app.
- The `recipes` function returns the searched dish as it is normally made (prompt v6) and does not filter it.
  The household's allergies are not sent to the AI for a search.
- The app works out `searchWarning` (packages/domain, tested) from the household's answers as they are now, and
  shows a red "Not safe for everyone in your household" box above the card and on the recipe screen: allergens,
  avoided foods, diets it breaks, and ingredients with missing allergen information. It never says who is affected.
- The recipe screen does not show "Checked for all" for a dish with a warning.
- A searched dish is never added to the safe suggestions list, so Home and the door screen cannot show it.

## Consequences
- An unsafe dish can be on screen, always with the warning. The warning depends on the AI's allergen tags plus
  the same word checks as the filter; missing tags are shown as "allergen information missing".
- `CLAUDE.md`'s safety rule now names this exception.
- Audit logs `unsafe: true/false` for searches, never the dish or the allergens.
