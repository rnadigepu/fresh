# Security and privacy

This app holds household data, allergies, optional health conditions and photos of people's kitchens. Treat all of it as sensitive.

## Non-negotiables
1. **No secrets in the app or in git.** Anything with `EXPO_PUBLIC_` is public. AI keys and the service-role key live only in Supabase secrets. CI runs a secret scan.
2. **RLS on every table**, with a test in `supabase/tests/` proving an outsider cannot read or write it. The `anon` role has no table access.
3. **Allergy filtering is enforced in code** (`domain/allergens`) and tested. Unknown allergen data is treated as unsafe.
4. **Health data is optional, minimal and never logged.** Not in analytics, crash reports, audit logs or prompts beyond what a feature needs.
5. **No medical claims.** Calories and savings are labelled as estimates. Show "check labels" next to allergy-related results.
6. **Account deletion** removes the user and cascades their household data when they are the last member (Apple requires in-app deletion). Test it.
7. **Scan photos** (and the fridge-front photo) are never stored; magnet cut-outs are the only kept images, private to the household (decision 0020). Scan photos are deleted after the user confirms the list unless the owner sets a different retention (see `packages/config`). Never use them for training or share them with third parties beyond the AI provider needed to read them; say so in the privacy policy.
8. **Least privilege:** the app uses the anon key plus the user's session; only edge functions use the service role, and only where needed.

## Fridge screens
A paired device gets a limited, revocable session through device-code pairing. It never receives a password. The owner can see and revoke devices (`devices` table). The screen is visible to anyone in the kitchen, so hide health conditions and calorie goals there by default.

## Before launch (owner and Claude Code)
- Privacy policy and terms, written for the data actually collected (get legal review).
- App Store privacy "nutrition labels" and Google Play data safety form filled accurately.
- Penetration-style review of every RLS policy and every edge function.
- Rate limits on auth and scan endpoints.
- Backups on, and a restore tested (`docs/runbooks/restore-backup.md`).
- Dependency audit (`pnpm audit`) with no unreviewed high issues.

## Reporting and incidents
See `docs/runbooks/incident-response.md`. If personal data may have been exposed, the owner must be told immediately; notification duties vary by country (owner to get advice).
