# 2026-12-03 Fridge: swipe to remove

## Done
- Fridge stock rows can be swiped left to remove, like the shopping list. The app first asks "used up or thrown away?", the same question as the Remove button on Update stock. Cancel slides the row back.
- Removal uses the existing `remove_item`: the rest of the stock is written to the ledger with that reason and the item is archived. No schema change.
- The question is now one shared helper (`features/stock/remove-prompt.ts`) used by both places.

## Decisions
- Asking first, not a plain delete: the reason feeds savings and waste figures.

## Checked
- Typecheck, lint, 152 tests.
- Fridge list viewed in a browser with made-up data (temporary mock, never committed).

## Not checked
- The swipe and the question on a phone. In a browser a mouse drag counts as a tap, and the question does not show on web.

## PRs
- Fridge swipe to remove (this branch)
