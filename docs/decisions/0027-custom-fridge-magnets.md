# 0027: Magnets people make for the fridge door

Date: 2026-12-20. Status: accepted (owner request, same day).

## Context
The owner dropped the Eat me first magnet on the X and could not find a way to add it back from the door. They asked
for a way to add their own magnets too. Owner choices: sticker, word and photo magnets, all in the app's theme, added
from a button on the fridge door.

## Decision
- A round **+** button sits next to "Open fridge" on the Home door, for people only (fridge screens cannot change
  the door). It fades with "Open fridge" when the doors open and cannot be pressed then.
- It opens one **Add a magnet** sheet:
  - **Put back**: any hidden widget (Eat me first), one tap. Settings > Fridge widgets still works too.
  - **Magnets** (owner change 2026-12-21, was "Stickers"): 12 retro magnets, each cut to its own shape and drawn in
    the fridge's cartoon style with theme colours (`MAGNET_CHARMS`, `retro-magnets.tsx`): smiley, rainbow, daisy,
    heart, star, lightning bolt, mushroom, cherries, sun, cloud, peace sign and a "hello" bubble. The 24 round food
    stickers are no longer offered; ones already on a door still show until taken off. Same jsonb column, no
    migration: `readCustomMagnets` reads the new `charm` kind and still reads `sticker`.
  - **Words**: up to 24 characters on a toy-letter magnet in one of 8 colours (`magnetColours` theme tokens, all
    pass 4.5:1 with ink text, tested). A live preview shows it first.
  - **Photo**: take or choose a photo, cropped square. Only a 240 px JPEG cut-out is kept, in the household's
    private `fridge-magnets` folder, like the magnets copied from the fridge photo (0020). The photo itself is not
    kept.
- At most 12 made magnets per door (`maxCustomFridgeMagnets`). A new one goes to the first free spot, clear of the
  other magnets, the note, widgets and "Open fridge" (`widgetHome`).
- They move like everything else on the door (hold, then drag). Dropping one on the X takes it off at once, with no
  check, because a new one is a tap away. A photo's cut-out is deleted with it.
- Saved in one `custom_magnets` jsonb column on `fridge_looks` (`20261220020000_custom_fridge_magnets.sql`, max
  8 KB, must be an array), read through `readCustomMagnets` in packages/domain: ids must be UUIDs, places fractions,
  stickers known, words tidied, photo paths in this household's folder only. Same policies as the rest of the row.
- The door still loads on a database without the column yet (falls back to the older columns).

## Approaches considered
- Put back only Eat me first from the door: fixes the bug but not the wish for own magnets.
- Free emoji as stickers: off theme (platform colours), so the app's own food icons are used.
- A separate magnets screen in Settings: the owner picked the door.
- 2026-12-21, replacing the food stickers: mini fake-food magnets or a souvenir/travel mix were offered; the owner
  picked the retro groovy set.
