# 0006 Email one-time code first; Apple and Google sign-in later

- Status: accepted (amends 0002)
- Date: 2026-12-01
- Deciders: owner, Claude Code

## Context
0002 planned three sign-in methods for Milestone 1: Sign in with Apple, Google, and email one-time code. Apple sign-in, iOS builds and TestFlight need the Apple Developer Program (about 99 USD per year). The owner prefers not to pay for that until the core loop is proven.

## Decision
- Milestone 1 ships **email one-time code only** (Supabase Auth, passwordless).
- **Sign in with Apple and Google sign-in come later, together.** Apple requires Sign in with Apple wherever another social sign-in is offered, so Google must not ship on iOS without it (check Apple's current rules then).
- **Enrol in the Apple Developer Program once Milestone 4 is merged.** Claude Code reminds the owner at that point.
- Until then, test on **Android and Expo Go** (and Android development builds where a native module needs one). No iOS development builds or TestFlight before enrolment.

## Consequences
- Keep auth behind `apps/mobile/src/lib/auth.ts` so adding Apple and Google later touches one file plus config.
- The sign-in screen design should leave room for the extra buttons.
- Supabase's built-in email sender is for testing only; custom SMTP (Resend) is still needed before real users (see 0002).
- iOS-only issues may surface late, after enrolment. Budget time for an iOS pass then, before Milestone 6.
