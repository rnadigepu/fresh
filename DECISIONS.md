# Decisions so far

| # | Decision | Why |
|---|---|---|
| 1 | Expo (React Native), iOS and Android | One codebase, handles builds, store submission, push and over-the-air updates |
| 2 | Supabase backend (Postgres, auth, storage, realtime) | Fastest for a data-heavy app with logins; standard SQL. Cloudflare considered, not chosen |
| 3 | Claude API for photo scan and recipes | Vision plus recipe generation. Use a cheaper model for scans and a stronger one for recipes; keep model names in config (scans: see 27) |
| 4 | Claude API key lives **server-side only** (Supabase edge function) | A key in the app can be extracted |
| 5 | Household model from day one | Selling to families; single user is a household of one |
| 6 | User confirms every scan | Scan errors erode trust and affect allergies |
| 7 | Allergies and foods to avoid are required at sign-up | Safety |
| 8 | Health conditions optional, with a not-medical-advice note | Privacy and liability |
| 9 | Push notifications only for v1 | User choice |
| 10 | Original palette (tomato, basil, butter on cream) | User chose it over oak, marble and gold |
| 11 | Main problem is food waste; loop is shop, track, cook, save | Focus; other features are secondary |
| 12 | Features go in an interactive tour, not in the main flow | Keep the core simple |
| 13 | Private GitHub repo on the user's personal account | User choice |
| 14 | Build in milestones, pausing for review after each | User choice |
| 15 | Monetisation: free tier plus subscription; prices **undecided** | Decide later |
| 16 | Fridge screen mode: old phones can become an always-on screen for non-smart fridges, as a mode of the same app, built as Milestone 7 | Removes the update-friction that makes inventory apps fail; a low-cost answer to smart-fridge screens. Not proven yet, so validate cheaply first |
| 17 | Fridge screen mode is a role chosen in Settings and paired by QR or short code; no second app | One codebase, one ledger, simpler support |
| 18 | Fridge screen mode is **free for now**; plan decided later | Owner choice. Do not build any gating for it; keep a config flag so it can be gated later |
| 19 | On the fridge screen, Scan an item opens the front camera directly for receipts and barcodes | Mounted phone's back camera faces the fridge door |
| 20 | Auth: Supabase Auth with Sign in with Apple, Google and email one-time code; behind one wrapper file (phased: see 24) | In the stack already; RLS keys off the user id; passwordless. See `docs/decisions/0002-auth.md` |
| 21 | Monorepo (pnpm workspaces) with a pure `packages/domain` for business rules | One rule set shared by app, server and fridge screen; cheap to test. See `docs/decisions/0003` |
| 22 | Stock is an append-only ledger with transactional `post_ledger` | History, undo, savings, safe concurrency. See `docs/decisions/0004` |
| 23 | Allergy safety enforced in code; unknown allergen data counts as unsafe | A wrong suggestion can hurt someone |
| 24 | Email one-time code sign-in only at first; Apple and Google later, together. Enrol in Apple Developer after Milestone 4; test on Android and Expo Go until then | Defers the Apple fee until the core loop works. See `docs/decisions/0006-email-sign-in-first.md` |
| 25 | Accounts: health data private to the person (or the owner for people without an account); owner leaving hands over to the earliest member; people without an account allowed; sign in right after Welcome | Owner choices for Milestone 1. See `docs/decisions/0007-accounts-and-household-data.md` |
| 26 | Stock: one server function per action with retry-safe ids; automatic low-stock shopping list in the database; expiry by local date; live updates | See `docs/decisions/0008-stock-actions.md` |
| 27 | Scanning: start on Claude Haiku 5.5 (move up later if needed); photos never stored; one scan function, answer checked by the domain; sample answer until the key is set | Owner choices for Milestone 3. See `docs/decisions/0009-scanning.md` |
| 28 | Recipes: start on Claude Haiku 5.5 like scans; no calories until a nutrition source is chosen; model tags never trusted alone (names, titles and steps are checked too); cook in one transaction | Owner choices for Milestone 4. See `docs/decisions/0010-recipes-and-cooking.md` |
| 29 | Milestone 5 split (savings, tour, Upgrade now; push and subscriptions after Apple enrolment); scans unlimited for now; money from receipt or AI-estimated typical prices, Australia and AUD for now | Owner choices. See `docs/decisions/0011-savings-and-plans.md` |
| 30 | Fridge screens pair by anonymous sign-in plus a 10-minute code; role `device` (stock yes; allergies, health, invites no); owner unpairs; receipts and food photos via the front camera; built without the trial week | Owner choices for Milestone 7. See `docs/decisions/0012-fridge-screen-pairing.md` |
| 31 | Bento Electric redesign of every screen; health goals private and not sent to AI; $3.99 a month and 14-day trial shown only | Owner's Stitch design and choices. See `docs/decisions/0013-bento-redesign.md` |
| 32 | Recipe pictures are free Pexels stock photos of a similar dish, found on the server by recipe title; credit shown on each photo; icons when there is no key or no match | Owner choice 2026-12-03. See `docs/decisions/0014-recipe-photos.md` |
| 33 | A dish the person searches for shows as normally made, with a red allergy warning; never used as a suggestion. Suggestions stay allergy-filtered | Owner choice 2026-12-03. See `docs/decisions/0015-searched-recipe-warning.md` |
| 34 | Home door copies the household's fridge from one photo (colour, door style, magnets). Photo never stored; small magnet cut-outs kept in private household storage. Asked once after first sign-in, skippable, retake in Settings | Owner choice 2026-12-10. Overrides 27 for magnet cut-outs only. See `docs/decisions/0020-fridge-look-magnets.md` |
| 35 | Low-stock food goes on the shopping list only when the household owner switches it on in Settings (off by default); "I've done the shop" clears ticked items; one-time swipe-to-delete tip | Owner choice 2026-12-20. Changes 26. See `docs/decisions/0026-shopping-list-low-stock-switch.md` |
| 36 | People add their own fridge magnets from a + on the Home door: food stickers, word magnets, or a photo kept only as a small cut-out in private household storage. Up to 12. The same sheet puts back hidden widgets | Owner choice 2026-12-20. See `docs/decisions/0027-custom-fridge-magnets.md` |
| 37 | Welcome, email and code screens get drifting bubbles, a Log in / Sign up pill and a panda that changes pose (owner's own drawings) as you type; every app start opens with the owner's 7 s BaoFresh video. No new packages | Owner choices 2026-12-21, 2026-12-23, 2026-12-24 and 2026-12-30. See `docs/decisions/0028-animated-sign-in.md` |
| 38 | One motion style across the whole app, a six-slide tour, and a sleeping panda when you leave the app. Built from what is already installed; fades only under Reduce Motion | Owner request 2026-12-23. See `docs/decisions/0029-app-motion.md` |
| 39 | The owner's Bao GIFs replace spinners on the longer waits: Chef Bao while recipes are found, crawling Bao while photos are read and the app loads. A still picture under Reduce Motion | Owner request 2026-12-30. See `docs/decisions/0031-bao-gifs.md` |
| 40 | The scan page uses the Home turquoise instead of the dark screen, with a white camera card | Owner request 2026-12-30: one look across the app |
| 41 | Six of the owner's 12 Bao moods mark moments in the app (yum, celebrate, sad, sleeping, curious, surprised). One moving Bao at a time, twice, then he rests. Angry is left out | Owner request 2026-12-30. See `docs/decisions/0032-bao-moods.md` |
| 42 | App icon: the owner's Bao bun face on the app's turquoise, no bubbles; the same face replaces the fridge tile in the app's header | Owner choice 2026-12-31. See `docs/decisions/0033-app-icon.md` |
| 43 | Undo on the message after food is binned, used up or removed: a linked correction puts it back, and savings skip both entries | Owner request 2026-12-31. See `docs/decisions/0034-undo-bin.md` |
| 44 | Swiped rows rest open with their choices (Used up and Bin, or Delete); a long swipe or flick does the one at the edge. No question first, Undo covers slips | Owner request 2026-12-31. See `docs/decisions/0035-fluid-swipes.md` |

## Open questions (do not guess; ask the owner)
- ~~Final app name.~~ Decided 2026-12-24: **BaoFresh**. See `docs/decisions/0030-app-name.md`. A quick name check found no US trademark for it; still open: a professional check, and other countries.
- Free-tier limits, and confirming $3.99 before purchases are switched on.
- Nutrition data source for calories (needs a licensed or open database).
- Which store or grocer partners, if any.
- Which old phones and OS versions to support for fridge screen mode (needs testing on real devices).
- Whether to ever sell or recommend a physical mount.

## Costs to be aware of
- Apple Developer Program: about 99 USD per year (verified against Apple's enrolment page earlier).
- Expo plans and Supabase Pro: check current pricing pages before committing; do not assume.
- Claude API cost per scan and per recipe should be capped and cached. Set a monthly spend limit.
