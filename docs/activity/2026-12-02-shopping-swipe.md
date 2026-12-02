# 2026-12-02 Shopping list: swipe to remove, scan now or later

## Done
- Owner request: swipe a shopping list line left to remove it. New `SwipeRow` component (React Native PanResponder and Animated, no new library). A short swipe shows a red Remove button; a long swipe removes at once. Screen readers get a "Remove" action. Lines are deleted from `shopping_items` (allowed for household members by the existing policy). A removed low-stock line returns only if the item runs low again.
- Owner request: "I've done the shop" asks "Scan receipt now" or "Later" instead of opening the receipt scan straight away.

## Next
- Owner tests on the phone.

## PRs
- Shopping swipe PR (this branch)
