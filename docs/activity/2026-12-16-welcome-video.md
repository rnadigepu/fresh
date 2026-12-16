# 2026-12-16 Welcome video

## Done
- Added `expo-video` and the owner's panda video (`assets/video/welcome.mp4`, 2.4 MB; owner swapped in the sharper "3-second seamless Timeline" cut). It plays with sound on phones (owner); other audio dips meanwhile. Muted in the web preview, where browsers block sound autoplay.
- `features/welcome/intro-video.tsx`: full-screen intro on every app start, tap to skip, 8 s safety limit,
  still panda under Reduce Motion.
- Home starts with the fridge open right after the intro (`door-state.ts`, `open-fridge.tsx`).
- New welcome screen: waving panda (cut out of its black background), Log in, Sign up, tour and Fridge Mode links.
- Decision 0021, DESIGN.md.

## Checked (web preview, sample data)
- Signed in: video plays full width, then Home with the fridge open and + showing.
- Signed out: tap skips the video; welcome shows the panda, Log in and Sign up; Log in opens the email step.
- Type-check and lint clean.

## Not checked
- On a phone (needs the PR preview in Expo Go), including the sound and how it behaves with the silent switch. Reduce Motion path not run.

## Next
- Owner review of the PR. Later: a black splash with the next native build.
