# 2026-12-02 Milestone 5, part 1: savings, tour, Upgrade

## Done
- Merged PRs #16 (food icons) and #17 (rename items).
- Owner decisions: split Milestone 5; scans unlimited for now; prices later; money from general prices in Australia and AUD.
- Migration `20261204010000_prices.sql`: price per base unit on items; receipts set a real price. Security test 32. Applied to fresh-dev.
- `prices` edge function: typical-price estimates for items without a price (low-cost model, checked by the domain). Deployed.
- `packages/domain/src/savings.ts`: estimates check, month saved and wasted, weekly waste, amount text. 8 tests (110 domain tests in total).
- Screens: Savings and waste (design 14, without the loop section, owner decision), Quick tour (design 16), Upgrade (design 15, placeholder prices, no payment). Settings links to plans and the tour.

## Decisions
- `docs/decisions/0011-savings-and-plans.md`; DECISIONS.md row 29.

## Next
- Owner tests the preview.
- Apple Developer enrolment, then part 2: push notifications and real subscriptions.

## PRs
- #16, #17 merged; Milestone 5 part 1 PR (this branch)
