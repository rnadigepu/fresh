# 0010 Recipes and cooking (Milestone 4)

- Status: accepted
- Date: 2026-12-02
- Deciders: owner, Claude Code

## Owner decisions
1. **Recipes start on the cheaper model, same approach as scans:** `claude-haiku-5-5` at low effort (`ai.recipeModel`, `ai.recipeEffort` in `packages/config`). This replaces "a stronger one for recipes" in decision 3 for now; moving up is a one-line config change.
2. **Pick a cuisine first** (owner request after testing). The Recipes tab opens with the household's favourite cuisines from sign-up (most picked first), plus "Any cuisine" and "More cuisines". Recipes are then made for that cuisine. Only names from the known list (`CUISINES` in `packages/domain`) reach the prompt; anything else means any cuisine. Each cuisine is cached separately.
3. **No calories yet.** No nutrition data source is chosen, so recipes show no kcal. "Nutrition data source" stays an open question in `DECISIONS.md`.

## Technical decisions
- **Recipes are made by the model from the fridge.** One `recipes` edge function reads the fridge and the household's safety answers on the server (never trusting the app for them) and asks for 5 recipes as structured JSON.
- **Safety is code, three times:**
  1. The prompt asks the model to avoid everything the household must avoid. Safety never depends on this.
  2. The server runs `normaliseRecipeResult` and `filterRecipes` before storing or returning anything.
  3. The app runs both again with the household's answers as they are now, so an allergy added after the ideas were made still hides a recipe.
- **The model's tags are not trusted on their own.** `filterRecipes` now also excludes a recipe when an ingredient name, the title or any step contains a word for an allergen, an avoided food, or something that breaks a diet ("cheddar" tagged allergen-free, "top with peanuts" in a step, "chicken" tagged vegetarian). Malformed tags count as unknown, which is unsafe. False alarms only hide a recipe.
- **No suggestions until everyone has answered** the allergy and foods-to-avoid questions.
- **Sent to the model:** fridge items (id, name, amount, days to expiry), allergies, foods to avoid, diets and tastes, without names. **Never sent:** names, health conditions, calorie goals, photos.
- **Cost controls:** answers cached for 6 hours per fridge-and-safety fingerprint (`recipe_batches`), ideas load only when the Recipes tab opens, a safety cap of 200 new recipe sets per household per month, token counts in `audit_log` (never food names or recipe text). Batches older than 7 days are deleted.
- **Ranking** follows WORKFLOWS.md: recipes using food that expires soonest first, then those using more of the fridge; ties by fewer to buy, then quicker.
- **Ingredients match the fridge** by the item id the model was given, falling back to the same name rules as scans. Amounts that cannot be converted ("to taste", or a cup of cheddar weighed in grams) are shown but never guessed or deducted.
- **"I cooked this" is one transaction** (`cook_recipe`): it takes what the recipe needs, never more than is there, records `cooked` with one cooking id, is retry-safe through client ids, and puts items that drop to their low level on the shopping list. Missing ingredients can be added to the shopping list.
- **Steps** have per-step timers that count from a fixed end time and vibrate when done.

## Not done yet
- Calories (needs a nutrition data source).
- Keeping the screen awake while cooking (needs `expo-keep-awake`).
- Saving favourite recipes and a cooking history screen.
