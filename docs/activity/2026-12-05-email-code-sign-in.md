# 2026-12-05 · Email code sign-in only

## What was done
- App: sign-in is email then code. Removed the sign-in link redirect, the `auth/callback` route and link handling
  in `lib/auth.ts` and the root layout. The code box shows straight away on "Check your email".
- Hosted auth config (`supabase/remote-auth`): both emails use the code template.
- Decision 0018.

## Checked
- Typecheck, tests, lint (same two older errors as main).

## Not checked
- A real sign-in with a code email: needs custom SMTP first.

## Next
- Owner sets up custom SMTP in Supabase. Then push the auth config, test a sign-in, then merge the PR.
