# Build plan and suggestions for Claude Code

Work in **milestones**. After each one: open a PR, write the activity log entry, then **stop and wait for the owner's review**.

## Before Milestone 0: starter files already in this package
This package already contains tested starter code. **Do not rewrite it; review it, then build on it.**
- `packages/domain/` (units, ledger, allergy filter, expiry): 16 tests passed under Node 22 when written. Run them first.
- `supabase/migrations/20261201000000_init.sql` and `supabase/tests/rls.test.sql`: applied and tested on PostgreSQL 16 with a Supabase stub; all security tests passed, and a deliberate RLS break was caught. They have **not** been run on a real Supabase project. Run them there in Milestone 0 and fix anything that differs.
- `packages/config/`, root `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `.github/` (CI, release, Dependabot, CODEOWNERS), `.gitignore`, `.env.example`.
- Not yet written: `apps/mobile`, `packages/ui`, the edge functions, lint config, `pnpm-lock.yaml`. The CI workflows have **never run**: expect to fix them on the first PR, and pin every GitHub Action to a commit SHA.
- Read `ARCHITECTURE.md`, `SECURITY.md`, `TESTING.md`, `RELEASE.md` and `docs/decisions/` before starting.

## Milestone 0: foundation
- Create the private repo with the structure in `WORKFLOWS.md`, `CLAUDE.md`, the PR template, CI, Dependabot, branch protection notes.
- Install dependencies, run `pnpm check`, fix any problems in the included starter files, commit the lockfile.
- Replace `YOUR-GITHUB-USERNAME` in `.github/CODEOWNERS`. Turn on branch protection, secret scanning and Dependabot alerts on the repo.
- Expo app in `apps/mobile` (TypeScript) with navigation, the five-item bottom bar, theme tokens from `DESIGN.md`, fonts.
- Supabase projects (dev first), initial migration, row-level security from the start.
- Done when: app runs on a phone via Expo, CI is green, empty screens exist for all 18 (17 core plus the fridge screen, which is built in Milestone 7).

## Milestone 1: accounts and household
- Auth: **email one-time code only** for now (see `docs/decisions/0006-email-sign-in-first.md`). Apple and Google sign-in come later, together. Household and member model, invites.
- Sign-up flow (4 steps) saving diet, allergies, avoided foods, health needs, tastes. Required fields enforced.
- Account deletion.

## Milestone 2: fridge and stock
- Wire the Update stock and Inventory screens to `post_ledger` and `@fresh/domain`. Generate Supabase types and commit them.
- Low-stock thresholds and shopping list generation.
- Tests for ledger maths and unit conversion.

## Milestone 3: scanning
- Server function for fridge scan and receipt scan, structured output, confirmation screens.
- Cost controls, retention for images, error and retry states.

## Milestone 4: recipes and cooking
- Recipe candidates always go through `filterRecipes` in `@fresh/domain` before display. Suggestions filtered by every member's diet, allergies and avoided foods; ranked by expiry.
- Cook view, steps with timers, atomic deduction, calories (needs a nutrition data source: owner decision).

**After Milestone 4 is merged: remind the owner to enrol in the Apple Developer Program** (needed for Sign in with Apple, iOS builds and TestFlight). Then add Sign in with Apple and Google sign-in together, and do an iOS pass on a real iPhone before Milestone 6.

## Milestone 5: alerts, savings, monetisation
- Part 1 (owner decision 2026-12-02): savings and waste screens, tour, paywall screen with placeholder prices (no payments).
- Part 2, after Apple Developer enrolment and the app build: push notifications (low stock, expiry) and real subscriptions.

## Milestone 6: launch readiness
- Privacy policy and terms, store listings, TestFlight and internal testing, crash reporting, performance pass, accessibility pass.

## Milestone 7: fridge screen mode (after launch readiness, or earlier only if the owner says so)
Goal: an old phone mounted on a non-smart fridge door becomes a shared, always-on display for the household's stock.
- **Design reference:** `docs/design/screens/18-FridgeScreen.png` (canvas screen "Fridge screen mode").
- **Same app, new mode.** Do not create a second app. A "Fridge screen" role is chosen in Settings and changes the home screen only.
- **Pairing:** the old phone signs in by scanning a QR code or entering a short code shown on a paired phone. It joins the existing household. Allow the owner to unpair a screen from their own phone. Never put the user's password on the old phone.
- **Layout:** large clock and date, a "use first" card (nearest expiry, one-tap Used it / Threw it out), a "running low" list with big minus and plus buttons, tonight's suggested recipe, a Scan an item button, and a link to the full list. All actions write to the same ledger as everywhere else.
- **Always on:** keep the screen awake, dim automatically at night, wake on touch. Move content a few pixels every few minutes to limit OLED burn-in. Show a clear "last synced" state and keep working with queued edits when Wi-Fi drops.
- **Scan an item opens the front camera directly** (a mounted phone has its back against the fridge, so the front camera is the only usable one). One tap goes straight to a live camera view with no menu. Use `expo-camera` with the front camera, un-mirrored output, and a "Receipt" and "Barcode" toggle. Auto-capture when the receipt is steady and in frame, with a manual shutter as backup. Long receipts: allow several photos in one scan and merge them server-side. Front cameras on old phones are low resolution, have weak or no autofocus and struggle with glare, so show tips ("hold flat, about 25 cm away"), require good light, and fall back to a retake prompt when the AI reads too little. Everything still goes through the normal confirmation step. The camera is off at all other times; never record in the background and never keep the preview or images longer than the retention rule.
- **Old phone limits:** set a minimum OS version, tell users plainly which phones work, and expect old iPhones to fall outside it. Android is the easier target. Do not promise support for specific old models.
- **Safety and battery:** show a one-time notice: mount the phone outside the fridge, never inside; use a charger with a timer or battery-limit setting; old batteries left charging all day can swell. Do not claim the app makes this safe.
- **Privacy:** the screen is visible to anyone in the kitchen. Hide health conditions and calorie goals in this mode by default; show allergy warnings only as item-level notes.
- **Cheap validation first:** before building it, the owner puts an old phone on a fridge with a plain web view of the inventory for a week. Ask for the result before starting this milestone.
- Done when: a second device pairs, shows live stock from the household, edits sync both ways within a few seconds, and the screen survives 24 hours on a charger without crashing.

## Testing devices until Apple enrolment
Use Android (Expo Go, or an Android development build when a native module needs one). No iOS development builds or TestFlight until the owner has enrolled (see above).

## Suggestions
1. **Build the allergy filter first and test it hardest.** A wrong allergen suggestion is a safety problem. Write tests with real examples (nuts, shellfish, dairy) and include a "check labels" note in the UI.
2. **Ledger first, screens second.** If stock maths is right, savings and alerts follow easily.
3. **Mock the AI early.** Build screens against recorded sample responses so UI work is not blocked and tests stay cheap.
4. **Keep one config file** for app name, prices, free-tier limits, model names, thresholds.
5. **Label every calorie and saving number as an estimate.**
6. **Check the design visually.** The prototype was never rendered; compare each built screen to the canvas and note differences in the PR.
7. **Accessibility:** real buttons, labels on icon buttons, 44px targets, dynamic type, contrast.
8. **Offline tolerance:** queue stock edits when offline and sync later.
9. **Privacy:** health data and photos are sensitive; collect the minimum, encrypt in transit and at rest, allow export and deletion.
10. **Observability:** crash reporting, an audit table, and cost tracking for API calls from the first release.
11. **Do not add features from the backlog** until the loop works end to end on a real phone.
12. **Keep the fridge screen in the same codebase.** Reuse the stock ledger, realtime sync and components; only the layout and the pairing flow are new.

## Questions Claude Code should ask the owner, not decide
App name, prices, free-tier limits, nutrition data source, retention period for photos, grocery partners.
