# 2026-12-31: Apple-style swipes

## Done
- New swipe rows in Fridge stock (Used up, Bin) and the shopping list (Delete), as in the preview the owner approved.
- Tests for where a swipe ends up: `packages/ui/test/swipe.test.ts`.
- Tried in the web preview with sample data: small pull, short swipe, long swipe, flick, Used up, Undo, a failed save.

## Decisions
- Decision 0035 (row 44).

## Not checked
- A real phone, haptics, a screen reader and Reduce Motion.
- In the web preview, tapping another row while one is open also opens that item. The phone code stops that tap, but
  this has not been seen on a phone.

## Next
- Owner tries the swipes on a phone. The new + menu follows in its own pull request.
