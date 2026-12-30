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
- **Welcome animation replaces the welcome video** (replaced again on 2026-12-23, see the update below) (owner, same day, after two rounds on the video: no tap to skip,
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
- `expo-video` stays in use.

## Update 2026-12-23
The owner supplied two finished videos and asked for them instead of the drawn animation: "Use this 5sec screen as the
open home page screen and 2 seconds one as splash screen".
- The 5 s video plays on the very first start on a phone; the 2 s one on every later start. This reading of the request
  is ours; the owner can swap them.
- Both keep the owner's art and sound. They were re-encoded so their turquoise matches the page around them
  (`introArt.background`). Together they add about 3.9 MB to the app.
- The drawn animation (`features/welcome/intro.tsx`) and the showcase mode of `FridgeDoor` are removed.

## Update 2026-12-24
The owner supplied a new first-launch video that shows the name BaoFresh, asked for the suggested edits, and approved
the result: "Yes, use this video as the first-launch video".
- It replaces the 5 s video and runs 7.1 s. The 2 s video on later starts is unchanged; it still shows the earlier
  fridge with handles and no name.
- Edits: the panda has a face from the moment the doors open (asleep, then awake; the owner's own drawings), the empty
  start and a still pause are cut, the camera pulls back more slowly at the end, the bun is warmer, and the turquoise
  matches the page. It was enlarged from the owner's 720 x 1280 copy to 1080 x 1920.
- It plays with its sound effects (owner: "Yes, turn the sound on for the first-launch video"), once, on the very first
  start. It mixes with music that is already playing. The 2 s video stays silent, and browsers play both silent.
- Known limit, accepted by the owner on 2026-12-24: on iPhone, `expo-video` plays sound even when the silent switch is on,
  and has no setting to change it.
- The safety timer that opens the app if a video never ends went from 8 s to 10 s, so a slow start cannot cut it off.
- The two videos together now add about 4.5 MB to the app.

## Update 2026-12-30
The owner reported that the opening is too quick and that the BaoFresh name and "Meet Bao" do not come up. Cause: they
are only in the 7 s video, which played once per phone; later starts played the older 2 s video.
- Every start now plays the 7 s video in full. The 2 s video is removed from the app (about 1.2 MB less).
- Sound stays on the very first start only, as before.
- With Reduce Motion on, a still panda shows with the name and "Meet Bao" for 2 s (was the panda alone for 1 s).
- Cost: each start from closed takes about 5 s longer before the app can be used.
