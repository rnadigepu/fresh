# Testing

| Layer | Tool | What it proves | When |
|---|---|---|---|
| Domain rules | Node test runner (`pnpm --filter @fresh/domain test`) | Ledger maths, units, allergy filter, expiry | Every PR, written first |
| Database and security | `supabase/tests/rls.test.sql` | Households are isolated, ledger append-only, no overspend, anon blocked | Every PR that touches `supabase/` |
| Server functions | Deno or Node tests with mocked AI responses | Input validation, auth checks, limits, safe error output | Every PR that touches functions |
| Screens and flows | React Native Testing Library, then Maestro end-to-end flows | Scan, confirm, cook, shop, sign-up | Milestones 3 to 5 |
| AI quality | Evaluation set in `docs/evals/` | Scan and receipt accuracy before changing a model or prompt | Before any AI change |
| Real devices | Manual checklist below | What the simulator cannot show | Before every store build |

## Rules
- **Allergy and safety tests are mandatory and grow over time.** Include nuts, shellfish, dairy, gluten and unknown-data cases. Never delete one without the owner's approval.
- Write the failing test first for bug fixes.
- Mock the AI with recorded responses so tests are fast, free and stable.
- A failing test blocks merge. Never skip or weaken a test to get green.
- Label estimates in the UI and test that labels are present.

## Manual device checklist
- Fresh install, sign up with Apple, with Google, with email code.
- Scan a receipt and a fridge photo in bad light; retake path works.
- Airplane mode: edit stock, reconnect, no duplicates.
- Two phones in one household: edits appear on both; cook on both at once does not overspend.
- Push notification arrives and opens the right screen.
- Delete account; data is gone.
- Fridge screen: pair, 24 hours on a charger, wake from sleep, revoke from the main phone.
- Large text size, screen reader on, dark room.
