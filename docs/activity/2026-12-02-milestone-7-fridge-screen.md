# 2026-12-02 Milestone 7: fridge screen mode

## Done
- Merged PR #20 (policy drafts).
- Owner decisions: build now without the trial week; Android and iPhone; scan receipts and food photos.
- Migration `20261206010000_fridge_screen.sql`: device role, pairing codes, claim, owner unpair, heartbeat, guards so anonymous accounts can only join as a device. Security tests 34 to 38; all 38 pass on fresh-dev (rolled back), then applied.
- Anonymous sign-in turned on for fresh-dev (only that setting pushed).
- `packages/domain/src/fridge-screen.ts`: use first, running low, pending edits, night, burn-in shift, sync state. 7 tests (116 domain tests).
- App: Welcome > "Use this phone as a fridge screen" (safety notice, code entry); Settings > Fridge screens (add with a code, last seen, owner removes); the fridge screen home (design 18); Full list; front-camera scan with Receipt and Food modes. `expo-camera` and `expo-keep-awake` added (both in Expo Go).

## Decisions
- `docs/decisions/0012-fridge-screen-pairing.md`; DECISIONS.md row 30.

## Next
- Owner test: pair a second phone, edit on both, leave it on a charger for 24 hours.
- Then Apple enrolment, TestFlight, push and subscriptions.

## PRs
- #20 merged; Milestone 7 PR (this branch)
