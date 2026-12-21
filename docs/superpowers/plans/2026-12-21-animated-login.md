# Animated welcome and sign-in Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Welcome, sign-in and code screens on a drifting-bubble turquoise backdrop, a Log in / Sign up pill, a panda
that changes pose as you type, and the welcome video recoloured from black to turquoise.

**Architecture:** Two one-off Node scripts (pngjs + the Remotion ffmpeg) produce assets. In the app, a `Bubbles`
backdrop and a `Panda` (stacked pose images crossfaded with Reanimated) live in `features/welcome`; the auth screens
use them. No new dependencies.

**Tech Stack:** Expo SDK 58, Reanimated 4, pngjs, ffmpeg from `video/node_modules/@remotion/compositor-win32-x64-msvc`.

**Spec:** `docs/superpowers/specs/2026-12-21-animated-login-design.md`

## Global Constraints
- Theme tokens only (`colors` from `@fresh/ui`); never hard-code colours in app code. Scripts may use `#4FD8D2`
  (= `colors.background`) because they bake pixels.
- Ease-out only (`EASE_OUT`), UI moves under 300 ms; Reduce Motion: no drifting or sliding, fades stay.
- No new packages. Sign-in stays email code only; `sendSignInCode` / `verifySignInCode` unchanged.
- Never commit `video/` or `Mascott Panda/` (inputs stay outside git); never commit the mock supabase file.

## Review Focus
- Panda pose images must line up (same box, bottom-centred) or the crossfade jumps — check in preview.
- Screen readers: the panda and bubbles are decorative (`accessible={false}` / `importantForAccessibility="no"`),
  the pill is a `tablist` with selected state.
- Wrong code then retyping: sad pose must clear back to eyes-shut as soon as the person types again.
- Keyboard open on small phones: panda shrinks (120 px) so the field and button stay visible.
- Video file size stays near the original (~1.2 MB); sound kept.

---

### Task 1: Cut panda poses

**Files:** Create `scripts/cut-panda-poses.mjs`; output `apps/mobile/assets/mascot/panda-{wave,look,blink,happy,surprised,sad}.png`.

- [ ] Script: read each source from a folder given as argv[2]; for the 2×2 sheet "Happy to angry.png" split into
  quadrants (TL happy, TR surprised, BL sad). Flood from the image edges through pixels with max(r,g,b) ≤ 8 and make
  them transparent; crop to the opaque box; pad onto a square-ish 560×600 canvas, bottom-centred, scaled so every
  panda has the same height (box-filter downscale).
- [ ] Run it; view each output on turquoise; outline intact, no black halo.
- [ ] Commit `feat: panda poses cut from the owner's art`.

### Task 2: Recolour the welcome video

**Files:** Create `scripts/tint-welcome-video.mjs`; modify `apps/mobile/assets/video/welcome.mp4`; modify
`apps/mobile/src/features/welcome/intro-video.tsx` (stage `backgroundColor: colors.background`, comment updated).

- [ ] Script: ffmpeg → PNG frames in a temp dir; per frame flood from edges through max ≤ 95, screen-blend over
  turquoise weighted by smoothstep(8, 95, L); ffmpeg back to h264 (crf 20, yuv420p, 24 fps) with the original audio
  copied.
- [ ] Check frames at 0.5 s, 2.5 s, 4.5 s; duration still 5.04 s; audio stream present.
- [ ] Commit `feat: welcome video on turquoise instead of black`.

### Task 3: Bubbles and Panda components

**Files:** Create `apps/mobile/src/features/welcome/bubbles.tsx`, `apps/mobile/src/features/welcome/panda.tsx`;
modify `apps/mobile/src/components/step-screen.tsx` (optional `backdrop?: ReactNode`, drawn absolutely behind content).

**Interfaces — Produces:**
- `export function Bubbles(): JSX.Element` — absolute-fill, pointerEvents none, ~7 white circles (opacity 0.12–0.25,
  sizes 40–160) drifting on slow repeating sine paths (8–14 s); still under Reduce Motion.
- `export type PandaPose = 'wave' | 'look' | 'blink' | 'happy' | 'surprised' | 'sad'`
- `export type PandaMood = { focus: 'none' | 'email' | 'code'; typing: boolean; error: boolean; done: boolean }`
- `export function pandaPose(m: PandaMood): PandaPose` — done→happy; error→sad; code→blink; email→look; else wave.
- `export function Panda({ pose, size }: { pose: PandaPose; size: number }): JSX.Element` — all six images stacked,
  the shown one at opacity 1 (180 ms ease-out crossfade); a small bob (translateY ±3) on each pose change unless
  Reduce Motion; idle blink every ~4 s when pose is `look` or `wave` (blink image for 140 ms).

- [ ] Write the three, type-check `npx tsc --noEmit` clean.
- [ ] Commit `feat: drifting bubbles and a panda that changes pose`.

### Task 4: Screens

**Files:** modify `apps/mobile/src/app/(auth)/welcome.tsx`, `sign-in.tsx`, `verify.tsx`.

- [ ] Welcome: `Bubbles` behind, `Panda pose="wave"` replaces the image (keep the rocking hello), buttons pass
  `?mode=login|signup` to `/sign-in`.
- [ ] Sign-in: `StepScreen backdrop={<Bubbles/>}`; a pill toggle "Log in | Sign up" (tablist, sliding thumb 220 ms
  ease-out) sets title "Welcome back" / "Create your account" and button "Email me a code"; panda (160 px, 120 px when
  focused) above the field using `pandaPose`; fields stagger in with `staggerIn`.
- [ ] Verify: same backdrop; panda `blink` while the code field is focused, `sad` on error until the next keystroke,
  `happy` when verify succeeds (hold 400 ms is not needed: the session change navigates on its own).
- [ ] Type-check and lint the changed files.
- [ ] Commit `feat: animated welcome, log in / sign up switch and panda on the code screen`.

### Task 5: Check, docs, PR
- [ ] Web preview (mock supabase from scratchpad): welcome, toggle, typing email, wrong code; screenshots. Restore the
  real `supabase.ts` and `cmp` before committing.
- [ ] Docs: `docs/decisions/0028-animated-sign-in.md`, DESIGN.md bullet, DECISIONS row 37, activity log
  `docs/activity/2026-12-21-animated-login.md`. Commit `docs: ...`.
- [ ] Push, open PR with the template.
