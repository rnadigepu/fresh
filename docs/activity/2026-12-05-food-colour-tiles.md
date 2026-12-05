# 2026-12-05 · Food-colour tiles

## What was done
- Owner asked for the tile behind each food picture to take the food's colour, for a more minimal look.
- `packages/domain/src/food-colours.ts`: `foodColourFor(icon)` gives each picture a colour family (red, orange,
  yellow, green, purple, pink, brown, cream, blue). Kitchen things stay neutral. Every one of the 603 food, dish
  and drink pictures has a family (tested).
- `packages/ui/src/tokens.ts`: new `foodTints` tokens, one pale tint per family. A test checks the ink outline
  meets the contrast minimum on every tint.
- `Tile` and `IconTile` use the food's tint unless a screen overrides it. Fridge and Home no longer turn
  expiring tiles amber: the "Today" and "1d left" badges show that.
- Picker, tour and welcome tiles use the food tints too. Recipe art keeps its own background.
- Checks: typecheck, tests (domain 151, ui 38) and lint pass. Browser check on the fridge list and the picker.

## Decisions
- Status colour moves fully to the badges; tiles show the food's colour.

## Next
- Owner: check on the phone. Any food in the wrong colour is a one-word fix in `food-colours.ts`.

## PR
- See the PR for branch `feat/food-colour-tiles`.

## Later: meat red, cheese yellow
- Owner asked for every meat on the red tile and every cheese on yellow.
- `MEAT_ICONS` (24: beef, pork, lamb, poultry, cured meats, game) and `CHEESE_ICONS` (37) in
  `packages/domain/src/food-colours.ts` override the other colour rules. Seafood and dishes keep their own colours.
- Test: every meat is red, every cheese is yellow, and every pack ingredient named "...cheese" is in the list.
- Branch `feat/meat-cheese-tile-colours`.
- Picker copy (owner request): title "Choose an icon", search box just "Search".

## Later: 27 tiles corrected
- Owner said tile colours still did not match the foods. Went through all 603 food, dish and drink pictures.
- `CORRECTIONS` in `food-colours.ts` moves 27 foods to the colour they look, for example apple juice yellow
  (was red from "apple"), star anise brown (was yellow from "star"), pumpkin seeds green, mussels blue,
  lasagna sheets yellow, chicken stock yellow. Keys are type-checked against the icon list.
- Test for the corrected foods and their neighbours (apple stays red, star fruit yellow, pumpkin orange).
- Meat stays red and cheese yellow, as the owner asked earlier.
- Not checked on the phone. Branch `fix/food-tile-colours`.
