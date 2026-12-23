# 0029: One motion style across the app

Date: 2026-12-23. Status: proposed (owner request; waiting for the owner's review).

## Context
The owner asked to make the app easy to use, with premium animation "from opening till closing the app", showing all
features. Motion was uneven: some sheets popped, lists appeared at once, and saving often gave no sign it had worked.

## Decision
- **Shared pieces** instead of one-off animations: `Rise`, `Arrive`, `GrowBar`, `FillBar`, `ListSkeleton`, `EmptyState`
  (`components/motion.tsx`), `BottomSheet` and `toast`. Short, ease-out, and they never make anyone wait.
- **Reduce Motion:** movement is dropped; fades stay.
- **Leaving:** phones do not let an app animate after it is closed. The closest thing is a sleeping panda while the app
  is in the background and a wave on the way back. As a side effect the app switcher should show the panda, not food.
- **Tour** covers every main feature in six slides and can be opened again from + on Home.
- **Wording fix:** Update stock and recipe pages said low food goes on the shopping list even when the household has
  that switched off (0026). They now say it only when it is on.
- No new packages, so it ships as an app update.

## Approaches considered
- `react-native-gesture-handler` for the sheets: smoother drags under load, but needs a new app build.
- Reanimated's `entering` for rows: on the web preview it lifts rows out of the page and the list collapses, so the
  pieces use plain shared values.

## Consequences
- The Add a magnet sheet keeps its old look until the retro magnets change (PR 75) is merged, to avoid a clash.
