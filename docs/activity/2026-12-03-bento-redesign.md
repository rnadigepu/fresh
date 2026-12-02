# 2026-12-03 Bento Electric redesign

## Done
- Rebuilt every screen to the owner's Bento Electric design: new tokens and fonts, floating dock with quick actions, in-app scan camera with Confirm scan, Fridge Mode, savings, Upgrade, tour and sign-up.
- Data: private nutrition goals, "no red meat" diet (enforced in the recipe filter), optional shelf per item, cooking styles and flavours. Migration `20261208010000_bento.sql` applied to fresh-dev; recipes function redeployed with prompt v2.
- Fixed while checking: sign-up no longer appears for a moment after signing in; the fridge row no longer holds a button inside a button; the back button is read correctly after a redirect; "Most popular" removed from Upgrade (no data behind it).
- Docs: DESIGN.md replaced, decision 0013, WORKFLOWS.md, privacy drafts. Design files copied to `docs/design/bento/`.

## Decisions
- See `docs/decisions/0013-bento-redesign.md`.

## Checked
- Typecheck, lint, domain and UI tests; 40 security tests passed when the migration was rehearsed and applied.
- Looked at in a browser at 390x844 with made-up data (temporary, never committed): Welcome, Allergies, Health, Tastes, Home, quick actions, Fridge, Update stock, Recipes, Cook, Steps, List, Savings, Scan (before camera permission), Upgrade, Tour, Settings, Fridge Mode.

## Not checked
- On a phone: anything, including the camera, swipe, fonts and a paired fridge screen.
- In a browser: Household step, Sign-in, Confirm scan, Add item, Fridge Mode's inner lists.

## Next
- Owner reviews on the phone. This branch includes the open minimal shopping list PR.

## PRs
- Bento redesign PR (this branch)
