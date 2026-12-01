# Runbook: upgrade Expo SDK (about quarterly)

1. Read the release notes and breaking changes for the new SDK.
2. New branch. Run `npx expo install expo@latest --fix`, then `npx expo-doctor`.
3. Update native libraries to the versions Expo expects; rebuild development builds.
4. Run `pnpm check`, the database tests, and the manual device checklist in `TESTING.md`.
5. Ship through staging and TestFlight first. Write an activity log entry listing what changed.
