# 2026-12-01 Milestone 0: foundation

## Done
- Moved the project out of Claude Code's session storage to `C:\Claude Projects\Fridge Inventory\fresh-package`.
- Ran the starter tests first: all 16 `packages/domain` tests pass.
- Git repo initialised; private GitHub repo `rnadigepu/fresh` created. Starter package committed unchanged as the first commit.
- `packages/ui`: design tokens from `DESIGN.md` (colours, fonts, sizes, spacing, 44px touch target) plus a contrast test. All 11 text/background pairs the design uses meet 4.5:1.
- `apps/mobile`: Expo SDK 58 with Expo Router, TypeScript strict. Five-item bottom bar (Home, Fridge, raised gold Scan, Recipes, Savings), Fraunces and DM Sans, app name read from `@fresh/config`. Empty screens for all 18 designs, each labelled with its screenshot and milestone. A dev-only list on Home links to every screen. Non-tab screens have a Back button, because full-screen modals have no back gesture on iOS.
- Lint: `eslint-config-expo` plus a rule that rejects hex colours in app code (checked with a deliberate violation).
- CI: every action pinned to a commit SHA. `gitleaks-action` moved from v2 to v3, because v2 ran on Node 20, which GitHub removed from runners in September 2026. Added an iOS and Android bundle step. CODEOWNERS set to the owner. Dependabot now leaves Expo SDK packages to the quarterly upgrade.
- Checked locally: `pnpm check` (type-check on 3 packages, 28 tests, lint) passes; `expo-doctor` 20/20; production bundles for iOS and Android build. In the browser at phone size, all 18 routes open the right screen, the Scan button opens the scan screen, Back returns, and the tabs switch.

- **Supabase dev:** linked `fresh-dev` and applied `20261201000000_init.sql` cleanly. Ran `supabase/tests/rls.test.sql` against it through the Supabase CLI, inside a transaction that rolls back: all 10 security checks pass. A deliberately failing check stops the run with an error, so a pass is real. No test data was left behind, and every table in `public` has row-level security on.

## Decisions
- Expo SDK 58 (current) with Expo Router; navigation uses a custom tab bar so Scan can be a raised button that opens a full-screen flow instead of a tab.
- ESLint pinned to 9.x: `eslint-plugin-react` (used by Expo's lint config) does not support ESLint 10 yet.
- Supabase: organisation `rnadigepu`, dev project `fresh-dev` in Sydney (`ap-southeast-2`), free plan. The owner chose and holds the database password. `supabase init` added the default local config (`supabase/config.jsonc`, no secrets).
- Expo account: `rnadigepus-team` (owner's choice). EAS project `@rnadigepus-team/fresh` created and linked in `app.config.ts`.
- Commits use the owner's GitHub no-reply email so the real address stays out of history.

## Not done yet / blocked
- **Bundle identifiers:** not set yet (needed before the first EAS build; owner to choose).
- **Not run on a real phone yet.** The visual check was in a browser at phone size; native rendering (fonts, safe areas, the raised button) still needs Expo Go on a device.
- Branch protection, secret scanning and Dependabot alerts must be turned on in the GitHub repo settings once code is pushed.

## Next
Finish the blocked items above, open the Milestone 0 PR, and stop for review.

## PRs
- Milestone 0: (link added in the PR)
