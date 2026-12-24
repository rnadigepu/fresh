# 2026-12-23: Opening videos and motion across the app

## What was done
- The owner's two opening videos (replaced for the first start on 2026-12-24, see that log). The drawn welcome is removed.
- One motion style across the app: lists, + menu, sheets, toasts, growing bars, loading and empty states.
- Six-slide tour, opened again from + on Home, with "Try it now".
- The panda sleeps when you leave the app and wakes when you return.
- Recipes open from their title as well as the picture. Steps keep the phone awake.
- Fixed: two pages promised low food goes on the shopping list even when that setting is off.

## Decisions
- 0028 updated (videos back), 0029 added (motion).

## Checked
- Type check, lint, 39 UI tests and 205 domain tests pass.
- Web preview at phone size with mock data: both videos, + menu, Scan sheet (drag to close), shopping list (tick, swipe,
  Undo), fridge list, stock update and message, recipes, steps page, Food Rescued, the tour (swipe, bars, Next, Try it now), leaving
  and returning, the food sheet, the sticky note sheet and the running step timer. One console error, web only and not new:
  the stay-awake feature complains in a browser when Fridge Mode closes.

## Not checked
- On a real phone: smoothness, vibration, sound, the app switcher picture, the phone staying awake, Reduce Motion.
- Saving a new item, the remove-magnet sheet and the empty pages were not opened in the preview.

## Next
- Owner reviews the screenshots, then tries it on a phone.

## PRs
- https://github.com/rnadigepu/fresh/pull/74 (opening videos). https://github.com/rnadigepu/fresh/pull/77 (motion).
