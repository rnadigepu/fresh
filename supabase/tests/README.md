# Database tests

`rls.test.sql` proves the security rules: households cannot see each other's data (including sensitive health fields), the stock ledger is append-only, overspending is rejected, anonymous users get nothing, and deleting a household cleans up.

These ran green against PostgreSQL 16 when the package was written (using the stub in `00_supabase_stub.sql`). Re-run them after **every** migration.

## Run locally with the Supabase CLI (preferred)
```
supabase start
supabase db reset          # applies all migrations
supabase test db           # if you convert these to pgTAP, or:
psql "$(supabase status -o env | grep DB_URL | cut -d= -f2- | tr -d '"')" -f supabase/tests/rls.test.sql
```
The real Supabase already has the `auth` schema, `auth.uid()` and the `anon` / `authenticated` roles, so **do not** run `00_supabase_stub.sql` there.

## Run against plain PostgreSQL (what CI can do without Supabase)
```
createdb fresh_test
psql fresh_test -v ON_ERROR_STOP=1 -f supabase/tests/00_supabase_stub.sql
psql fresh_test -v ON_ERROR_STOP=1 -f supabase/migrations/20261201000000_init.sql
psql fresh_test -f supabase/tests/rls.test.sql    # must end with: ALL SECURITY TESTS PASSED
```

## Rules
- Every new table gets RLS and at least one test here that proves an outsider cannot read or write it.
- A failing test blocks the PR. Never weaken a test to make it pass.
