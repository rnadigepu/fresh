# 2026-12-05 · Five small animations

## What was done
- Added `react-native-reanimated` 4.7.1, `react-native-worklets` 0.13.0 and `expo-haptics` ~58.0.8 at the versions
  Expo SDK 58 (and Expo Go) ship, so this goes out as an app update without a new build.
- `apps/mobile/src/lib/motion.ts`: shared curve (strong ease-out), stagger, press scale, count-up hook and haptics.
  Everything respects Reduce Motion: movement and scale are dropped, plain fades and final values stay. Haptics are
  silent on web.
- The five animations:
  1. Scan results appear one by one (60 ms apart, fade and rise 8 px). Rows added by hand appear at once.
  2. After "I cooked this" a sheet shows a check mark that pops, then each used item counts down to what is left.
     It replaces the "Enjoy your meal" alert, with the same words, on the recipe card, recipe screen and Steps.
  3. Buttons, round buttons, chips, the Home tiles and the fridge and Home item rows shrink to 0.97 while pressed.
     Black and lime buttons (main actions) also give a light haptic tap.
  4. Home savings count up from $0 (screen readers get the real amount at once).
  5. The List tab shows how many things are left to buy and bumps once when the count goes up, waiting until the
     dock is on screen again when items were added from a recipe.

## Decisions
- Tab switches themselves stay without animation.
- Counting numbers change only text a few dozen times in under a second; everything else runs on the UI thread.

## Checked
- Typecheck, 190 tests, lint (same two older lint errors as on main, in swipe-row.tsx and savings.ts).
- Browser preview with sample data: savings count-up, cooked sheet with the count down, List badge and bump.

## Not checked
- Scan stagger and press scale in the browser (camera flow cannot run there), haptics, and feel on a real phone.

## Next
- Owner review of PR, then try it on the phone in Expo Go.
