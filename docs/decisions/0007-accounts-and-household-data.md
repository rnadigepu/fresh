# 0007 Accounts and household data (Milestone 1)

- Status: accepted
- Date: 2026-12-01
- Deciders: owner, Claude Code

## Owner decisions
1. **Missing screens** (email sign-in, code entry, join a household, Settings and delete account) are built in the existing style and reviewed in the PR instead of being designed first.
2. **People without an account** (for example children) can be added, each with their own allergies and foods to avoid.
3. **Sign in right after Welcome**, before the four steps, so answers go straight to the database instead of being held on the phone.
4. **Supabase's built-in email sender** for now; Resend before real users.
5. **Health conditions are private**: visible only to that person, or to the household owner for a person without an account. Allergies and foods to avoid stay visible to the whole household, because recipes must respect them.
6. **When an owner deletes their account** and others remain, the earliest-joined member becomes owner and the household stays. The last member leaving deletes the household and everything in it.

## Technical decisions
- **Health data moved to its own table** (`person_health`) with its own row-level security, rather than column-level rules on `household_people`.
- **`safety_confirmed_at`** marks that allergies and foods to avoid were answered. An empty list without it means "not answered" and is treated as unknown, never as "none".
- **One household per account** in v1 (unique index). Revisit if people ask for more.
- **Joining, inviting and account deletion are Postgres functions** (`create_household`, `create_invite`, `join_household`, `delete_my_account`), not the edge functions planned in `supabase/functions/README.md`. They need no secrets and no service role, run in one transaction, and are tested in `supabase/tests/rls.test.sql` with everything else. Edge functions remain the plan for anything that needs a secret (the AI scan and recipes).
- **Invite codes**: 8 characters from a 32-symbol alphabet without look-alikes (no 0/O, 1/I), single use, 7 days, at most 20 open per household.
- **The stock ledger's `created_by` lost its foreign key**: append-only rows cannot be updated to NULL when an account is deleted, so the column keeps an id that no longer points at anyone.
- **Sign-in accepts the typed code or the link** in the email. Supabase does not allow changing email templates on free projects that use the built-in sender, and the default email may contain only a link. The app's `auth/callback` route completes sign-in from the link (PKCE). Redirects are allowed for `fresh://` and, in development only, `exp://`.
- **Hosted auth settings** live in `supabase/remote-auth/` and declare only what the app needs. The default `supabase/config.jsonc` must never be pushed to a hosted project: it would turn off email confirmations and MFA.

## Known limits
- Supabase's built-in sender only delivers to the email addresses of members of the Supabase organisation. **Invited household members cannot receive a sign-in email until custom SMTP (Resend) is set up.**
- Built-in sending is rate limited to a few emails per hour.
