# 0030: The app is called BaoFresh

Date: 2026-12-24. Status: accepted (owner: "Yes, BaoFresh is the app name").

## Context
"Fresh" was a placeholder. The owner's new first-launch video shows the name BaoFresh and introduces the panda as Bao.

## Decision
- The app's name is **BaoFresh**, set once in `packages/config`. Screens, invites, the paid plan ("BaoFresh Family") and
  the name under the app icon all read it from there.
- The brief, design notes, draft privacy policy, draft terms and store text use the new name.
- Unchanged on purpose: the Expo slug, the `fresh://` link scheme, package names, the repository and the Supabase
  project, so updates, sign-in and links keep working. "Fresh Splash" stays as the theme's name. Old design mock-ups,
  logs and decisions keep the name they were written with.

## Consequences
- The name under the app icon changes only with a new build.
- **Not checked:** whether BaoFresh is free to use in the App Store, on Google Play, as a trademark or as a web address.
  Check before paying for a logo or an address, and before publishing.
