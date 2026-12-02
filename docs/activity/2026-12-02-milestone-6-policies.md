# 2026-12-02 Milestone 6, part 2: policy and store drafts

## Done
- Merged PR #19 (launch hardening) and PR #18 (savings, tour, Upgrade; owner had nothing more to test). Brought #18 up to date with main first: kept security tests 32 and 33, and gave the `prices` function the shared 10-minute cap (deployed). All 33 security tests pass on fresh-dev (rolled back).
- Drafts, all marked for legal review, with placeholders for company name, support email, URLs and ages:
  - `docs/legal/privacy-policy.md`, written from the actual tables and functions; deletion wording checked against `delete_my_account`.
  - `docs/legal/terms.md`.
  - `docs/store/listings.md` (App Store and Google Play text, screenshots list, review notes).
  - `docs/store/privacy-labels.md` (App Store privacy labels and Play data safety answers).

## Decisions
- Working name "Fresh" and `[SUPPORT EMAIL]` placeholders (owner, 2026-12-02).

## Next
- Owner: legal review; company details; support email and URLs; Apple Developer enrolment.
- Then: TestFlight build, push notifications and subscriptions (Milestone 5 part 2), crash reporting before launch.

## PRs
- #18, #19 merged; policy drafts PR (this branch)
