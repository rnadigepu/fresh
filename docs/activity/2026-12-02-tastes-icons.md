# 2026-12-02 Change cuisines, choose food pictures, 21st.dev check

## Done
- Owner asked for three things.
  - **Change cuisines:** a shared tastes form, used by sign-up step 4 and a new Edit tastes screen (Settings > Tastes, and "Change my cuisines" on Recipes). PR #22.
  - **Choose a food picture:**
    - Migration `20261207010000_item_icon.sql` adds an optional `items.icon` (null means automatic).
    - `parseFoodIcon` and `itemIcon` in `packages/domain`, with a test; security test 39.
    - Update stock has "Change picture", with all 75 pictures and "Automatic". Every tile shows the chosen picture.
    - Applied to fresh-dev.
  - **21st.dev:** searched it for this app. Its catalogue is React web components (shadcn/Tailwind). The best matches (a cuisine chip picker, calorie and bento cards) scored about 0.5 and cannot run in a native Expo app. Useful later only for a marketing website.

## Next
- Owner tests both PRs.

## PRs
- #22 (cuisines); food pictures PR (this branch)
