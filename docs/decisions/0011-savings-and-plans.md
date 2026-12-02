# 0011 Savings, prices and plans (Milestone 5, part 1)

- Status: accepted
- Date: 2026-12-02
- Deciders: owner, Claude Code

## Owner decisions
1. **Milestone 5 is split.** Part 1 (now, testable in Expo Go): Savings and waste, the quick tour, the Upgrade screen with placeholder prices. Part 2 (after Apple Developer enrolment and the app's own build): push notifications and real store subscriptions.
2. **Scans are unlimited on the free tier for now** (`limits.freeScansPerMonth: null`). Prices and free-tier limits will be decided later. The Upgrade screen shows `[YOUR PRICE]` and takes no payment.
3. **Money uses general item prices**, counted alongside amounts. Where no receipt price exists, the low-cost model estimates a typical supermarket price. **Australia and AUD for now**; more countries later (`money` in `packages/config`).

## Technical decisions
- **Prices are stored per base unit** (`items.unit_price_cents`: cents per g, per ml or per item) with `price_is_estimate`. A receipt line sets a real price in `confirm_scan`. The `prices` edge function fills only items with no price, and never overwrites a receipt price.
- **The model prices per kg, per litre or per item.** `normalisePriceEstimates` drops unknown items, repeats and implausible numbers before anything is stored. Only item names are sent to it: nothing about people.
- **When estimates run:** after adding an item or confirming a scan (in the background), and once per visit to Savings. Without the Anthropic key nothing is estimated, and savings show amounts only. Safety cap: 300 requests per household per month.
- **What counts** (WORKFLOWS.md reason codes): used up and cooked = saved; thrown away = wasted; corrections and purchases count for neither. Removed items still count. Every money figure says it is an estimate.
- **Weekly waste** uses four seven-day windows ending today. The change compares the latest week with the average of the earlier three.
- **The loop** shows the first step not done in the last 7 days: shop (bought or scanned), track (used, thrown away or corrected), cook (a recipe cooked). All done shows Save.
- New colour tokens `forest` and `forestRaised` for the Upgrade screen, with contrast tests.

## Not done yet (part 2)
- Push notifications for low stock and expiry.
- Real subscriptions (store purchase, restore, trial).
- A separate in-app alerts list: for now Home shows "use before it spoils", Fridge shows the low-stock banner, and Savings shows "Use soon".
