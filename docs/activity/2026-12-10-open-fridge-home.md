# 2026-12-10 Open fridge Home

## Done
- New Home: animated fridge with the household's food by section, days-left badges, egg tray count. See decision
  0019.
- Domain: `fridgeLayout`, `fridgeSectionOf`, `fridgeBadge`, `eggCount`, `fridgeTileSize`, with 6 tests
  (domain: 165 pass).
- Home bar: Scan (sheet with fridge, receipt, barcode "Coming soon"), Shopping list, +. Hidden until the door opens.
- + menu: removed Receipt scan, Recipes and Steps; added Fridge and Food Rescued (savings screen) on Home.
- Barcode scan added to the backlog with the open product-database question.
- Checked in the web preview with sample data (not committed): layout with 6 and 26 items, door timing, Scan sheet,
  + menu, navigation.

## Decisions
- 0019 Open fridge as the Home screen.
- Owner choices: every app open; shelf per category plus egg tray, leftovers (later), door bins, freezer; badges
  coloured by days left; split into PRs.

## Next
- PR 2: fridge photo after first sign-in (skippable, retake in Settings); AI reads fridge colour, door style and
  magnets; magnet cut-outs kept in private shared storage (needs a decision that overrides rule 27 and a privacy
  policy line); migration and a new server function (deploy needs the owner's OK).
- PR 3: Leftovers category.
- Not checked: smoothness on a real iPhone.

## PRs
- Opening video: https://github.com/rnadigepu/fresh/pull/52 (open)
