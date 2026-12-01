# Release process

## Versioning
Semantic versions in git tags: `v1.0.0`. The tag is what triggers a release build. `CHANGELOG.md` is generated from commit messages at each tag.

## Normal release
1. All work is merged to `main` through reviewed PRs; CI is green.
2. Apply new migrations to **staging**, run `supabase/tests`, test the app against staging.
3. Run the manual device checklist in `TESTING.md`.
4. Update `CHANGELOG.md`; bump the version; tag `vX.Y.Z` and push the tag.
5. The release workflow verifies, then EAS builds iOS and Android. A protected `production` environment needs the owner's approval before store submission.
6. Apply migrations to **production before** releasing the app version that needs them (migrations must be backwards compatible with the previous app version).
7. TestFlight / internal testing first; then staged rollout (for example 10%, 50%, 100%) while watching crash reports.

## Over-the-air updates
JavaScript-only fixes may ship through Expo updates to staging first, then production. Anything touching native code, permissions or SDK versions needs a store build.

## Database changes (expand then contract)
- Add columns and tables in one release, migrate data, switch the app, remove the old shape in a **later** release.
- Never rename or drop something the live app version still uses.

## Rollback
- App: halt the staged rollout; ship a fix or roll the OTA update back.
- Database: migrations are forward-only. Fix forward with a new migration, or restore from backup (`docs/runbooks/restore-backup.md`) for data disasters.

## Store requirements checklist
Privacy policy URL, support URL, data safety and privacy labels, account deletion in-app, Sign in with Apple wherever other social sign-in is offered (check the current Apple rules), subscription terms and restore purchases, screenshots, age rating, and review notes explaining how to test (provide a test account).
