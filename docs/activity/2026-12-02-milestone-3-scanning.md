# 2026-12-02 Milestone 3: scanning

## Done
- **Owner decisions** (`docs/decisions/0009-scanning.md`): start scans on `claude-haiku-5-5`, move up later if needed; never store photos; build with a recorded sample answer until the Anthropic key is added.
- **Housekeeping**: Supabase CLI pinned as a project dependency (3.4.0).
- **Domain** (`scan.ts`): checks and tidies the AI's answer, flags uncertain lines, estimates expiry by food type, converts prices to cents, matches receipt names to fridge items, plans each confirmed line as a restock or a new item. 15 new tests with a recorded sample (66 in total).
- **Database** (`20261202030000_scans.sql`): `confirm_scan` (one transaction, up to 60 lines, retry-safe); `items.last_price_cents`. 3 new security test blocks (26 in total). Test 10 now counts only its own household's rows: it failed against `fresh-dev` once the owner had real stock there. Rehearsed in a rolled-back transaction, then applied.
- **Edge function** `scan`: auth and household check, photo checks, monthly safety cap, Claude call with versioned prompt and structured output, token counts to `audit_log`, sample mode without a key. Deployed to `fresh-dev`; refuses callers who are not signed in.
- **App**: one scan flow for fridge and receipt (camera or library, receipts up to 4 photos, shrunk on the phone), editable confirm list matching designs 06 and 07, "Sample result" banner, permission texts. Fixed three patterns flagged by newer React lint rules in Milestone 2 screens.
- **Checked**: `pnpm check` (78 tests, type-check, lint); iOS and Android bundles; all security tests on real Supabase; function deployed and rejects unauthenticated calls.

## Not checked
- **No real photo has been read.** There is no API key yet, so only the sample path has been tested, and on no device yet.
- The scan screens have not been seen running. The owner tests on the iPhone from the PR's QR code.
- The evaluation set is empty (needs the owner's photos).

## Next
- Owner tests the flow with the sample answer, then adds the Anthropic key (runbook `docs/runbooks/add-anthropic-key.md`) and tries real photos.
- Collect evaluation photos.

## PRs
- Milestone 3: (link added in the PR)
