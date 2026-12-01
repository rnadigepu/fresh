# Add or rotate the Anthropic API key (scanning)

The key lives only in Supabase secrets. Never paste it into chat, git, the app or `.env` files that ship.

1. In the Anthropic console, create a key for this project and **set a monthly spend limit first**.

**Easiest:** from the repo root run `node scripts/set-anthropic-key.mjs` (add a project ref for staging or
production) and paste the key at the hidden prompt. It stores the key and deletes its temporary file. Then go to step 5.

**By hand:**

2. Create a temporary file `supabase/.env.secrets` (git-ignored) containing one line:
   `ANTHROPIC_API_KEY=<your key>`
3. From the repo root, run:
   `pnpm exec supabase secrets set --env-file supabase/.env.secrets`
   (add `--remote=<project-ref>` for staging or production).
4. Delete `supabase/.env.secrets`.
5. Check it worked: `pnpm exec supabase secrets list` shows `ANTHROPIC_API_KEY` (the value stays hidden).

The scan function picks the key up on its next request; no redeploy is needed. Until a key is set, scans return a
clearly marked sample result. To rotate: create the new key, repeat steps 2 to 4, then delete the old key in the console.
