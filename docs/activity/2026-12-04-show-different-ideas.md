# 2026-12-04 · "Show different ideas" looked dead

## What was done
- Owner reported that tapping "Show different ideas" did nothing.
- The server was fine: the audit log showed a new batch of 5 recipes for every tap (4 taps within 30 seconds).
- Cause: while new ideas were being made (15 to 40 seconds), the old cards stayed on screen and the spinner was hidden, so a tap looked ignored. Repeated taps then raced, and a slower, older reply could replace a newer one.
- Fix in `apps/mobile/src/features/recipes/recipes.tsx`:
  - Asking for new ideas clears the old ones, so the "Finding recipes for your fridge…" spinner shows at once.
  - Only the latest request may update the screen.
- Checked in the browser with a mock that waits 3 seconds: the spinner shows right after the tap, then the new cards appear.

## Decisions
- None new.

## Next
- If the new ideas feel too similar, a later prompt change could send the last titles and ask for different dishes (a reviewed prompt change).

## PR
- See the PR for branch `fix/show-different-ideas`.
