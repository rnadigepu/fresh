# 2026-12-02 Milestone 2: fridge and stock

## Done
- **Milestone 1 wrap-up**: sign-in by link fixed (links are now completed at the app root; Supabase logs showed codes reaching the app but never being exchanged). The owner signed in with a one-time admin link and tested; Milestone 1 merged (PR #10). EAS Update and automatic Expo Go previews per PR set up (`EXPO_TOKEN` robot token in GitHub secrets).
- **Database** (`20261202010000_stock.sql`, `20261202020000_realtime.sql`): `record_stock_change`, `add_item` and `remove_item` (one transaction each, as the caller, retry-safe ids); automatic low-stock shopping entries (once per item, ticked off on restock); live updates on items, stock and the shopping list.
- **Security tests**: 7 new blocks (23 in total): add with retry, going low once and retry-safe, restock ticks off, below zero rejected, expiry-only change, outsiders blocked from all three functions, removal records waste and keeps history. Rehearsed on `fresh-dev` in a rolled-back transaction, then applied.
- **Domain** (`packages/domain/src/stock.ts`): local-date expiry, expiry badges, units per dimension, stepper snapping, typed amounts with a decimal comma, "how much is left" to a ledger change, readable quantities, fridge filters and ordering. 17 new tests (51 in total).
- **App**:
  - Fridge (design 08), with tap-a-row-to-edit-that-item fixed.
  - Update stock (design 09), including remove.
  - Add item (new screen).
  - Shopping list (design 13), without prices.
  - First real Home (design 17), without the calorie ring or savings.
  - Live refresh. Stock data in `src/features/stock/stock.tsx`.
- **Checked**: `pnpm check` (63 tests, type-check, lint); iOS and Android bundles build; all security tests pass on real Supabase.

## Decisions
See `docs/decisions/0008-stock-actions.md`.

## Not checked
- **The signed-in screens have not been seen running.** Signing in on the web preview would need the owner's account, and creating a separate test account needs the owner's OK. The owner can test on the iPhone from the PR's QR code.
- Two phones changing stock at once was tested at the database level (serialised, retry-safe), not on two real devices.

## Next
- Owner tests on the iPhone: add items, update stock, run something low, check the shopping list. Then review the PR.
- Owner noted changes wanted in the sign-up process (to be described later); added to the backlog.

## PRs
- Milestone 2: (link added in the PR)
