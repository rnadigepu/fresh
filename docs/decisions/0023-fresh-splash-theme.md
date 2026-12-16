# 0023 Fresh Splash: a turquoise, rounded theme

Date: 2026-12-17. Status: accepted (owner). Replaces the colours and fonts of 0013 (Bento Electric).

## Decision
- Theme in the style of the Waterllama app (owner's reference): bright, rounded, playful. Style only; no art,
  characters or text from that app.
- Owner choices: full-colour screens (turquoise everywhere, white cards), turquoise as the main colour, and a rounded
  font (Nunito) for headings and text.
- The accent (token `lime`) becomes sunny yellow `#FFD43B`; the name is kept so every screen follows without edits.
- Dark ink becomes dark teal `#0C2B2A`. Corners are rounder.

## Why
The owner wants the app to feel friendly and fun, to go with the panda mascot and the welcome video.

## Notes
- Every text colour passes 4.5:1 on turquoise (38 contrast tests). White text on turquoise does not (1.7:1), so text on
  turquoise is dark teal, unlike Waterllama's white.
- Layouts are unchanged; only tokens and fonts. Screens that look off can be tuned one at a time.
- Space Grotesk and Inter were removed; Nunito added. JetBrains Mono stays for small labels.
- The Home fridge colours (PR #66, `fridgeArt`) are separate and unaffected.
