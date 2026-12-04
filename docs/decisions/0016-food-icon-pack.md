# 0016 · Food Icon Pack as the main food pictures

Date: 2026-12-04 · Status: accepted by the owner

## Context
The owner found the Fluent Emoji food pictures not accurate enough: about 100 emoji covered thousands of
foods, so tofu, cream, spinach and mince all showed a general picture.

## Decision
- All 451 ingredient icons from Food Icon Pack (https://foodiconpack.com) are the main set.
- Licence: CC BY 4.0. Credit is shown in Settings > Credits with a link to the licence, and
  `apps/mobile/assets/food/LICENSE.md` records the source commit and the changes made.
- The pack has no bread, sweets, ready meals or containers. For those, 56 Microsoft Fluent Emoji (MIT) stay.
- The icons are outlines drawn in the `ink` theme token. Coordinates are rounded to make the file smaller.
- Older saved picture keys (`egg`, `grapes`, `wine` and others) map to their new pack icon. No migration is
  needed because the database stores only the key.

## Consequences
- Two styles show side by side: outline (ingredients) and colour (bakery, sweets, meals).
- The app bundle grows by about 1 MB of SVG text.
- Matching rules are in `packages/domain/src/food-icons.ts` and are tested. Every pack icon is found by its own name.

## Update 2026-12-05
The owner asked for one style only. Fluent Emoji are removed and every picture comes from Food Icon Pack
(ingredients, dishes, drinks, kitchen things). Old saved keys map to the closest pack picture. Brand-named drinks
are left out.
