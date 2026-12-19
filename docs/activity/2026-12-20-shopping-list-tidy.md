# 2026-12-20: Shopping list tidy-up

## Done
- Low-stock food goes on the shopping list only when the household owner turns on **Add low stock to the list**
  in Settings (off by default). The yellow "Auto-added from low fridge stock" bar is gone. Migration
  `20261220010000_low_stock_switch.sql` adds the switch, changes `sync_low_stock`, and removes open automatic entries.
- "I've done the shop" removes every ticked item, whether the receipt is scanned now or later.
- Undo for removed list items (swipe or after the shop), kept until the app is fully closed.
- First-time swipe-to-delete tip: the top row slides left to show Delete, then back. Once per phone.
- Earlier the same weekend (PR 71): the fridge door loads even before its widgets column exists; that column was
  then added to fresh-dev with the owner's OK.

## Decisions
- `docs/decisions/0026-shopping-list-low-stock-switch.md` (DECISIONS row 35; changes row 26 and BRIEF step 5).

## Checked
- Type check clean; lint only shows the error already on main in swipe-row.tsx.
- Web preview with made-up data: bar gone, tip plays once and not after a reload, Settings switch turns on.
- Not checked: the database test file (needs CI), the Later / Scan buttons (pop-ups do not show on web), a phone.

## Next
- Apply the migration to fresh-dev (owner's OK), then try it on a phone.
- PR 70 and 71 still open. Then the shopping list pad, dinner vote and bin day widgets.
