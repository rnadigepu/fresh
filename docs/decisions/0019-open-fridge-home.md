# 0019 Open fridge as the Home screen

Date: 2026-12-10. Status: accepted by the owner.

## Decision

Home is an animated fridge holding the household's own food.

- Home starts with the fridge shut, greeting the person by name ("Welcome back, Elena"). It stays shut until they
  tap the door or its lime "Open fridge" button; then it swings open (about 1.3 s). It shuts again when the app
  comes back from the background and from "Fridge" in the + menu (owner requests 2026-12-10; first version opened
  by itself). With Reduce Motion on, the door fades away instead of swinging.
- A full fridge (more than 12 foods, appConfig.fridgeCategories) shows each section closed, as its name and a count
  ("Dairy · 5"); tapping one opens it in place to show its food, tapping again closes it. Sections holding food that
  goes off today or tomorrow, or has expired, start open (owner request 2026-12-10).
- A short hold on a food in the Home fridge opens a sheet: "Bin it (waste)" or "Used up", then how much (all, half,
  a quarter, or one for counted food), and for the bin a final "Are you sure?". All of it takes the food off the
  fridge; part lowers the amount. Both go through the ledger as thrown away or used up (owner request 2026-12-10).
- Food is grouped by section: Dairy, Egg tray (with a count of eggs left), Meat & fish, Other, the Produce drawer,
  the door bins (Drinks, Sauces & jars) and the Freezer. Where a person said it is kept wins over its type. Soonest
  to expire first. Rules live in `packages/domain/src/fridge-layout.ts`, with tests.
- Each food has a small days-left badge: Today, 2D, 3W, EXP. Amber at 3 days or fewer, red when expired, none
  without a date.
- Food pictures get smaller as the fridge fills (52, 44, 38, 32 px; names hidden from 19 items) so a full fridge
  is a short scroll.
- The Home / Fridge / Recipes / List bar is gone from every page (owner request 2026-12-10); other pages show only +
  and a back arrow to Home. On Home, Scan (sheet: Scan fridge, Scan receipt, Scan barcode "Coming soon"),
  Shopping list and +. Scan and Shopping list show even while the fridge is shut; + only once it is open (owner requests 2026-12-10). The + menu on Home adds Fridge and Food Rescued (the savings screen, renamed in the menu and tab title).
- The + menu no longer has Receipt scan, Recipes or Steps (owner request).
- The old Home content (savings tile, Door display tile, Use first, Cook tonight) is removed from Home. Savings and
  Fridge Mode are in the + menu; Cook tonight is reachable from Recipes and the + menu's Cook.

## Why

The owner wants opening the app to feel like opening their own fridge, with what to eat first visible at a glance.

## Not in this change

A door that copies the person's real fridge (colour, style, magnets) from a photo. That is the next PR and needs a
new decision, because keeping magnet cut-outs overrides decision 27 ("photos never stored").
