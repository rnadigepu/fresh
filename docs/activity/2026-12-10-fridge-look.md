# 2026-12-10 Your own fridge on Home (PR 2)

## Done
- "Make it your fridge" screen: take or choose one photo of the fridge front, or skip. Asked once after first
  sign-in (Home opens it when the household has no look yet). Retake in Settings.
- `fridge-look` server function (Claude Haiku 5.5 from config, sample answer until the key is set, monthly and
  burst limits, people only, not fridge screens).
- Domain: `normaliseFridgeLook` and `textOn`, with 6 tests (domain: 171 pass).
- Migration: `fridge_looks` table and private `fridge-magnets` bucket, with RLS. RLS tests added.
- The phone cuts each magnet out and uploads it; old cut-outs are removed after a retake saves. Account deletion
  removes them when the last person leaves.
- Home door drawn in the fridge's colour, handle colour and door style (two doors open from the middle), with the
  magnets where they sit on the real door. Greeting text is light or dark by contrast.
- Privacy policy, SECURITY.md item 7 and DECISIONS row 34 updated.
- Checked in the web preview with sample data (not committed): light and dark two-door fridges with magnets, the
  first-sign-in photo screen.

## Deployed to fresh-dev (owner OK 2026-12-10)
- Migration `fridge_look` applied: table with RLS on, 4 table and 4 storage policies, private bucket (512 KB, JPEG
  only), anon cannot read.
- `fridge-look` function deployed (version 1, sign-in required). Returns the sample answer until
  `ANTHROPIC_API_KEY` is set.
- Security advisor: only the same "anonymous sign-ins" warning every household table already has; no new kinds.

## Decisions
- 0020 Your own fridge on Home, with magnet cut-outs (overrides 27 for cut-outs only).

## Not checked
- Migration and RLS tests: no local Postgres; CI runs them.
- The server function: no Deno here; not type-checked or run.
- Real photo through the AI, cutting and uploading: needs the function deployed and a phone.

## Next
- Owner review of PR 2.
- PR 3: Leftovers shelf.
