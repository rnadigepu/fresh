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
- **Welcome animation replaces the welcome video** (owner, same day, after two rounds on the video: no tap to skip,
  no dark shade, sharper, then a flickering edge on the fridge's top and "use the same fridge"). It is drawn live
  (`features/welcome/intro.tsx`): the household's own fridge from Home (same drawing, `FridgeDoor` in a look-only
  "showcase" mode; type, colour and magnets; a four-door fridge before anyone has chosen) appears on turquoise with
  the bubbles, its doors swing about 80 degrees open and stay in view, the lit inside shows, and the waving panda pops
  up with a "Hi!" and waves. About 4.6 s, always to the end, then Home (fridge open) or the welcome screen. It waits
  up to 1.5 s for the household's fridge look. Reduce Motion: the doors fade and the panda fades in, no swing, pop or
  wave. Sharp on every screen, and the app is about 0.9 MB smaller (video and its recolour script removed).
- No new packages, so it ships as an app update.

## Approaches considered
- Rive panda with eye tracking + Skia background: smoothest, but needs a rigged panda made in the Rive editor (none
  exists) and two native modules (a new app build). Possible later if the owner gets a Rive panda made.
- Lottie panda: no animated panda file exists either.
- Keeping the video dark: the owner asked for no black.
- Keeping the video, recoloured: tried twice; the recolour left a dark shade, then a flickering edge, and it could
  never show the household's own fridge.

## Consequences
- New panda drawings (for example hands over eyes) can be added by putting them through the same script.
- The `expo-video` package is no longer used by the app; removing it needs a new app build, so it is left for later.
