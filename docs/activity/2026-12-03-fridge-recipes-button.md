# 2026-12-03 "Recipes with fridge items" button

## Done
- Recipes tab: after a search, the "Ideas for ..." line and its Clear chip are gone (owner request). In their place,
  a full-width "Recipes with fridge items" button with the fridge icon. It clears the search and shows ideas made
  from the fridge (any cuisine).

## Checked
- Typecheck and lint.
- Browser with made-up data (temporary mock, never committed): search "Butter chicken", button shows, tapping it
  empties the box and shows fridge recipes with "Any cuisine" selected.

## Not checked
- On a phone.

## PRs
- This branch

## Follow-up (same day, owner request)
- Search results now list "You have" (fridge items the recipe uses) and "You need" (ingredients to buy, missing or
  not enough; kitchen staples left out). Domain `haveAndNeed`, with a test.
- Owner decision: "Recipes with fridge items" opens the household's top cuisine (most picked in sign-up tastes);
  any cuisine if nobody picked one.
- Checked in the browser with made-up data: lists show full width under the title; the button selects Italian
  (the sample household's top cuisine). 137 domain and 28 UI tests, typecheck.
