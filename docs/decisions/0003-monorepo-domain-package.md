# 0003 Monorepo with a pure domain package

- Status: accepted
- Date: 2026-11-30

## Decision
One repo with `apps/mobile`, `packages/domain`, `packages/config`, `packages/ui`, `supabase/`. Business rules (ledger, units, allergy filter, expiry) live in `packages/domain`, which has no dependency on the app, Expo, Supabase or the network. pnpm workspaces with `node-linker=hoisted` for Expo.

## Why
The same rules are needed by the app, server functions, the fridge screen and any future web app. Pure code is cheap to test and safe to change. A rule fixed once is fixed everywhere.

## Consequences
Screens must not contain business rules. Server functions import `domain`. Reviewers should reject rule logic added to screens.
