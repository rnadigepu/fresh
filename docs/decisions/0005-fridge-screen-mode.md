# 0005 Fridge screen mode

- Status: accepted (build in Milestone 7)
- Date: 2026-11-30

## Decision
An old phone mounted on a non-smart fridge becomes an always-on display. It is a mode of the same app, chosen in Settings and paired by QR or short code. Free for now; keep a feature flag so it can be gated later. "Scan an item" opens the front camera directly (the back camera faces the fridge door).

## Risks
Old phones may not run the app; battery swelling when charged all day; front-camera scan quality; the screen is visible to anyone in the kitchen. See `BUILD_PLAN.md` Milestone 7 for mitigations. Validate cheaply with a plain web view on an old phone first.
