# 0013 Bento Electric redesign

- Status: accepted
- Date: 2026-12-03
- Deciders: owner, Claude Code

## Owner decisions
1. The whole app follows the owner's Stitch design ("Bento Electric"), with its features and flow.
2. **Cuisines stay:** a cuisine row above expiring-first recipes; sign-up keeps cuisines and adds cooking styles and flavours.
3. **Shopping:** as in the design, plus adding and swipe to delete, and **no estimated prices**.
4. **Health:** nutrition goals replace the conditions step. Private, not sent to the AI, no effect on ranking yet. Condition answers already given stay stored.
5. **Numbers:** real data only. Optional shelf location per item; no calories; real savings. Upgrade shows $3.99 a month and a 14-day trial, and takes no payment.

## Technical decisions
- One migration (`20261208010000_bento.sql`): `person_health.health_goals`, diet `no_red_meat`, `items.location`. Security test 40.
- `no_red_meat` is enforced by the domain recipe filter like the other diets. Cooking styles and flavours are sent to the AI without names (recipes prompt v2); they only steer ideas.
- Savings use the stock ledger for the year to date. Prices are asked for once per item per session, so opening Home does not repeat AI price lookups.
- Fridge Mode is the same screen on a person's phone and on a paired screen. Only the paired screen hides the rest of the app.
- Scanning uses the in-app camera (Receipt or Fridge shelf); nothing is saved before the person confirms.
- Display price and trial length are in `packages/config`, with `purchasesEnabled: false`.
- The app waits for the signed-in person's own data before choosing between sign-up and the main app.

## Not done
- Dark mode; stock photos; calories; barcode.
- A stored offline queue for Fridge Mode (edits are kept in memory, as in 0012).
