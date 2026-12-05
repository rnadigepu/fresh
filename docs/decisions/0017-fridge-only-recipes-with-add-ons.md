# 0017 · Cuisine ideas use only the fridge, with optional add-ons

Date: 2026-12-05 · Status: accepted (owner)

## Context
Picking a cuisine gave recipes from the fridge that could still need up to 2 bought ingredients. The owner wants
recipes made from what is in the fridge, plus ideas for extras that would go with them.

## Decision
- Suggestions (not searches) use only fridge items and kitchen staples. Prompt version 7.
- Each suggestion carries 1 to 3 optional add-ons (`AddOn`: name, why, allergens, diets). They are not needed to
  cook it and never appear in the ingredients or steps.
- Safety: `filterRecipes` keeps a safe recipe and removes any add-on that is unsafe for anyone, including unknown
  allergen data and blocked words in the reason. An unsafe add-on never hides its recipe. Tested.
- A searched dish (decision 0015) is not filtered, so it never carries add-ons (`normaliseRecipeResult(..., { addOns: false })`
  on the server and in the app).
- The recipe screen lists add-ons under "Make it better · optional"; + puts one on the shopping list.
