# 0028: Animated welcome and sign-in

Date: 2026-12-21. Status: accepted (owner request, same day).

## Context
The owner shared a short of a very smooth animated login screen and asked what it would take to build one, with the
panda reacting while you type, a smooth log in / sign up switch, a moving background, and no black background: the
same turquoise as the Fridge page. The black was the welcome video, whose room is dark. Sign-in has no password (an
emailed code), and the only panda art is the owner's still drawings.

## Decision
- **Bubbles:** seven soft white circles drift slowly behind the welcome, email and code screens (Reanimated,
  transform only; hidden from screen readers; still under Reduce Motion).
- **Log in | Sign up pill** on the email screen. Both send the same code, so it only changes the title and notes.
  The welcome buttons open it on the matching side. Read out as two tabs.
- **Panda poses** from the owner's drawings (`scripts/cut-panda-poses.mjs` cuts them from black and sizes them
  alike): waves on welcome, watches the email box (an idle blink now and then), shuts its eyes while the code is typed
  (there is no hands-over-eyes drawing), sad at a bad email or wrong code until the next keystroke, happy when the code
  works. Quick crossfade and a small hop; decorative for screen readers.
- **Welcome video** recoloured: `scripts/tint-welcome-video.mjs` turns the dark room turquoise frame by frame and keeps
  the fridge light as a soft glow; colours are labelled BT.709 so players show the same turquoise as the screen. The
  stage behind it is turquoise too.
- **Welcome video, second pass** (owner, same day): it always plays to the end (no tap to skip). The leftover dark
  shade (the fridge light on the floor) is gone: the whole room is plain turquoise with only the drawn outline kept,
  and loose specks around the fridge are cleared. It is upscaled to 1080 x 1920 with light sharpening and a higher
  quality encode, so it no longer looks soft on phones (about 2.3 MB, was about 0.9 MB).
- No new packages, so it ships as an app update.

## Approaches considered
- Rive panda with eye tracking + Skia background: smoothest, but needs a rigged panda made in the Rive editor (none
  exists) and two native modules (a new app build). Possible later if the owner gets a Rive panda made.
- Lottie panda: no animated panda file exists either.
- Keeping the video dark: the owner asked for no black.

## Consequences
- New panda drawings (for example hands over eyes) can be added by putting them through the same script.
- If the welcome video is replaced, run the tint script on the new one.
