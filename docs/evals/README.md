# Evaluation set (scanning)

Before changing the scan model, the prompt (`supabase/functions/scan/prompt-v*.ts`) or the effort level, run the
scan on this set and compare with the expected lists.

## What goes here
- `fridge/` and `receipt/`: real photos the owner is happy to keep in the repo (no faces, names, card numbers or
  addresses; crop receipts above the payment section).
- One `<photo>.expected.json` next to each photo: the items a careful person would list, in the same shape the
  model returns (`name`, `quantity`, `unit`, `category`).

## How to judge
For each photo: items found that are really there, items missed, items invented, and wrong amounts. A change
ships only if it does not make any of these worse on the set. Record results in the PR.

## Status
Empty. The owner adds 5 to 10 fridge photos and 5 to 10 receipts once real scanning is switched on.
