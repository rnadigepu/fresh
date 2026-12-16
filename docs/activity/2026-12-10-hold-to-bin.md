# 2026-12-10 Hold a food to bin it

## Done
- A short hold (350 ms) on a food in the Home fridge, or on the egg tray, opens a sheet: "Bin it (waste)" or
  "Used up", then how much, and for the bin "Are you sure?".
- Owner answers: Home fridge only; menu with Bin and Used up; ask "Are you sure?" for the bin; ask how much.
- Domain: `portionChoices(balance, dimension)` (all, half, a quarter, or one for counted food), with tests.
- All of it uses `remove_item` (the food leaves the fridge); part uses `record_stock_change`. Reasons are
  `thrown_away` and `used_up`, so savings and waste stay right.
- The sheet is in-app rather than the phone's pop-up, so it also works in the web preview.
- Decision 0019 updated.
- Checked in the web preview with sample data: half the yogurt binned (-250 g, thrown away); all the butter binned
  (remove_item, off the fridge); a quarter of the chicken used up (-150 g, no confirm); a tap still opens Update stock.

## Not checked
- On a phone (the hold was simulated in the preview). The egg tray hold was not tried.

## Next
- Owner review, then merge.
