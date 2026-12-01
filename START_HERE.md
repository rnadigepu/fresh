# Start here

**New to this package? Read `GUIDE_START_TO_FINISH.md` first.** It lists the accounts to open, what to install, the exact first message to paste into Claude Code, how to review each milestone, and how to launch.

## What is in this folder
| Path | What it is |
|---|---|
| `GUIDE_START_TO_FINISH.md` | Your step-by-step guide, accounts to launch |
| `BRIEF.md`, `DESIGN.md`, `DECISIONS.md`, `WORKFLOWS.md`, `BUILD_PLAN.md` | What to build and how to work |
| `ARCHITECTURE.md`, `SECURITY.md`, `TESTING.md`, `RELEASE.md` | How the app is structured, protected, tested and shipped |
| `CLAUDE.md` | Rules Claude Code follows in this repo |
| `packages/domain/` | Tested business rules: stock ledger, units, allergy filter, expiry |
| `packages/config/` | One place for names, limits, prices, model names, flags |
| `supabase/` | Database schema, security tests, function plans |
| `.github/` | CI, release workflow, Dependabot, PR template, code owners |
| `docs/` | Design screenshots (18), decisions, runbooks, activity log, backlog |

Design reference: https://claude.ai/artifact/F91xLmH1AgX39K6jgPidYY
Screenshots of all 18 screens are in `docs/design/screens/` (numbered in flow order, 390x844 at 2x). Look at them before building each screen.

## First message for Claude Code
See Phase 2 in `GUIDE_START_TO_FINISH.md` (it includes the full text to paste).

## Known prototype gaps to fix in the build
- Tapping a fridge row should open Update stock on **that item** (the prototype always opens Milk).
- The bottom bar differs between older and newer screens; unify it.
- All numbers (calories, savings, prices) are placeholders. Prices show as `[YOUR PRICE]`.
- Food images are coloured shapes; real photos come later.
- Some screens are missing: see "Missing screens" in `DESIGN.md`.
