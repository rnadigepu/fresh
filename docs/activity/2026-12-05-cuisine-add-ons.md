# 2026-12-05 · Fridge-only cuisine ideas with add-ons

## What was done
- Domain: `AddOn` type, `safeAddOns`, `filterRecipes` removes unsafe add-ons, `normaliseRecipeResult` cleans add-ons
  (max 3, de-duplicated) and drops them for a searched dish. 6 new tests (158 domain tests pass).
- Recipe prompt v7 (`packages/config` promptVersion.recipes 7): suggestions use only fridge items and staples, with
  1 to 3 optional add-ons; schema has `addOns`. Sample answer has two add-ons.
- App: recipe cards say "2 add-on ideas"; the recipe screen has "Make it better · optional" with a + per add-on that
  puts it on the shopping list.
- Decision: docs/decisions/0017-fridge-only-recipes-with-add-ons.md.

## Checked
- Typecheck, all tests, lint (same two older errors as main).
- Browser with sample data: a peanut add-on was hidden for the peanut-allergic member; chives went on the list.

## Not checked
- Real Claude answers with prompt v7: the edge function is not deployed yet (needs the owner's OK).

## Next
- Owner OK to deploy the `recipes` edge function, then check a few households' results.
