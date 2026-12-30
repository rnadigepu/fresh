# 0031: Bao GIFs on the waiting screens

Date: 2026-12-30. Status: proposed (owner request; waiting for the owner's review).

## Context
The owner supplied three GIFs: Bao crawling (one see-through, one on turquoise) and Chef Bao stirring a pot, and asked
to put them where they are needed.

## Decision
- **Chef Bao** plays while recipe ideas are made. He replaces the "Cooking" animation the owner supplied on 2026-12-04.
- **Crawling Bao** plays while a fridge or receipt photo is read, while the fridge-door photo is read, and while the app
  loads after sign-in. These replace plain spinners.
- Short waits (lists, buttons, saving) keep their quiet placeholders and spinners, so Bao does not flash by.
- The see-through GIF is not used: it has holes in the bow and jagged edges. The turquoise one is the same drawing.
- `scripts/tint-bao-gifs.mjs` changes only the GIFs' colours, so their background is the app's exact turquoise. They
  belong on turquoise only; on the dark scan screen Bao sits on his own turquoise card.
- Reduce Motion shows the first frame, still.
- No new packages. The app download grows by about 1.5 MB.

## Consequences
- If the turquoise in the theme changes, run the script again with the owner's original GIFs.
- `lottie-react-native` and `@lottiefiles/dotlottie-react` are no longer used. Removing them is a separate change.
- In the crawling GIF, Bao's poses blend into each other, so a faint double outline shows at times. It is in the artwork.
