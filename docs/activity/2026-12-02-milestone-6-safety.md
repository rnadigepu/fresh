# 2026-12-02 Milestone 6, part 1: safety and quality

## Done
- Owner decisions: start Milestone 6 with safety and quality; keep "Fresh" and a placeholder support email for policy drafts; skip crash reporting until launch; Apple TestFlight only, after enrolment.
- Security review of all policies, grants, server functions and edge functions, plus the Supabase advisors. Report: `docs/security/review-2026-12.md`.
- Migration `20261205010000_hardening.sql` (fixed search paths, no anon access to membership checks, ledger can never go below zero, faster policies, split device policies, missing indexes). Security test 33. Applied to fresh-dev via SQL and the migration history marked applied (fresh-dev also holds the unmerged Milestone 5 price migration, so `db push` refused).
- 10-minute burst caps on the scan and recipe functions, shared in `supabase/functions/_shared/limits.ts`; friendly "too fast" message. Both functions deployed.
- `pnpm audit`: no high or critical; 2 moderate in a build tool, accepted with a note.
- Accessibility: Cook ingredients now read their status aloud (not colour alone). Base components already meet touch size, labels and contrast.

## Next
- Done: the `prices` function uses the same burst cap (added when PR #18 was brought up to date).
- Policies and store listings drafts (Milestone 6 part 2).
- Owner: Apple Developer enrolment; decide on backups and the Supabase plan for production.

## PRs
- Milestone 6 part 1 PR (this branch)
