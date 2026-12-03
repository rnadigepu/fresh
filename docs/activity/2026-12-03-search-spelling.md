# 2026-12-03 Recipe search: close spellings count as the dish

## What went wrong
- Searches with a spelling slip got the right recipe ("Omelette", "Panettone"), but the title did not contain the
  typed words, so the app said "We could not find ... This is the closest dish."

## Done
- `recipeMatchesSearch` (packages/domain) accepts close spellings: words up to 4 letters must be exact, up to
  7 letters 1 letter off, longer 2 letters off. Tests for typos that match and different dishes that must not.

## Checked
- 143 domain tests, typecheck.

## Not checked
- On a phone. The server uses the same rule only for its audit flag, so the redeploy is optional.
