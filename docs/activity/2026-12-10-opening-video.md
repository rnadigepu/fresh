# 2026-12-10 · Opening video

## What was done
- Owner asked for a 6 s video of the fridge opening on its food sections.
- `video/`: a small Remotion project, outside the pnpm workspace. It reads the app's colour tokens, food pictures and
  tile colours, so it matches the app. Render: `cd video && npm install && npm run render`.
- `video/renders/fresh-opening.mp4`: 1080 x 1920, 30 fps, silent. Door opens, light on, Dairy / Meat & fish /
  Produce fill, "Fresh · Eat what you buy", push into the shelves, fade to the app background.

## Checked
- Still frames at 0.3, 1, 2, 3.7, 5.7 and 5.9 s; fixed the door leaving the frame and half-empty shelves.

## Next
- Owner wants the same opening inside the app after sign-in, with their own food and expiry days (separate PR).
