# 0018 · Sign in with an email code only

Date: 2026-12-05 · Status: accepted (owner)

## Context
Sign-in emails held a link; the app also accepted a code. Links depend on the phone opening the app from the email
and fail easily in Expo Go. The owner wants one way for this version: a code. Other sign-ins come later (0006).

## Decision
- The app asks for an email, then a code. No sign-in links: no redirect URL, no `auth/callback` route, no link
  handling at the app root.
- Both auth emails (confirmation and magic link) use `supabase/remote-auth/supabase/templates/sign-in-code.html`,
  which shows only `{{ .Token }}`.
- Supabase only allows template changes once custom SMTP is set up, so this ships in order: owner sets up SMTP,
  then `config push` of `supabase/remote-auth`, then the app update.
