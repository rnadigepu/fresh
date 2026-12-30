# 0033: Bao's bun face is the app icon

Date: 2026-12-31. Status: accepted (owner choice), waiting for review of the result.

## Context
The app icon was still Expo's placeholder. The owner supplied a drawing of Bao as a bun and asked to use it "instead of
Fridge icon". Nine backgrounds were shown; the owner chose: "Use turquoise as background but remove bubbles".

## Decision
- The owner's drawing, unchanged, on a soft turquoise fade around the theme's `background` colour.
- Same art for the iPhone icon, Android's icon layers (smaller, so round icons do not clip the scarf), Android's
  one-colour themed icon, the phone's start screen and the browser tab.
- In the app's header the face replaces the fridge tile, without a tile behind it: turquoise on the turquoise page would
  show only as a faint box.
- Fridge icons that mean "fridge" (the Home button, the tastes page) stay.

## Consequences
- The header shows in Expo Go straight away. The app icon and start screen show only once BaoFresh is its own build.
