# 2026-12-21: retro magnets replace the food stickers

## What was done
- The + sheet on the Home fridge door now offers 12 retro magnets instead of 24 round food stickers: smiley,
  rainbow, daisy, heart, star, lightning bolt, mushroom, cherries, sun, cloud, peace sign and a "hello" bubble.
  Each is cut to its own shape and drawn in SVG in the fridge's cartoon style, using theme colours only.
- `packages/domain`: `MAGNET_CHARMS`, a `charm` kind on `CustomMagnet`, read back by `readCustomMagnets`. Old
  `sticker` magnets are still read, so ones already on a fridge keep showing. Three new tests.
- The tab is now called "Magnets".

## Decisions
- Owner picked "Retro groovy" over mini fake-food magnets and a souvenir mix (decision 0027 updated).
- No migration: magnets live in the existing `custom_magnets` jsonb column.

## Checked
- Domain tests, type check, lint. Web preview at phone size: the sheet shows all 12; a rainbow and a smiley added
  to the door draw correctly.

## Not checked
- On a phone (the "hello" text uses the heading font inside SVG; worth a look on iOS and Android).

## Next
- Owner review of the PR.
