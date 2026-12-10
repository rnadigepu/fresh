# 2026-12-10 Header and Home buttons

## Done
- Header: "Synced" is no longer shown. A red "Offline" pill still shows when changes cannot reach the household.
- Home: Scan, Shopping list and + show while the fridge is shut (before, they waited for the door to open). The
  unused door-open store is removed.
- Decision 0019 updated.
- Checked in the web preview with sample data: no "Synced"; buttons visible with the door shut; Shopping list opens
  from Home; other screens keep the dock.

## Not checked
- On a phone.
- Lint reports one existing error in `components/swipe-row.tsx` (untouched here; also on main).

## Next
- Owner review, then merge.
