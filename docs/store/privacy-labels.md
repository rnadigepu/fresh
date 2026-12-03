# Privacy labels (App Store) and Data safety (Google Play): drafts

> Answers match `docs/legal/privacy-policy.md` as of December 2026. Re-check before each submission, and especially
> when push notifications, subscriptions or crash reporting are added. The store forms' wording changes, so map
> these answers onto the current questions rather than copying blindly.

## Key facts for both forms
- **No tracking:** no third-party advertising, no data brokers, no cross-app tracking, no advertising ID.
- **No data sold.**
- **Encrypted in transit:** yes.
- **Users can request deletion:** yes, in the app (Settings > Delete account) and by email.
- **Photos:** sent to the AI provider only to read them, then discarded. Not stored.
- **Recipe photos:** the server sends only recipe title words to Pexels; the phone loads the stock photo from Pexels. No user data is shared.

## App Store: "Data linked to you" (used for App Functionality only, not tracking)
| Apple category | What | Linked to user | Used for tracking |
|---|---|---|---|
| Contact info: email address | Sign-in | Yes | No |
| Contact info: name | Household display name | Yes | No |
| Health & fitness: health | Optional nutrition goals, health conditions and calorie goal | Yes | No |
| Sensitive info | Allergies, foods to avoid, diets: [LEGAL: confirm whether these count as health or sensitive info; declare under Health to be safe] | Yes | No |
| User content: photos | Fridge and receipt photos, processed and not stored: [check Apple's rule on data collected only transiently; if it counts as collected, declare it] | Yes, during the request | No |
| User content: other user content | Fridge items (with optional shelf), shopping list, stock history, tastes | Yes | No |
| Usage data: product interaction | Counts of scans and AI requests (cost limits) | Yes | No |
| Purchases [when subscriptions start] | Subscription status from the store | Yes | No |
| Identifiers: device ID [when push starts] | Push notification token | Yes | No |

Not collected: location, contacts, browsing or search history, financial info, diagnostics (until crash reporting is added).

## Google Play: Data safety
| Play data type | Collected | Shared | Optional | Purpose |
|---|---|---|---|---|
| Email address | Yes | No | Required | Account management |
| Name | Yes | No | Required | App functionality |
| Health info | Yes | No | Optional (nutrition goals, health conditions); required (allergy answers) | App functionality |
| Photos | Yes, processed in transit [Play allows "processed ephemerally": confirm] | Sent to the AI service provider to process (service providers do not count as sharing; confirm wording) | Optional | App functionality |
| Other user-generated content | Yes | No | Required | App functionality |
| App interactions | Yes | No | Required | App functionality (cost limits) |
| Purchase history [when subscriptions start] | Yes | No | Optional | App functionality |
| Device or other IDs [when push starts] | Yes | No | Optional | App functionality |

- Data encrypted in transit: Yes.
- Users can request that data be deleted: Yes.
- Committed to Play Families policy: No (not designed for children).
