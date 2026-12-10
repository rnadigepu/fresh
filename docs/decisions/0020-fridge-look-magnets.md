# 0020 Your own fridge on Home, with magnet cut-outs

Date: 2026-12-10. Status: accepted by the owner (choices "Cut out, shared", "First sign-in, skippable").

## Decision

The Home door can look like the household's real fridge.

- After the first sign-in, Home asks once for one photo of the front of the fridge. "Skip for now" keeps the plain
  app door and nobody in the household is asked again. Settings has "Retake fridge photo".
- The photo goes once to the `fridge-look` server function. Claude (`appConfig.ai.fridgeLookModel`) returns the
  body colour, handle colour, door style (one door, two doors, side by side, freezer on top or below), where the
  door is and where each magnet is. `normaliseFridgeLook` in `packages/domain` checks the answer, with tests.
- **The photo itself is never stored.** The phone cuts each magnet out of its own copy (at most
  `appConfig.limits.maxFridgeMagnets`), shrinks it to about 160 px and uploads it to the private `fridge-magnets`
  bucket, in a folder named after the household. Every phone in the household shows them.
- One `fridge_looks` row per household. Everyone in the household, including a paired fridge screen, can read it.
  Only people (owner or member, not a screen) can change it or the cut-outs. RLS tests in `supabase/tests`.
- Limits: `maxFridgeLooksPerHouseholdPerMonth` and a burst limit, as for scans.
- The door greeting picks light or dark text by contrast (`textOn`), so it reads on any fridge colour.
- When the last person deletes their account, the cut-outs are removed with the household.

## Overrides

Decision 27 ("photos never stored") for magnet cut-outs only. Scan photos and the fridge photo are still never
stored. The privacy policy and SECURITY.md item 7 now say so.

## Why

The owner wants opening the app to feel like opening their own fridge, magnets and all.

## Not in this change

Picking magnets by hand, moving them, or a choice of door colours without a photo.
