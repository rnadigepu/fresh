# Animated welcome and sign-in (short design)

Owner request 2026-12-21: login and sign-up as smooth as a reference short ("Login Screens Have NEVER Looked This
Smooth"), with the panda reacting while you type, a smooth log in / sign up switch, a moving background, and no black
background: the same turquoise as the Fridge page. Owner approved the design below ("Sure run it").

## Why
The first minute in the app should feel polished and alive, not a plain form.

## Goals
- Welcome, sign-in and code screens share one living turquoise backdrop: soft bubbles drifting slowly.
- One sign-in screen with a sliding "Log in / Sign up" pill. Both use the same email code; only the words change.
- The panda reacts: looks at the email field while you type, blinks now and then, closes its eyes while you type the
  code ("not peeking"), looks sad at a wrong code or email, happy when the code works.
- The welcome video plays on turquoise instead of black.
- Reduce Motion: no drifting, no slides; poses still change with plain fades.

## Non-goals
- No passwords (sign-in stays email code only).
- No Rive or Skia, no new native modules: ships as an app update, works on web preview.
- No new mascot art. Only the owner's existing poses are used.

## Approaches considered
1. **Rive panda + Skia background** — smoothest eye tracking, but needs a rigged panda made in the Rive editor (none
   exists), two native modules and a new app build. Rejected for now.
2. **Lottie panda** — same problem: no animated panda file exists.
3. **Pose pictures crossfaded with Reanimated, bubbles as animated views** (picked) — uses the owner's own poses,
   free, no new build, runs on web.

## Decided
- Poses come from `Mascott Panda/`: Blinking (eyes shut), looking left, HI (wave), and the 2×2 sheet "Happy to angry"
  (happy, surprised, sad, angry). A script cuts each from its black background (flood from the edges, keeping the
  panda's dark outline) into `apps/mobile/assets/mascot/`.
- There is no "hands over eyes" pose, so the code screen uses the eyes-shut pose.
- Video: a script recolours the dark room to turquoise frame by frame (flood from the edges through dark pixels,
  screen-blended over turquoise so the fridge glow stays as soft light); sound is kept. The stage behind it becomes
  turquoise.
- Which pose shows is a small pure function (`pandaPose`). It is screen behaviour, not a business rule, so it lives in
  the app next to the panda component; the app has no test runner, so it is checked by type-check and preview.

## Left to the builder
Bubble count, sizes and speeds; exact timings (within DESIGN.md motion rules: ease-out, under 300 ms for UI).
