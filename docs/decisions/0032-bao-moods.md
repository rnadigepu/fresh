# 0032: Bao's moods at key moments

Date: 2026-12-30. Status: proposed (owner request; waiting for the owner's review).

## Context
The owner supplied 12 see-through GIFs of Bao, one per mood, and asked where they would make the app feel more alive.

## Decision
- **Yum:** the "Enjoy your meal" pop-up, instead of a check mark.
- **Celebrate:** a short pop-up after food from a scan is saved, and Food Rescued once something was rescued this month.
- **Sad:** a photo that could not be read, or the app could not load.
- **Sleeping:** while the app is in the background, and on an empty shopping list.
- **Curious:** the empty fridge and empty recipes pages.
- **Surprised:** small, beside a new "Eat today" card on Fridge stock. It names only food whose date is today. Food past
  its date is never named there; the rule and its tests are in `packages/domain`.
- One moving Bao at a time. Each GIF plays twice, then rests (`scripts/prepare-bao-moods.mjs`). Reduce Motion shows a
  still picture.
- Not used: happy, laughing, thinking and love (the app already covers those moments), and angry, which could feel
  like telling people off about waste.

## Consequences
- The app download grows by about 2.9 MB. No new packages.
- The drawings have dark, hard edges, so they belong on light colours. On the dark Food Rescued tile Bao sits on a
  turquoise circle.

## Update 2026-12-30
Owner: "Use the waving Bao at this page as well" (the welcome page with Log in and Sign up).
- The owner's wave GIF replaces the still panda that rocked there. It keeps waving: the page loads under the 7 s opening
  video, so two plays would be over before anyone sees them. Reduce Motion shows a still picture. About 0.5 MB more.
