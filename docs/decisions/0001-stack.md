# 0001 Stack: Expo, Supabase, Claude API

- Status: accepted
- Date: 2026-11-30

## Context
Sellable iOS and Android app, small team, data-heavy (households, stock ledger), photo scanning, push notifications, long-term maintenance.

## Decision
- Expo (React Native, TypeScript) for one codebase, builds, store submission, push and over-the-air updates.
- Supabase (Postgres, auth, storage, realtime, edge functions) for the backend. Standard SQL keeps exit options open. Cloudflare was considered and not chosen.
- Claude API for photo reading and recipes, server-side only.

## Consequences
Follow Expo SDK upgrades about quarterly. Vendor-specific logic stays at the edges (data access, auth wrapper). Revisit if costs or limits change materially.
