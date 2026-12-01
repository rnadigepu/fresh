# @fresh/domain

Pure TypeScript business rules. **No React, no Expo, no Supabase, no network, no clock access** (pass `now` in).

| File | Responsibility |
|---|---|
| `units.ts` | Unit conversion in base units (g, ml, each); refuses cross-dimension conversion |
| `ledger.ts` | Balances, low-stock detection, all-or-nothing cook planning |
| `allergens.ts` | Recipe safety filter; unknown allergen data is treated as unsafe |
| `expiry.ts` | Days left and status (UTC; prefer the local-date versions in `stock.ts`) |
| `profile.ts` | Sign-up rules: required safety answers, invite codes, onboarding step |
| `stock.ts` | Fridge rules: local-date expiry, units per item, stepper, "how much is left" to a ledger change, fridge filters |

Run tests: `pnpm --filter @fresh/domain test` (uses Node's built-in test runner; Node 22.6 or newer). 16 tests passed when this package was written.

When you add a rule: write the failing test first, make it pass, keep it pure. The app and the server functions both import this package, so a rule fixed here is fixed everywhere.
