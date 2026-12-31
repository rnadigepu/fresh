# 0035: Swiped rows stay open, and no question first

Date: 2026-12-31. Status: accepted (owner request, after trying a preview), waiting for review of the result.

## Context
Swiping food away in Fridge stock slid the row off and then asked "used up or thrown away?" in a pop-up. The owner
compared it with an Apple-style version in a preview and asked for that to be built. Undo (0034) now covers slips.

## Decision
- A short swipe left rests open and shows the choices: **Used up** and **Bin** in Fridge stock, **Delete** on the
  shopping list. Only one row is open at a time; tapping it, touching another row or scrolling closes it.
- A long swipe (past 62% of the row) or a quick flick does the choice at the edge at once: Bin, or Delete. The colour
  fills the row and the phone ticks when letting go would do it, so there is time to turn back.
- No pop-up question for a swipe. The Undo message says what was recorded ("Whole Milk binned" / "used up").
- The row follows the finger, carries on at its speed, can be caught while moving, and gives a little at the edge. If
  saving fails, the row comes back.
- Screen readers get each choice as an action on the row.
- "Remove item from fridge" in Update stock still asks.
- It uses React Native's PanResponder with Reanimated, as the bottom sheet does, so no new library is needed. The
  sums (where a swipe ends up) are in `packages/ui/src/swipe.ts`, with tests.

## Consequences
- A long swipe always counts as waste in Food Rescued. Used up, or Undo, corrects that.
- PanResponder reads the finger on the app's JavaScript side. If swipes feel rough on an older phone, moving to
  `react-native-gesture-handler` is the next step.
