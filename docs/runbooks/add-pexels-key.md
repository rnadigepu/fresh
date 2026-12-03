# Add or rotate the Pexels API key (recipe photos)

The key lives only in Supabase secrets. Never paste it into chat, git, the app or `.env` files that ship.
Without it, recipes still work and show the food icons.

1. Sign in at pexels.com, open **Image & Video API**, and request a key (free). Pexels asks for a credit on each
   photo; the app shows "Photo: name / Pexels" on every recipe picture.
2. From the repo root run `node scripts/set-pexels-key.mjs` (add a project ref for staging or production) and paste
   the key at the hidden prompt.
3. Check it worked: `pnpm exec supabase secrets list` shows `PEXELS_API_KEY` (the value stays hidden).

New recipe ideas get photos from the next request; cached ideas (up to 6 hours) keep the icon until they are made
again. Free limits: about 200 searches an hour and 20,000 a month; each new set of ideas uses up to 8.
To rotate: create a new key, repeat step 2, then delete the old one at Pexels.
