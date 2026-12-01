# Guide: from this folder to the app stores

Written for the owner. Follow in order. Costs and store rules change; check each linked page before paying.

## Phase 0: accounts (one afternoon)
| Account | Why | Notes |
|---|---|---|
| GitHub (personal) | Private repo, CI | Free. Turn on two-factor sign-in |
| Apple Developer Program | iOS builds, TestFlight, App Store, Sign in with Apple | About 99 USD per year (verified earlier). **Enrol once Milestone 4 is merged** (decision 0006); approval can take days. Until then, test on Android and Expo Go |
| Google Play Console | Android release | One-time registration fee (check the current amount). New personal accounts may need a closed test period before production: check Google's current rules |
| Supabase | Backend | Create **three** projects later: dev, staging, production. Free tier is fine for dev |
| Expo (EAS) | Cloud builds and updates | Free tier to start; check current plans before launch |
| Anthropic API | Scan and recipe AI | Create a key and set a **monthly spend limit in the console** before anything else |
| Google Cloud | Google sign-in client ids | Needed in Milestone 1 |
| Sentry (or similar) | Crash reports | Free tier to start |
Keep every password in a password manager. Never paste keys into chat or into git.

## Phase 1: your computer (one hour)
1. Install **Node 22**, **Git**, and **GitHub CLI** (`gh auth login` to sign in).
2. Run `corepack enable` (gives you pnpm).
3. Install **Claude Code on desktop** and sign in.
4. On your phone, install **Expo Go** (for quick looks). Note: Google sign-in and push need a *development build*, which Claude Code will set up with EAS.
5. iPhone builds can be made in Expo's cloud, so you do not need a Mac to ship. A Mac with Xcode only helps for the iOS simulator.
6. (Optional) Android Studio for the Android emulator.

## Phase 2: open the project (15 minutes)
1. Unzip `fresh-package.zip` into a folder, for example `fresh-app`.
2. Open that folder in Claude Code.
3. Paste this first message:

> Read START_HERE.md, GUIDE_START_TO_FINISH.md, BRIEF.md, DESIGN.md, DECISIONS.md, WORKFLOWS.md, BUILD_PLAN.md, ARCHITECTURE.md, SECURITY.md, TESTING.md, RELEASE.md, CLAUDE.md and the files in docs/decisions. Then run the existing tests (`packages/domain` and `supabase/tests`) and tell me what passes and what fails. Ask me any questions you have. After that do Milestone 0 only: create the private GitHub repo on my personal account, install dependencies, make CI pass, set up the Expo app in apps/mobile, open a PR, write the activity log entry, and stop for my review.

4. Answer its questions. It will ask about the app name, the Supabase projects and similar. **Decisions you have not made yet should stay open**: say "not decided".

## Phase 3: the milestone loop (repeat for each milestone)
1. Claude Code works on a branch and opens a PR.
2. **You review**: read the PR description; open the preview or run the app on your phone; compare against `docs/design/screens/`.
3. Check the PR template boxes honestly. CI must be green.
4. Reply with changes, or merge (squash).
5. Say: "Milestone N is merged. Start Milestone N+1 only."

## Milestones and what you should check
| # | What gets built | Your review check |
|---|---|---|
| 0 | Repo, CI, Expo app shell, theme, database projects | App opens on your phone; CI green; tests green |
| 1 | Sign-in, household, 4-step setup | Sign up with an email code (Apple and Google come after Milestone 4); allergies cannot be skipped; delete account works |
| 2 | Fridge, stock edit, ledger, shopping list | Add, edit, cook-style deduction; two phones agree |
| 3 | Fridge and receipt scan | Real receipt works; every scan is confirmed before saving; cost limit visible |
| 4 | Recipes and cooking | **Try a nut allergy and a "no mushrooms" profile: unsafe recipes never appear** |
| 5 | Notifications, savings, tour, paywall | Low-stock push arrives; prices still placeholders until you decide |
| 6 | Launch readiness | Privacy policy, store listings, TestFlight and Play internal test |
| 7 | Fridge screen mode | Old phone pairs, runs 24 hours, scan opens the front camera |

## Phase 4: before real users
1. Design the missing screens (see `DESIGN.md`): sign-in, settings, permission, empty and error states. Do this before Milestone 1 builds sign-in.
2. Write the privacy policy and terms with legal review (health data and photos are sensitive).
3. Decide: final app name, prices and free limits, nutrition data source, photo retention.
4. Restore-test a backup (`docs/runbooks/restore-backup.md`).
5. Run the manual device checklist in `TESTING.md`.
6. Beta with 50 to 100 households (TestFlight and Play internal or closed testing). Measure: scans per week, recipes cooked, households still active after 4 weeks, and willingness to pay.
7. Go or no-go: for example 5% of active households willing to pay within 60 days. Decide the number **before** the beta.

## Phase 5: launch and keep it alive
1. Tag `v1.0.0`; approve the store submission; use staged rollout.
2. Watch crash reports, AI spend and support email daily for the first two weeks.
3. Every quarter: upgrade Expo (`docs/runbooks/upgrade-expo.md`), review Dependabot, review costs, re-run the AI evaluation set.
4. Every change: PR, tests, activity log entry. Every big choice: a decision record.

## If something goes wrong
- Claude Code is stuck or going in circles: stop it, tell it what you see, ask it to explain its plan before continuing.
- A secret was pasted anywhere: follow `docs/runbooks/rotate-secrets.md` immediately.
- A user reports an unsafe recipe: switch the feature off with its flag, follow `docs/runbooks/incident-response.md`, and add a permanent test.
- You are unsure about a legal or financial choice: get a professional; this package is not legal or financial advice.

## What was and was not verified when this package was made
- Verified: the `packages/domain` tests (16 passing) and the database security tests on a local PostgreSQL 16 (passing, and a deliberately broken policy was caught).
- Not verified: anything on a real Supabase project, the GitHub Actions workflows, the Expo app (not written yet), app store rules and prices (check current pages), real-device behaviour.
