# Workflows

Four groups: development, product flows, data and alert flows, store launch.

---
## A. Development workflow

**Repo:** one private GitHub repo on the owner's personal account.
```
apps/mobile/       Expo mobile app (screens and UI only)
packages/domain/   pure business rules (ledger, units, allergy filter, expiry)  [included, tested]
packages/config/   names, limits, prices, model names, flags                     [included]
packages/ui/       shared components and tokens
supabase/          migrations, functions, tests                                  [schema + tests included]
docs/              activity/, decisions/, runbooks/, evals/, design/, backlog.md
.github/           workflows/ (ci, release), dependabot.yml, CODEOWNERS, pull_request_template.md
CLAUDE.md          rules for Claude Code
ARCHITECTURE.md, SECURITY.md, TESTING.md, RELEASE.md   see each file
```

**Branching (trunk-based)**
- `main` is always releasable and protected. Changes arrive only by pull request, squash-merged.
- Short-lived branches: `feat/...`, `fix/...`, `chore/...`.
- Tag releases `v1.0.0` etc. Store builds come from tags.

**Commits**
- Format: `feat: ...`, `fix: ...`, `chore: ...`, `docs: ...`. One task per commit.
- Every commit made by Claude Code ends with the attribution lines in `CLAUDE.md`.

**Pull requests**
- One PR per change, using `.github/pull_request_template.md`.
- Milestone rule: after each milestone, stop and ask the owner to review before starting the next.

**CI (GitHub Actions)**
- On every PR: lint, type-check, unit tests, secret scan, and a preview build.
- On a version tag: production build and store submission.
- Dependabot enabled.

**Activity log in git**
- At the end of every session add `docs/activity/YYYY-MM-DD-topic.md`: what was done, what was decided, what is next, links to PRs. One file per entry avoids merge conflicts.
- Major choices go in `docs/decisions/NNNN-title.md`.
- `CHANGELOG.md` is generated from commit messages at each tag.
- Never put user data, health details or secrets in any log.
- Runtime and user activity (scans, stock changes) belongs in a database audit table and crash reporting, **not** in git.

**Environments and secrets**
- Three Supabase projects: dev, staging, production.
- Secrets only in `.env` (git-ignored), Expo secret storage and Supabase secrets. Turn on GitHub secret scanning.
- Every schema change is a migration file in git. No manual dashboard edits.
- Over-the-air updates only for JavaScript changes; native changes need a store build.

---
## B. Product flows

1. **Sign-up:** Welcome, optional tour, then four steps: household; allergies and foods to avoid (required, each with an explicit None); health goals (optional, private); tastes (cuisines, cooking style, diet and flavours). Finish leads to the first scan.
2. **Scan fridge:** photo, AI proposes items with confidence, user edits and confirms, items saved with default units and expiry.
3. **Scan receipt:** photo, items parsed with prices, uncertain lines flagged for a check, user adds all to the fridge.
4. **Fridge:** list with quantity and expiry date side by side, then shelf and low mark, plus a days-left badge; category buttons (tap again for everything); swipe left for Used up or Bin, or all the way to bin it, with Undo (decision 0035).
5. **Update stock:** pick item, pick unit, stepper or exact amount, choose reason (Bought, Used up, Thrown away, Correction), expiry for Bought, low-stock warning preview, save or remove.
6. **Recipes:** ranked by expiring items first, then by how much stock is used; filtered by every household member's diet, allergies and avoided foods; a "Search your own recipe" box on top (one recipe for the dish as normally made; if it is not safe for everyone, a red allergy warning above it, never hidden and never used as a suggestion: decision 0015), then a cuisine row; show "need N more" and estimated savings (calories once a nutrition source is chosen).
7. **Cook:** ingredient list against the fridge, preview of deductions, steps with timers, "I cooked this" deducts stock.
8. **Shopping list:** filled from recipe gaps, and from low stock only when the household switches that on in Settings (off by default, decision 0026); add, tick off, swipe left to delete (a one-time tip shows the swipe); no prices; "I've done the shop" removes ticked items and offers the receipt scan now or later.
9. **Savings:** money and food saved, weekly rescued chart, recently rescued items.
10. **Paywall:** one plan, $3.99 a month with a 14-day trial, shown only until store subscriptions exist; then restore purchase, terms, privacy.
11. **Tour:** six slides (Fridge, Scan, Cook, List, Rescued, Fridge Mode), skippable; open it again from + on Home ("Explore the app").

**Reason codes drive the numbers:** Used up feeds savings; Thrown away feeds waste; Correction changes neither.

---
## C. Data and alert flows

- **Stock ledger:** every change is a row (item, delta, unit, reason, user, time). The current quantity is derived from the ledger or kept in step with it in one transaction. This gives audit history and makes savings and waste reporting reliable.
- **Cook deduction:** one database transaction that writes all ledger rows and updates quantities, or none of them.
- **Units:** each item has a base unit and optional alternates (for example ml and L; g and head). Convert on save.
- **Low-stock alert:** per-item threshold (sensible default by item type). When quantity falls below it: push notification, add to shopping list once (no duplicates) if the household has switched that on (decision 0026).
- **Expiry alert:** a scheduled job sends a push notification before expiry (suggest 2 days before, user-adjustable).
- **Scan processing:** image goes to a server function, which calls the Claude API and returns structured items. Never call the model from the app with a bundled key. Delete or expire uploaded images after processing (decide retention; default short).
- **Allergen safety:** filtering is applied server-side on recipe generation and again on display. Scans never silently add an allergen warning-free; show "check labels" copy.
- **Cost control:** cache repeated prompts, cap scans per user per plan, set a monthly API spend limit.

---
## D. Store launch workflow

1. Enrol in the Apple Developer Program (about 99 USD per year) and Google Play (one-time fee; confirm the amount on Google's page).
2. Subscriptions via in-app purchase on both stores (digital subscriptions must use store billing). Use a subscription manager such as RevenueCat or the stores' own APIs; decide in milestone 5.
3. Required for review: privacy policy, terms, **in-app account deletion**, data-use disclosures, camera and notification permission strings, restore purchases.
4. Health and allergy features: clear consent, no medical claims, "not medical advice" copy.
5. TestFlight and Google internal testing before public release.
6. Release from a version tag, then monitor crashes and reviews.
