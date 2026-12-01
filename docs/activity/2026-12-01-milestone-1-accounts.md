# 2026-12-01 Milestone 1: accounts and household

## Done
- **Owner decisions** (recorded in `docs/decisions/0007-accounts-and-household-data.md`): build the missing screens in the existing style; allow people without an account; sign in right after Welcome; built-in email for now; health data private; owner leaving hands over to the earliest member.
- **Database** (`20261201020000_accounts.sql`): automatic profiles; `safety_confirmed_at`; health data moved to a private `person_health` table; adults' rows editable only by themselves; one household per account; server functions `create_household`, `create_invite`, `join_household`, `delete_my_account`; foreign keys changed so deleting an account keeps shared history.
- **Security tests**: six new blocks in `supabase/tests/rls.test.sql` (16 in total): automatic profiles, invite rules (owner only, single use, case-insensitive, no second household), health privacy between adults, children managed by members with health by the owner only, account deletion with ownership handover and last-member cleanup, anon blocked from the functions. The existing check that wrote health data into the old column was moved to the new table, with the same intent and stricter checks. Rehearsed on `fresh-dev` (migration plus all tests in one rolled-back transaction): all pass. Then applied for real.
- **Domain rules** (`packages/domain/src/profile.ts`): required safety answers with explicit None, None exclusive, food and name tidying, invite code checks, onboarding step resume, household safety completeness. 18 new tests (34 in total).
- **App**: Supabase client with keychain session storage in chunks; auth wrapper `src/lib/auth.ts`; real Welcome screen; email sign-in and code screens; sign-in link fallback (`auth/callback`); route guards (signed out, signing up, done); steps 1 to 4 saving to the database; join with a code; minimal Settings (invite, add or remove people without an account, edit allergies, sign out, delete account). Database types generated and committed.
- **Hosted auth**: `supabase/remote-auth/` pushes only the app redirect URLs. Template change refused by Supabase on free projects using the built-in sender.
- **Checked**: `pnpm check` (type-check on 3 packages, 46 tests, lint); iOS and Android bundles build; in the browser at phone size, Welcome matches design 01, sign-in rejects a bad email, and signed-out visits to `/settings` and `/safety` redirect to Welcome.

## Not checked
- **The signed-in flow has not been run end to end.** It needs a real sign-in email, which only the owner can receive. Steps 1 to 4, join, Settings and delete account have not been seen running.
- Whether Supabase's default email contains a typed code or only a link. Both are handled; to be confirmed on the owner's phone.
- Not run on a phone in this session.

## Next
Owner tests sign-in and sign-up on the iPhone (Expo Go), then reviews the PR. Before inviting anyone, set up custom SMTP (Resend): Supabase's built-in sender only emails members of the Supabase organisation.

## PRs
- Milestone 1: (link added in the PR)
