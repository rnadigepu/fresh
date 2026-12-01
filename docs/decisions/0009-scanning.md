# 0009 Scanning (Milestone 3)

- Status: accepted
- Date: 2026-12-02
- Deciders: owner, Claude Code

## Owner decisions
1. **Start on the cheaper model** and move up if accuracy is not good enough: scans use `claude-haiku-5-5` at low effort, set in `packages/config` (`ai.scanModel`, `ai.scanEffort`). Moving to `claude-sonnet-5-5` or `claude-opus-5-5` is a one-line config change plus an evaluation run (`docs/evals`).
2. **Never store scan photos.** They are shrunk on the phone, sent once to the scan function, passed to the model, and dropped in the same request. Nothing to delete later.
3. **Build before the API key exists.** Without `ANTHROPIC_API_KEY`, the function returns a recorded sample answer marked `mock: true`, and the app shows a "Sample result" banner. Adding the key (runbook `add-anthropic-key.md`) switches to real reading with no code change.

## Technical decisions
- **One `scan` edge function** for fridge photos (1 photo) and receipts (up to 4, from config), instead of the two planned in `supabase/functions/README.md`.
- **The function stays thin and returns the model's answer.** The app checks it with `normaliseScanResult` in `packages/domain`, so the scan rules exist in one place and are unit-tested. Structured output (`output_config.format`) guarantees the JSON shape; the domain still checks every value (units, quantities, categories, confidence, prices, dates) and flags anything guessed.
- **Prompt versioned** in `supabase/functions/scan/prompt-v1.ts`; `promptVersion.scan` in config. Changing it is a reviewed change with an evaluation run.
- **Confirm, then save in one transaction.** `confirm_scan` restocks matched items and adds new ones (up to 60 lines), retry-safe through client ids. A fridge photo records `scan_confirmed`; a receipt records `bought`.
- **Matching** a scanned name to a fridge item ignores sizes, case and plurals ("Milk 1L" = "Milk"). Anything else becomes a new item, so the person can rename it.
- **Expiry**: when the scan shows no date, an estimate by food type is used and shown with "~".
- **Cost controls**: photos shrunk to 1600 px JPEG on the phone; low effort; a safety cap of 200 scans per household per month (`limits.maxScansPerHouseholdPerMonth`, not a plan limit); token counts per scan in `audit_log` (never photo content or item names); plus the monthly spend limit the owner sets in the Anthropic console.
- **Receipt prices** are stored as each item's `last_price_cents`, for future shopping estimates.

## Not done yet
- Evaluation photos (`docs/evals`) need real fridge photos and receipts from the owner.
- The front-camera auto-capture for the fridge screen is Milestone 7.
- Barcode scanning is out of scope for v1 (backlog).
