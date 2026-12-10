# 2026-12-10 Fridge door: tap to open

## Done
- Home starts with the fridge shut ("Welcome back, <name>") and a lime "Open fridge" button. It stays shut until the
  person taps the door or the button; then it swings open over about 1.3 s (was 0.95 s, opening by itself).
- It shuts again when the app comes back from the background and from "Fridge" in the + menu.
- Reduce Motion: the door used to be skipped entirely, which is why the owner saw no door in Expo Go. Now the
  greeting still shows and the door fades away when tapped.
- Decision 0019 updated.
- Checked in the web preview with sample data: shut after 5 s, opens in about 1.3 s on tap, + → Fridge shuts it
  again; Reduce Motion forced on: flat door fading out.

## Not checked
- On a phone in Expo Go: use this PR's preview QR.

## Next
- Owner tests the PR preview, then merge.
