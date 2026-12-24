# 2026-12-21: Animated welcome and sign-in

## What was done
- Merged PRs 70, 71, 73 and 72 (stacked PRs rebased onto main; DECISIONS rows 35 and 36 both kept). Applied the
  custom magnets migration to fresh-dev.
- Owner asked for a login like a smooth reference short. Built without new packages:
  - Drifting bubbles behind the welcome, email and code screens.
  - Log in | Sign up pill on the email screen.
  - Panda that changes pose as you sign in (six poses cut from the owner's drawings).
  - Welcome video recoloured from a black room to turquoise, matching the screen around it.
- Design: `docs/superpowers/specs/2026-12-21-animated-login-design.md`; plan:
  `docs/superpowers/plans/2026-12-21-animated-login.md`.

- Owner feedback on the welcome video: tap no longer skips it; the dark shade under the fridge is gone; it is now
  1080 x 1920, sharpened, with a higher quality encode.

- Owner then saw a flicker on the fridge's top edge and asked for the same fridge as Home: the video is replaced by
  a drawn welcome animation (the Home fridge opens, the panda pops up and waves hi). Video and its script removed.

## Decisions
- 0028: animated welcome and sign-in (DECISIONS row 37). Rive and Skia left for later: no rigged panda exists.

## Checked
- tsc clean, lint clean on changed files.
- Web preview at phone size: video plays on turquoise with no visible edge; welcome panda and bubbles; Sign up opens
  the pill on Sign up; panda watches the email box, is sad at a bad email, back to watching on typing; code screen
  eyes shut, sad at a wrong code, eyes shut again on typing, happy at the right code (mock sign-in).

- Second pass: tapping the video twice early on does not skip it; it plays to the end at 1080 x 1920 and then shows
  the welcome screen. Frames checked by eye: no dark shade, no loose specks.

- Welcome animation in the web preview at phone size: the closed four-door fridge matches Home; the doors stop open
  and stay in view; the panda and "Hi!" show inside; then the welcome screen. tsc and lint clean; UI tests 39 pass.

## Not checked
- On a phone: smoothness of the bubbles while typing, the welcome animation on a phone (3D door swing and timing), and under
  Reduce Motion.
- Real email codes (preview used a mock).

## Next
- Owner tries it on the phone.
- Shopping list pad widget (paused for this).
