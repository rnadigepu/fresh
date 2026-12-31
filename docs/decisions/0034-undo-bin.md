# 0034: Undo after food is binned, used up or removed

Date: 2026-12-31. Status: accepted (owner request), waiting for review of the result.

## Context
The owner asked for a quick way to undo after binning or removing any item. The stock ledger is append-only
(decision 0004), and a removed item is archived, so nothing can simply be deleted or edited back.

## Decision
- The message after the change ("Whole Milk binned") carries an **Undo** button. It stays 6 seconds, or 20 with a
  screen reader on. It sits at the bottom, just above the floating buttons (owner, after seeing it at the top, where
  it covered the name and the bell). It shows after the hold-to-bin sheet, a swipe in Fridge stock, "Remove item from fridge", and an
  Update stock save where food was used up or thrown away.
- The server function `undo_stock_take` does it in one transaction: it adds a correction for the same amount, linked by
  `ref_id` to the entry it undoes, and brings a removed item back with its date, shelf and picture. Repeating it
  changes nothing.
- Savings and waste leave out both the undone entry and its correction (`withoutUndone` in `packages/domain`).
- Only food used up or thrown away can be undone. Cooking and buying cannot.

## Consequences
- Once the message has gone, there is no Undo; the amount can still be corrected in Update stock.
- An Update stock save that also changes the expiry date has no Undo, because undo does not restore dates.
- The fridge screen's own quick "used" buttons have no Undo yet.
- The migration must be applied before the app update is published, or Undo fails with a message.
