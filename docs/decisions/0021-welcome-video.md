# 0021 Welcome video and panda welcome screen

Date: 2026-12-16. Status: accepted (owner).

## Decision
- Every time the app starts from closed, the owner's panda video plays full screen (5 s). The app plays a video's sound and dips other audio meanwhile; the current "Firefly" video (owner 2026-12-16) has no sound track, so it plays silently: the panda opens
  the fridge, turns and waves. Tap anywhere skips it. It does not replay when the app comes back from the background.
- Signed in: the video gives way to Home with the fridge already open, so the door doesn't open twice. Later visits
  to Home (and + > Fridge) keep the shut door from 0019.
- Signed out: the video gives way to a new welcome screen: the waving panda mascot at the top, then Log in and
  Sign up. Both open the one email-code step (0018), which serves new and returning people alike. The tour and
  Fridge Mode stay as text links. The Bento welcome cards are gone.
- Reduce Motion: no video; the still waving panda shows for 1 s. The welcome panda rocks once only without it.

## Why
Owner request: a mascot-led welcome that sets the tone of the app. The app loads behind the video, so it adds little
waiting.

## Notes
- Uses `expo-video`. It works in Expo Go now; the next store build needs a full native build, not only an update.
- The splash before the video stays light; a black splash needs a native build and can follow.
- The mascot art ships with a black background; `assets/mascot/panda-wave.png` is a cut-out of `HI.png`.
- If the video fails or stalls, the app opens after 8 s at most.
