# 2026-12-03 Fridge: expiry next to the amount

## Done
- Fridge stock: the All, Expiring and Low buttons are removed (owner request). Category buttons stay; tapping the selected one again shows everything.
- Each row now reads "250 g · Exp 12 Dec · Crisper · Low", or "No expiry date" when none is set, so the expiry sits right next to the stock. The days-left badge stays for items with a date.
- The bell opens the Fridge tab, where "Expiring soon" is already the first section.

## Checked
- Typecheck, lint, 124 domain and 28 UI tests.
- Browser with made-up data (temporary mock, never committed): rows, category on and off.

## Not checked
- On a phone. The date format follows the phone's language settings.

## PRs
- Fridge expiry line (this branch)
