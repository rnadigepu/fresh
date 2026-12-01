# Architecture

Built to be maintained for years by a small team. A **modular monolith in one monorepo**: one codebase, clear layers, business rules kept apart from screens.

## Layout
```
apps/mobile/          Expo (React Native, TypeScript). Screens, navigation, UI only.
packages/domain/      Pure business rules: ledger, units, allergy filter, expiry. Tested. (EXISTS)
packages/config/      The one place for names, limits, prices, model names, flags. (EXISTS)
packages/ui/          Shared components and design tokens from DESIGN.md. (to build)
supabase/migrations/  Every schema change, in order. (initial schema EXISTS)
supabase/functions/   Thin server functions. (to build; see supabase/functions/README.md)
supabase/tests/       Security and ledger tests against the database. (EXISTS, passing)
docs/                 activity/, decisions/, runbooks/, design/, backlog.md
```

## Layers and the one rule that matters
```
screens  ->  features (hooks, state)  ->  @fresh/domain (pure rules)
                         |
                         +-> data access (Supabase client)  ->  Postgres with RLS
```
- **Dependencies point inward.** `domain` imports nothing from the app, Expo, Supabase or the network, and never reads the clock (pass `now` in).
- **Screens contain no business rules.** If a screen decides what is "low stock" or "safe to eat", that is a bug: call `domain`.
- **Server functions are thin.** Validate, authorise, call `domain` and the database, return.
- **Features are folders** under `apps/mobile/src/features/<name>/` (`scan`, `fridge`, `recipes`, `household`, `savings`, `shopping`, `fridge-screen`). A feature owns its screens, hooks and tests and exposes a small public surface. Features do not import each other's internals.

## Data
- **Postgres is the source of truth**, with row-level security on every table. The app is never trusted.
- **Stock is an append-only ledger** (`stock_ledger`). Balances are derived (`stock_balances`). Mistakes are fixed by correction entries. This gives history, undo, savings figures and audit for free. Updates and deletes are blocked by triggers.
- **Multi-row changes go through `post_ledger`** so cooking or confirming a scan is one transaction, serialised per household, and rejected if anything would go negative.
- **Quantities are stored in base units** (g, ml, each); conversion happens only at the edges via `domain/units`.
- **Generated types**: run `supabase gen types typescript` after every migration so the app and database cannot drift. Commit the output.
- **Migrations only.** No schema edits in the dashboard. Never edit a migration that has been applied anywhere; add a new one.
- **Sensitive data**: `household_people.health_conditions`, allergies and photos. See `SECURITY.md`.

## AI
- All model calls are server-side in edge functions. The app never holds an AI key.
- Model names, prompt versions and spend limits come from `packages/config`. Prompts are versioned files; changing one is a reviewed PR.
- **Allergy safety is code, not prompting.** Recipe candidates from the model are always passed through `domain/allergens` before they reach the user. Missing allergen data counts as unsafe.
- Keep a small evaluation set (real fridge photos and receipts with expected results) in `docs/evals/`. Run it before changing a model or prompt. Models get retired; swapping one must be a config change plus an eval run.
- Cap cost: per-user and per-household limits, a global monthly limit, a limit in the AI provider's console, and a dashboard.

## Auth
Supabase Auth: email one-time code first; Sign in with Apple and Google added later, together (see `docs/decisions/0002-auth.md` and `0006-email-sign-in-first.md`). Keep access to it behind one small wrapper (`apps/mobile/src/lib/auth.ts`) so a provider change touches one file. Fridge screens use a device-code pairing flow and a revocable limited session.

## Environments
dev, staging, production: three separate Supabase projects. The app reads `EXPO_PUBLIC_APP_ENV`. Staging uses a copy of production's schema and fake data only; never copy real user data down.

## Observability
- Crash and error reporting from the first release (Sentry or similar; owner to choose). Scrub personal data.
- `audit_log` for operational events (never health data, allergies or image content).
- AI cost tracking per call (token counts, not content).
- Uptime check on the server functions and a simple status note in `docs/runbooks/`.

## Feature flags
Remote switches (plus local defaults in `packages/config`) for new features, the fridge screen, and any future paid gating. Ship dark, enable gradually.

## Offline
Stock edits queue locally with a client id and sync later. Because the ledger is append-only and entries are idempotent by id, replays are safe. Show a clear "last synced" state.

## Upgrade policy
- Update Expo SDK and dependencies about once a quarter (`docs/runbooks/upgrade-expo.md`). Never let it slip a year.
- Dependabot opens weekly PRs; merge small ones quickly.
- Review the iOS and Android minimum OS versions each year.

## Avoid
Microservices, a second backend, custom auth, premature plugin systems, hard-coded prices or model names, and business rules in screens or SQL strings built in the app.

## Known limits of this scaffold
Written before any app code existed. The schema and domain code are tested but unproven in a real app; expect adjustments (for example, per-batch expiry dates instead of one expiry per item, and per-person calorie tracking). Make those changes through new migrations and tests.
