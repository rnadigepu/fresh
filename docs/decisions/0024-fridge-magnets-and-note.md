# 0024 Move fridge magnets and write a sticky note

Date: 2026-12-18. Status: accepted (owner request 2026-12-16). Builds on 0020 (fridge photo magnets) and 0022.

## Decision
- People hold a magnet for a moment (350 ms), then drag it anywhere on the Home fridge door. A quick tap still opens
  the fridge. A finger that slides before the hold is done is left to scroll the page.
- One sticky note per household, on the door. Tap it to write (80 characters, `maxFridgeNoteLength`); hold it to
  move it. Empty, it shows "Tap to write a note" to people only.
- Rules live in `@fresh/domain`: `dropOnDoor` (lands wholly on the door under its centre, clear of the
  "Open fridge" button), `noteHome` (where the note starts), `tidyNote` (trim, cap, no long blank runs).
- Storage: magnet places stay in `fridge_looks.magnets`; the note gets `note_text`, `note_x`, `note_y`
  (migration `20261218010000_fridge_note.sql`). Existing policies apply: the household reads, only people change.
- Fridge screens show the magnets and note but cannot move or edit them.
- The door changes on screen at once and goes back if saving fails, with a short message.

## Update 2026-12-18: drag a magnet to the X
- While a magnet is held it wiggles (3 degrees each way; none under Reduce Motion), and a round X shows at the top
  of the fridge ("Drag to X to remove"). The X turns red when the magnet's centre is over it (`droppedOn` in `@fresh/domain`, so a corner brushing past never counts).
- Letting go there asks "Remove this magnet?" first. Yes takes it off the door for the household, then deletes its
  cut-out; it comes back only with a new fridge photo. Keep it leaves it where it was.
- The note is not binned this way; it is cleared with "Clear note".

## Why
The owner wants the Home fridge to feel like their own: magnets where they like them and a note for the household.

## Notes
- Built on React Native's own touch handlers, so no new native library.
- Two people moving things at the same moment: the last save wins (one row per household).
- Screen readers: the note is its own button (tap to write). Moving magnets or the note is touch only for now.
- The "Open fridge" layer now sits behind the doors instead of around them, so the note is not a button inside a
  button.
