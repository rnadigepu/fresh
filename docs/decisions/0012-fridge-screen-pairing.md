# 0012 Fridge screen mode: pairing and behaviour (Milestone 7)

- Status: accepted
- Date: 2026-12-02
- Deciders: owner, Claude Code

## Owner decisions
1. **Build now, no trial week** (the build plan suggested a plain web view on an old phone first).
2. **Target both Android and iPhone**; the owner has not chosen the old phone yet.
3. **Fridge screen scan does receipts and food photos.** Barcode stays in the backlog.

## Technical decisions
- **Pairing without anyone's email or password.** The old phone uses Supabase anonymous sign-in, enabled on the hosted project via `supabase/remote-auth`. It claims a 6-character code made on a person's phone (Settings > Fridge screens), valid 10 minutes and usable once. The code is entered by hand; a QR code was not needed, because the person's phone shows the code large.
- **Role `device`.** A screen joins the household as a `device` member. It can read the household and change stock and the shopping list. It cannot change people's allergy answers, see health data, invite people, add screens, or create or join households. These limits are enforced by the database: guards on `households` and `household_members` inserts, `is_household_person` in the people policies, and health stays with `can_manage_health`. Security tests 34 to 38.
- **Unpairing.** Only the owner can unpair (`revoke_device`). The screen's membership and its anonymous account are deleted at once. The screen itself can only disconnect locally.
- **Same app, own home screen.** A screen opens `fridge-screen`, never the tabs, Settings or sign-up. Shared screens (scan confirmation, shopping, recipes, update stock) work for both.
- **Always on:** keep awake while the screen is open; a dark overlay from 22:00 to 06:00 until touched (2 minutes); content shifts up to 4 px every 3 minutes against burn-in; a heartbeat every 5 minutes shows "last seen" to the owner.
- **Sync and offline:** a pill shows Synced, Syncing or Offline with the last sync time. Edits get their id once and retry every 20 seconds, so a resend is never double-counted. Edits waiting to send show immediately. The queue is in memory, so a restart while offline loses unsent edits (a stored queue is a later step).
- **Scan an item** opens the front camera (un-mirrored) with Receipt and Food modes. A 3-second countdown takes the photo hands-free, and there is a manual shutter. Receipts take up to 4 photos. A read that finds nothing asks for a retake. Results go to the normal confirmation list.
- **"Used it" and "Threw it out"** set the item to zero with `used_up` or `thrown_away`, so savings and waste stay right. The item stays in the fridge list and goes on the shopping list.

## Not done yet
- Auto-capture that detects a steady receipt in frame (the countdown stands in for it).
- A stored offline queue; brightness control (the overlay dims instead); a stated minimum OS version, to be set from Expo SDK 58 requirements when choosing the test phone.
- The 24-hour on-charger run, which needs the owner's old phone.
