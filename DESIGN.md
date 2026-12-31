# BaoFresh: design

Design source of truth: **Fresh Splash**, a turquoise, rounded, playful theme chosen by the owner on 2026-12-17
(`docs/decisions/0023-fresh-splash-theme.md`), in the style of the Waterllama app the owner pointed to (style only:
none of its art or characters). It replaces **Bento Electric** (2026-12-03, decision 0013); the Bento screens in
`docs/design/bento/` still define layouts, and their colours and fonts no longer apply.

The design is **locked as a baseline**. Change it only as a deliberate update.

## Tokens
All in `packages/ui/src/tokens.ts`. Never hard-code colours in components.

| Token | Value | Use |
|---|---|---|
| background | #4FD8D2 | turquoise screens |
| surface | #FFFFFF | cards |
| tile | #E3F8F6 | quiet tiles, inputs |
| border | #CDEFEB | 1px card borders |
| ink | #0C2B2A | dark teal: text, focal tiles, primary buttons |
| muted | #1E4E4B | secondary text |
| lime | #FFD43B | the accent, now sunny yellow (token name kept): selected, live status, Sign up, Scan |
| success | #14532D | green text |
| amber, amberTint | #6B2A06 on #FEF3C7 | expiring soon |
| danger, dangerTint | #8B1010 on #FFDAD6 | errors, delete |

Text on turquoise is always dark teal: white on turquoise fails 4.5:1. Corners are rounder (radii 10 / 16 / 22 / 28).

Type: **Nunito** (rounded; Black for headings and large numbers, Medium to ExtraBold for text), **JetBrains Mono**
(small capital labels). Touch targets 48px (smaller only where the whole row is also tappable). Text meets 4.5:1
contrast (tested). Icons are stroke SVGs. Only the floating bottom buttons have a shadow. Light only.

## Screens
Sign-up: Welcome, Interactive tour, Household (1 of 4), Allergies (2, required), Health goals (3, optional), Tastes (4).
Core: Home, Scan and confirm, Receipt scan, Fridge stock, Update stock, Recipes, Cook, Steps, Shopping list, Savings,
Upgrade, Fridge Mode.

## Navigation
No tab bar (owner request 2026-12-10): pages other than Home show only a round **+** with quick actions (Update stock,
Add item, Cook, Fridge Mode) and a back arrow to Home in the header. Home has Scan, Shopping list and + (decision
0019). Settings opens from the header logo: Bao's bun face, as in the app icon (0033).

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
- **Fridge magnets and sticky note:** hold a magnet or the yellow sticky note for a moment, then drag it; it lands
  wholly on the door under it and never over "Open fridge". Tap the note to write on it (80 characters, everyone in
  the household sees it). A quick tap on a magnet still opens the fridge. Fridge screens show both but cannot
  change them (owner 2026-12-16, 0024). While a magnet is held it wiggles and a red X shows at the top of the
  fridge; let go over the X (centre over it) and confirm to remove the magnet. No wiggle under Reduce Motion
  (owner 2026-12-18).
- **Fridge widgets:** small white pads on the door, tilted a little, moved like the note (0025). Settings >
  Fridge widgets shows or hides each; dropping one on the X hides it. **Eat me first** shows the food that goes off
  soonest (never food past its date) with a Today / Tomorrow / N days pill, red for today and tomorrow; tap to open it.
- **Your own magnets:** the round + next to "Open fridge" opens **Add a magnet**: put back a hidden widget, or add
  a food sticker (on its food tint), a word magnet (8 toy colours, up to 24 characters) or a round photo magnet. Up to
  12; each moves like the note and comes off at the X with no check (owner 2026-12-20, 0027).
- **Welcome:** every app start plays the owner's 7 s BaoFresh video on turquoise, always to the end, so the name and "Meet
  Bao" show each time; sound only on the very first start on a phone (owner 2026-12-30, 0028). Then Home with the
  fridge already open, or, signed out, a simple welcome: the waving panda on top,
  Log in and Sign up (both the email code step). The Bento welcome cards were dropped (owner 2026-12-16, 0021).
- **Animated sign-in:** the welcome, email and code screens float soft white bubbles behind them. The email screen has a **Log in | Sign up** pill (same code; only
  the words change). The panda reacts: watches the email box (blinking now and then), shuts its eyes while the code is
  typed, looks sad at a bad email or wrong code until you type again, smiles when the code works. Reduce Motion: no
  drifting or hops, fades stay (owner 2026-12-21, 0028).
- **Motion everywhere** (owner 2026-12-23, 0029): cards and list rows rise in one after another and glide when the
  order changes; the + turns into a cross and its actions rise out of it; every sheet slides up over a dimmed page and
  closes by dragging down or tapping outside; bars grow and the month's money counts up; short messages ("Butter
  updated") drop in at the top, and one with a button, such as Undo, rises at the bottom just above the floating
  buttons (owner 2026-12-31); loading shows soft placeholder rows; empty pages show Bao. Under 350 ms each
  (charts 500 ms), and nothing waits for it. Reduce Motion: fades only.
- **Swiped rows** (owner 2026-12-31, 0035): the row stays under the finger and rests open on Used up (yellow) and Bin
  (red), or Delete on the shopping list. A long swipe or flick does the last one: its colour fills the row and the
  phone ticks first. One row open at a time.
- **Leaving and coming back:** Bao sleeps on turquoise while the app is in the background; back after more than
  10 seconds, he waves and the page fades in. Not on paired fridge screens.
- **Tour:** six slides (Fridge, Scan, Cook, List, Rescued, Fridge Mode); swipe, tap a bar or Next. People already set
  up open it from + > Explore the app on Home, with **Try it now** on each slide.
- **Steps:** the phone stays awake while cooking.
- **Scan page** (owner 2026-12-30): turquoise like Home, with the camera in a white card. Words over the camera always
  sit on a pale or dark pill, so they read over any picture. Until the camera is allowed, Bao waves above "Allow
  camera".
- **Bao while you wait** (owner 2026-12-30, 0031): Chef Bao stirs a pot while recipes are found; Bao crawls back and forth
  while a photo is read and while the app loads after sign-in. Always on turquoise (his own turquoise card
  over the scan camera). Short waits keep placeholder rows. Reduce Motion: a still picture.
- **Bao's moods** (owner 2026-12-30, 0032): yum on "Enjoy your meal"; confetti after a scan is saved and on Food Rescued
  once something was rescued this month; sad for unreadable photos and load errors; asleep when the app is left and on an
  empty shopping list; waving (all the time) on the welcome page; curious on the empty fridge and recipes pages; surprised, small, beside "Eat today" on Fridge
  stock. One moving Bao at a time; he plays twice, then rests. On light colours only. Reduce Motion: a still picture.

## Missing screens (design before building)
Built in Milestone 1 in the existing style, by owner decision (0007): sign-in with email, code entry, join a household, a minimal Settings with delete account. Still to design: permission explainers, empty states, error states, fridge-screen pairing.

Sign-in (Apple, Google, email code), Settings and profile (notifications, units, household members, data export, delete account, fridge screen pairing), camera and push permission explainers, empty states (first launch, no scan results), error states (scan failed, offline), join a household, and fridge-screen pairing.

## Rejected options
- Oak, marble and gold palette was trialled and **rejected**.
- Copying another calorie app's look was **rejected**.
