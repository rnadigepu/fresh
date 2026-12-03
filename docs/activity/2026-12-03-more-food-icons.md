# 2026-12-03 More food pictures

## Done
- PR 29 merged (fridge swipe to remove).
- 33 more food pictures from the same source, Microsoft Fluent Emoji (Flat, MIT): herb, lime, custard, crab, lobster, squid, oyster, pretzel, pancakes, waffle, cupcake, doughnut, cake, pie, grain, cereal, jar, candy, popcorn, champagne, cocktail, baby bottle, burger, hot dog, taco, burrito, kebab, falafel, dumpling, sushi, curry, ramen, fries. 108 in all.
- Name rules so they are picked automatically (for example prawns, basil, muffins, flour, pickles, gin).
- Fixed: "Potatoes", "Tomatoes", "Mangoes" and "Sweet potatoes" did not get their picture (plural "-oes"); "Sweet potatoes" showed sweets.

## Checked
- Typecheck, lint, 126 domain and 28 UI tests (2 new icon tests).
- Picture picker viewed in a browser with made-up data (temporary mock, never committed).

## Not checked
- On a phone.

## Found, not changed
- The shared word matcher does not treat "-oes" as a plural. The allergy filter uses it too ("tomatoes" vs an avoided "tomato"). Needs its own change with safety tests.

## PRs
- More food icons (this branch)
