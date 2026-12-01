# 0008 Stock actions, the automatic shopping list and local dates (Milestone 2)

- Status: accepted
- Date: 2026-12-02
- Deciders: owner, Claude Code

## Decisions
- **One server function per stock action.** `record_stock_change`, `add_item` and `remove_item` each run as one transaction and as the caller, so row-level security still applies. They sit beside `post_ledger`, which remains for multi-item changes such as cooking.
- **Every action carries a client-made id.** A retry (double tap, flaky network, later the offline queue) never counts twice. This is the basis for offline editing.
- **"How much is left?"** The person states what is left; the app records the difference. The reason must match the direction: Bought adds, Used up and Thrown away remove, and Correction goes either way. This keeps savings (used up) and waste (thrown away) honest. The rule is `planStockChange` in `packages/domain/src/stock.ts`.
- **Removing an item** records what was left as used up or thrown away (the person chooses), then archives the item. History stays.
- **Automatic shopping list, server side.** When an item reaches its limit (balance at or below `low_threshold`, the same rule as `isLow` in the domain), it is added to the shopping list once (unique index). Buying it back above the limit ticks that entry off. Doing this in the same transaction keeps it right when several phones, or later the fridge screen, change stock at once.
- **Expiry is counted by local calendar date.** The original `expiry.ts` compares UTC dates, which in Australia puts "today" on the wrong day until 11 am. The new `daysUntil` and `expiryStatusOn` take plain `YYYY-MM-DD` dates and the app passes the local date. `expiry.ts` is kept and documented as UTC.
- **Live updates** through Supabase Realtime on `items`, `stock_ledger` and `shopping_items`. Phones refresh within a second of a change elsewhere in the household. Realtime respects row-level security.
- **Units per item:** grams or kilograms, millilitres or litres, or a count. The item's display unit is remembered. No density guessing between weight and volume.

## Deferred (need owner decisions or later milestones)
- Calorie ring and macros on Home: need a nutrition data source.
- "Saved this month": savings screen, Milestone 5.
- Estimated shopping total and aisle sorting: need prices, which come from receipts in Milestone 3.
- Offline queue: the functions are ready for safe retries; the queue itself is not built.
- Count nouns such as "1 head" or "1 loaf": counts show as plain numbers for now.
