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
- Use the full name in the stores. "Bao" alone is crowded.
- A trademark professional should confirm the name before money is spent on branding, and before publishing.

## Name check, 2026-12-24 (a quick search, not legal advice)
- **US trademarks (official USPTO search):** no result for "baofresh", live or dead. Live results for "bao" in the
  software classes (91 in class 9, 19 in class 42): none was listed as a fridge, recipe or food-tracking app. The list
  shortens each description, so the full wording was not read.
- **App Store (US, UK, Canada):** no app called BaoFresh in the top results. The closest clash is "Bao: AI Calorie
  Tracker & Pet", a food app with its own character called Bao.
- **Google Play:** a note-taking app, Fexnora, has "baofresh" in its app ID. Its page could not be read.
- **Other use:** BaoFresh is a brand of industrial water chillers sold in Mexico.
- **Web addresses:** baofresh.com is taken and leads to a reseller. baofresh.app and baofresh.net had no registration on
  record; price and whether they can be bought were not checked.
- **Not covered:** trademarks outside the US, and unregistered names.
