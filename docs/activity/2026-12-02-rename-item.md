# 2026-12-02 Rename items in Update stock

## Done
- Owner found that the food name could not be edited in Update stock. Added an "Edit name" button on the item card with Save and Cancel.
- Migration `20261203020000_rename_item.sql`: `rename_item` tidies the name (1 to 80 characters) and renames the item's open shopping list lines too. Runs as the caller, so only household members can rename. Applied to fresh-dev.
- `normaliseItemName` in `packages/domain` with a test; security tests 30 and 31 (rename, empty name refused, outsiders blocked). All 31 pass, rehearsed on fresh-dev in a rolled-back transaction.

## Next
- Owner checks renaming on the phone.

## PRs
- Rename item PR (this branch)
