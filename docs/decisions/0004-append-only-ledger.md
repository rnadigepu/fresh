# 0004 Append-only stock ledger

- Status: accepted
- Date: 2026-11-30

## Decision
Stock changes are rows in `stock_ledger` (bought, used up, thrown away, correction, cooked, scan confirmed). Balances are derived. Rows are never updated or deleted (database triggers enforce this). Multi-row changes use `post_ledger`, which is one transaction, serialised per household, and rejects negative balances.

## Why
History, undo by correction, savings and waste figures, audit, and safe concurrent use by several phones and a fridge screen.

## Consequences
Per-batch expiry dates are not modelled yet (one expiry per item). If needed, add a batches table in a new migration. Deleting a user's data happens by cascading from the household, which is allowed.
