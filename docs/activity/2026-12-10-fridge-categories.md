# 2026-12-10 Fridge categories for a full fridge

## Done
- Above 12 foods, the Home fridge shows each section closed with its name and a count ("Dairy · 5"). Tapping opens
  it in place to show its food; tapping again closes it.
- Sections with food going off today or tomorrow, or already expired, start open.
- Owner answers: limit 12, name and count only, open in place, urgent sections open by themselves.
- Domain: `fridgeShowsCategories`, `fridgeCategoriesOpenAtStart`, with tests. Config: `appConfig.fridgeCategories`.
- Decision 0019 updated.
- Checked in the web preview with 16 sample foods: Dairy and Produce opened by themselves, Meat & fish closed;
  tapping opened Meat & fish and the Egg tray and closed Dairy. Fixed a doubled Egg tray label found there.

## Not checked
- On a phone.
- A fridge with 12 or fewer foods was not reloaded (same labels as before).

## Next
- Owner review, then merge.
