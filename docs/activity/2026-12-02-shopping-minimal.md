# 2026-12-02 Minimal shopping list

## Done
- Owner request: keep the Shopping list to one list, adding items, and a seamless swipe left to delete. Removed the filter chips, subtitle, per-line labels, card and Share button (differs from design 13). Kept tapping to tick, and "I've done the shop" with scan now or later (WORKFLOWS.md needs the receipt step). Low-stock and recipe lines still arrive by themselves.
- Rebuilt `SwipeRow`: one continuous swipe with no button. The gesture is created once, so a live list refresh no longer interrupts it. The row slides away and the gap closes; a short swipe springs back.
- If saving a delete fails, the line comes straight back. Adding an item now reports errors.
- Correction to PR #24: a removed low-stock line returns at that item's next stock change if it is still low, not only if it runs low again.

## Checked
- `pnpm check`. Swipe tried in a browser on a throwaway page (deleted): long swipe deletes, short swipe springs back.
- In the browser a drag also fired a tap (browsers send a click after a mouse drag). Not confirmed on a phone.

## Next
- Owner tests on the phone, in particular that a short swipe does not tick the line.

## PRs
- Minimal shopping list PR (this branch)
