# Edge functions (to be built by Claude Code)

Keep each function thin: validate input, call the domain logic or the database, return. Business rules live in `packages/domain`.

| Function | Purpose | Milestone |
|---|---|---|
| `scan-fridge` | Receive a photo, call the vision model, return a structured item list for the confirmation screen | 3 |
| `scan-receipt` | Same for receipts (supports several photos per receipt) | 3 |
| `suggest-recipes` | Generate candidates from stock, then run them through the allergy filter in `packages/domain` before returning | 4 |
| ~~`join-household`~~ | Done as the Postgres function `join_household` (decision 0007) | 1 |
| ~~`delete-account`~~ | Done as the Postgres function `delete_my_account` (decision 0007) | 1 |
| `send-push` | Low-stock and expiry notifications (scheduled) | 5 |
| `pair-device` / `approve-device` | Device-code pairing for the fridge screen | 7 |

Rules for every function:
- The Claude API key and the service-role key are read from Supabase secrets, never from the request and never logged.
- Check the caller's JWT and household membership before doing anything.
- Enforce per-user and per-household rate and cost limits; log token counts (not content) to `audit_log`.
- Model names and prompt versions come from the shared config, not hard-coded strings.
- Do not store scan photos longer than the retention period in `docs/decisions` (owner to decide; default: delete after the user confirms the list).
- Return generic errors to the client; keep details in server logs without personal data.
