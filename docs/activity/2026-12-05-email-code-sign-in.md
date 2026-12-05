# 2026-12-05 · Email code sign-in only

## What was done
- App: sign-in is email then code. Removed the sign-in link redirect, the `auth/callback` route and link handling
  in `lib/auth.ts` and the root layout. The code box shows straight away on "Check your email".
- Hosted auth config (`supabase/remote-auth`): both emails use the code template.
- Decision 0018.

## Checked
- Typecheck, tests, lint (same two older errors as main).
- Owner set up custom SMTP (Gmail). Auth email templates pushed to fresh-dev with the owner's OK; a second diff shows no changes left.

## Not checked
- A real sign-in with a code email: needs custom SMTP first.

## Next
- Owner tests a code sign-in on the phone, then merge the PR. Before launch: move from Gmail to a Fresh domain on Resend.
