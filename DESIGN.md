# Fresh: design

Design source of truth: **Bento Electric**, chosen by the owner on 2026-12-03 (`docs/decisions/0013-bento-redesign.md`).
The design system and all 18 screens (HTML) are in `docs/design/bento/`. It replaces the tomato, basil and cream
design; those screenshots stay in `docs/design/screens/` for history only.

The design is **locked as a baseline**. Change it only as a deliberate update.

## Tokens
All in `packages/ui/src/tokens.ts`. Never hard-code colours in components.

| Token | Value | Use |
|---|---|---|
| background | #F5F5F2 | chalk canvas |
| surface | #FFFFFF | cards |
| tile | #ECECE8 | quiet tiles, inputs |
| border | #E0E0DA | 1px card borders |
| ink | #111211 | text, black focal tiles, primary buttons |
| muted | #5C5E5A | secondary text |
| lime | #BEF264 | Fridge Mode, live status, selected, accents on ink |
| success | #3F6212 | green text |
| amber, amberTint | #78350F on #FEF3C7 | expiring soon |
| danger, dangerTint | #BA1A1A on #FFDAD6 | errors, delete |

Type: **Space Grotesk** (headings, large numbers), **Inter** (body), **JetBrains Mono** (small capital labels). Touch
targets 48px (smaller only where the whole row is also tappable). Text meets 4.5:1 contrast (tested). Icons are stroke
SVGs. Only the floating bottom buttons have a shadow. Light only: the system also defines dark colours, which are not built.

## Screens
Sign-up: Welcome, Interactive tour, Household (1 of 4), Allergies (2, required), Health goals (3, optional), Tastes (4).
Core: Home, Scan and confirm, Receipt scan, Fridge stock, Update stock, Recipes, Cook, Steps, Shopping list, Savings,
Upgrade, Fridge Mode.

## Navigation
No tab bar (owner request 2026-12-10): pages other than Home show only a round **+** with quick actions (Update stock,
Add item, Cook, Fridge Mode) and a back arrow to Home in the header. Home has Scan, Shopping list and + (decision
0019). Settings opens from the header logo.

## Where the app differs from the Bento screens on purpose
- **Allergies:** Fish, Wheat and Gluten stay separate choices (the screens drop or merge them). Recipes say
  "allergy-checked" or "checked for all", never "safe" or "peanut-free".
- **Recipes:** a "Search your own recipe" box on top (no title or allergy badge, owner 2026-12-03), then a cuisine
  row above the list.
- **Shopping:** no prices; adding items and swipe to delete stay.
- **Health:** goals are a private note, not sent to the AI.
- **Numbers:** real data only. No calories until a nutrition source is chosen; shelf location is optional; no
  "most popular" or scan-limit claims on Upgrade. $3.99 and the 14-day trial are shown only; nothing is charged.
- **Photos:** the screens use stock photos; the app uses the food icons.
- **Home fridge:** drawn in the Firefly video's style (outlined pale doors, outlined handles, warm light on
  opening) in the household's chosen type and colour; picked in sign-up step 4 or Settings (owner 2026-12-16, 0022).
- **Welcome:** every app start plays the panda welcome video (5 s, tap to skip; a still waving panda under
  Reduce Motion), then Home with the fridge already open, or, signed out, a simple welcome: the waving panda on top,
  Log in and Sign up (both the email code step). The Bento welcome cards were dropped (owner 2026-12-16, 0021).

## Missing screens (design before building)
Built in Milestone 1 in the existing style, by owner decision (0007): sign-in with email, code entry, join a household, a minimal Settings with delete account. Still to design: permission explainers, empty states, error states, fridge-screen pairing.

Sign-in (Apple, Google, email code), Settings and profile (notifications, units, household members, data export, delete account, fridge screen pairing), camera and push permission explainers, empty states (first launch, no scan results), error states (scan failed, offline), join a household, and fridge-screen pairing.

## Rejected options
- Oak, marble and gold palette was trialled and **rejected**.
- Copying another calorie app's look was **rejected**.
