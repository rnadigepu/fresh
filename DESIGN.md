# Fresh: design

Design source of truth: the prototype canvas
https://claude.ai/artifact/F91xLmH1AgX39K6jgPidYY

The design is **locked as a baseline**. Change it only as a deliberate update. The screens were not visually checked after being written, so expect small layout fixes during the build.

## Tokens
| Token | Value | Use |
|---|---|---|
| tomato | #C73E1D | primary action, alerts |
| basil | #1F6B4A | secondary action, success, active tab |
| butter | #F6C445 | highlights, scan button, calorie ring |
| cream | #FFF6EA | app background |
| ink | #2A1B14 | text |
| muted | #6E5B4E | secondary text |
| border | #EBDCCB | card borders |
| alert tint | #FDE3D8 | low stock background |
| warn tint | #FCE7A8 | use-soon background |
| ok tint | #DDF0E4 | fresh background |

Type: **Fraunces** (headings, large numbers) and **DM Sans** (body). Touch targets at least 44px. Text must meet 4.5:1 contrast. Icons are stroke SVGs, no emoji in the UI.

Implement these as theme tokens in one file. Never hard-code colours in components.

## Screens (18)
Sign-up and onboarding:
1. Welcome ("Stop throwing out food you already bought")
2. Interactive tour (Scan, Fridge, Cook, Shop tabs)
3. Household and diet (step 1 of 4)
4. Allergies and foods to avoid (step 2, required)
5. Health needs, calorie goal, show-calories switch (step 3, optional)
6. Tastes and kitchen: cuisines, always-stocked items, cooking time and confidence (step 4)

Core loop:
7. Home dashboard (calorie ring, macros, use-before-it-spoils, savings, loop strip)
8. Scan and confirm (fridge photo, editable list)
9. Receipt scan
10. Inventory (fridge list, low-stock banner, update and add buttons)
11. Update stock (item switcher, unit picker, stepper, exact amount, reason, expiry)
12. Recipe ideas
13. Cook view (ingredients with kcal, deduction preview)
14. Recipe steps (timer)
15. Shopping list
16. Savings and waste
17. Upgrade (paywall)
18. Fridge screen mode (old phone on the fridge door; built in Milestone 7)

## Navigation
Bottom bar: **Home, Fridge, Scan (raised gold button), Recipes, Savings**. The shopping list is reached from the fridge low-stock banner and from the loop strip. (The prototype used a four-tab bar on some screens; unify to this five-item bar in the build.)

## Missing screens (design before building)
Built in Milestone 1 in the existing style, by owner decision (0007): sign-in with email, code entry, join a household, a minimal Settings with delete account. Still to design: permission explainers, empty states, error states, fridge-screen pairing.

Sign-in (Apple, Google, email code), Settings and profile (notifications, units, household members, data export, delete account, fridge screen pairing), camera and push permission explainers, empty states (first launch, no scan results), error states (scan failed, offline), join a household, and fridge-screen pairing.

## Known prototype gaps to fix in the build
- Tapping a fridge row should open Update stock on **that item** (the prototype always opens Milk).
- The bottom bar differs between older and newer screens; unify it.
- All numbers (calories, savings, prices) are placeholders. Prices show as `[YOUR PRICE]`.
- Food images are coloured shapes; real photos come later.
- Screenshots of every screen live in `docs/design/screens/` (01-Welcome to 18-FridgeScreen). Headings in them use a fallback serif; the real font is **Fraunces**. A few hero titles (Recipes, Cook, Paywall) touch the decorative circles in the screenshots; give titles safe padding in the build.

## Rejected options
- Oak, marble and gold palette was trialled and **rejected**.
- Copying another calorie app's look was **rejected**. The dashboard borrows only common patterns (calorie ring, macro bars) with a fridge-first twist.
