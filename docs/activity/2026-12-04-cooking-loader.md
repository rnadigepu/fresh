# 2026-12-04 · Cooking animation while recipes load

## What was done
- Merged PR 39: "Show different ideas" clears the old cards and shows the loader.
- The owner supplied a "Cooking" Lottie animation (`Cooking.lottie`) to use while recipes load.
- Took the animation out of the .lottie file and saved it as `apps/mobile/assets/animations/cooking.json`. Removed its white background layer so it sits on the app background.
- New `CookingLoader` in `apps/mobile/src/features/recipes/cooking-loader.tsx` replaces the spinner on the Recipes tab, for both ideas and searches.
- Added `lottie-react-native` (installed with `expo install`, so it is the version in Expo Go) and `@lottiefiles/dotlottie-react` (only used on web).
- Checked in the browser: the animation plays while loading, then the recipes appear.

## Decisions
- No new build needed: Expo Go already includes lottie-react-native, so this ships as an app update.

## Next
- Owner: confirm the animation's licence allows use in the app.
- If the app later moves to its own build, lottie-react-native must be in that build.

## PR
- PR 39 (merged) and the PR for branch `feat/cooking-loading-animation`.
