# 2026-12-20: Custom fridge magnets

## What was done
- Fixed: after taking Eat me first off the door there was no way back from the door. The new + next to "Open fridge"
  opens "Add a magnet", which puts back hidden widgets.
- People can add their own magnets there: 24 food stickers, word magnets in 8 colours, and photo magnets.
- Rules in packages/domain (`fridge-stickers.ts`, 6 tests); limits in packages/config; magnet colours as theme tokens
  with a contrast test.
- New migration `20261220020000_custom_fridge_magnets.sql` (one jsonb column). Not applied yet.
- Earlier today (separate PRs): fridge type fix (PR 71), shopping list tidy and undo (PR 72).

## Decisions
- 0027: custom fridge magnets (DECISIONS row 36).

## Checked
- Domain tests 205 pass, UI tests 39 pass, tsc clean, lint clean on changed files.
- Web preview: + shows, sheet opens with Put back, stickers, words with live preview; adding a sticker and a word
  places them clear of everything; Put back brings Eat me first back without overlapping.

## Not checked
- Moving made magnets and dropping them on the X (a hold can't be done in the web preview; same code as other magnets).
- Photo magnets (camera and photo picker need a phone).
- Against the real database (migration not applied).

## Next
- Owner OK to apply the migration to fresh-dev, then try on the phone.
- Later widgets: shopping list pad, dinner vote pad, bin day reminder.
