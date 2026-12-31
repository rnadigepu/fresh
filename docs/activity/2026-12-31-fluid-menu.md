# 2026-12-31: Apple-style + menu

## Done
- New + menu, `apps/mobile/src/components/quick-actions.tsx`, as in the preview the owner approved.
- Fixed while testing: a very fast double tap left a faint panel on screen.
- Tried in the web preview with sample data: open, close, tap outside, press and slide, fast double tap, Home and
  other pages.

## Decisions
- Decision 0036 (row 45).

## Found
- `pnpm lint` from the repo root, which GitHub also runs, reports success without checking the app. Running ESLint
  directly shows old errors in `bottom-sheet.tsx` and `savings.ts`. Not fixed here.

## Not checked
- A real phone, haptics, a screen reader, Android's back button and Reduce Motion.

## Next
- Owner tries the menu on a phone.
