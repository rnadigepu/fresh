# 0025: Widgets on the fridge door

Date: 2026-12-18. Status: accepted (owner request, same day).

## Context
After the magnets and sticky note (0024), the owner asked for widgets on the Home fridge door for more interaction.
They dropped a daily fun fact and chose four: an eat-me-first magnet, a shopping list pad, a dinner vote pad and a
bin day reminder. Each ships in its own PR.

## Decision
- Widgets are small pads on the door, drawn in the fridge's cartoon style. People hold one and drag it, like the note.
  Letting one go over the X hides it at once (no check). Settings has a "Fridge widgets" card with a switch for each,
  and a hidden widget comes back where it was.
- Places and hidden flags live in one `widgets` jsonb column on `fridge_looks`
  (`20261218020000_fridge_widgets.sql`), read through `readWidgets` in packages/domain. Same policies as the rest of
  the row: the household can read it, only people can change it.
- A widget nobody has moved starts at `widgetHome`: the first spot on a door, clear of the magnets, the note, other
  widgets and the "Open fridge" button.
- **Eat me first:** the food in stock that goes off soonest, today included (`eatFirst`). Food past its date is
  never suggested. With nothing dated, it says "Nothing going off soon". Tapping it opens that food.
- Owner choices for later widgets: dinner vote options are typed by anyone in the household; bin day shows on the
  door now, and phone alerts come later in their own PR (they need a new app build).

## Approaches considered
- Widgets on a shelf below the fridge: tidier, but the owner wants them on the fridge.
- All widgets always on: simpler, but crowds small doors. Rejected for show/hide in Settings (owner pick).
