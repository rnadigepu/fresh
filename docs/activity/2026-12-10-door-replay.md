# 2026-12-10 Fridge door replay

## Done
- The Home door now plays when Home is actually on screen and the fridge look has loaded, not behind the
  "Make it your fridge" screen.
- It plays again each time the app comes back from the background (Home stays loaded there). Not on tab switches.
- + menu on Home: "Fridge" now closes the door and plays the opening again, instead of opening the Fridge list.
  The Fridge list stays reachable from the Fridge tab on other screens.
- Checked in the web preview with sample data: first open, simulated leave and return, and + → Fridge.

## Why
The owner could not see the door opening in Expo Go (owner report 2026-12-10).

## Not checked
- On a phone in Expo Go: this PR's preview QR is the way to check it.

## Next
- Owner tests the PR preview in Expo Go, then merge.
