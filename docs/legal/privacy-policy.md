# BaoFresh privacy policy

> **DRAFT for legal review.** Written from what the app actually stores as of December 2026 (see "How this was
> written" at the end). Replace every `[PLACEHOLDER]` and have a lawyer check it for each country you launch in
> (Australia first). Not legal advice.

Effective date: [EFFECTIVE DATE]
Who we are: [COMPANY NAME], [ADDRESS]. Contact: [SUPPORT EMAIL].

## The short version
- BaoFresh keeps track of the food in your household's fridge, suggests recipes and shows what you saved.
- We collect only what the app needs to do that. We do not sell your data, show ads or track you across other apps.
- Photos you scan are read once and never stored. If you add a photo of your fridge's front, only small cut-outs of
  your magnets are kept, privately, for your household.
- Allergies and foods to avoid are shared with your household, because recipes must be safe for everyone.
  Health goals and conditions are private to you.
- You can delete your account and data from inside the app at any time.

## What we collect, and why
| Data | Why | Who can see it |
|---|---|---|
| Email address | To sign you in with a one-time link or code | You; our sign-in provider |
| Your name in the household | So members know who is who | Your household |
| Household name, members and invites | To share one fridge between people | Your household |
| Allergies, foods to avoid and diets, for you and for people without an account (for example children) | To keep unsafe food out of recipe suggestions | Your household |
| Optional nutrition goals (and health conditions or a calorie goal, if you gave them earlier) | Only if you add them. A private note: they do not change suggestions yet | You only (the household owner for people without an account) |
| Tastes: cuisines, cooking styles and flavours you like, kitchen staples, cooking time and confidence | To make recipes feel like yours | Your household |
| Fridge items: names, amounts, categories, expiry dates, shelf (optional), prices from receipts and typical-price estimates | To track your fridge and estimate savings | Your household |
| History of stock changes (bought, used up, cooked, thrown away, corrected) | To keep amounts right and show savings and waste | Your household |
| Shopping list | To remind you what to buy | Your household |
| Recipe ideas made for your household (kept up to 7 days) | To avoid asking the AI again for the same fridge | Your household |
| Usage counts (number of scans and AI requests, AI token counts) | To keep AI costs within safe limits | Your household; us |
| Photos of your fridge or receipts | Read once by our AI provider to list the items, then discarded. **Never stored** | Nobody after reading |
| Photo of your fridge's front (optional) | Read once by our AI provider for its colour, door style and magnets, then discarded. **Never stored**. Small cut-outs of your magnets and the colours are kept | Your household |

We do not collect your location, contacts, advertising identifiers or browsing history. There is no analytics
or crash-reporting tool in the app yet; if we add one we will update this policy first.

## AI processing
BaoFresh uses Claude, an AI model by Anthropic, to:
- read fridge and receipt photos,
- suggest recipes from your fridge,
- estimate typical prices for food without a receipt price.

What is sent: the photo (for scans), fridge item names and amounts, and your household's allergies, foods to avoid,
diets and tastes (including cooking styles and flavours), and any dish you search for, **without anyone's name**. Nutrition goals, health conditions and calorie goals are never sent.
Anthropic processes this to return the answer under its commercial terms. [VERIFY with legal: Anthropic's current
commercial terms on data retention and on not using API data for model training.]

## Recipe photos
Recipe pictures are free stock photos of a similar dish from Pexels. Our server sends Pexels only the words of the
recipe title (for example "Vegetable stir fry"), never your name, allergies or fridge. When the picture shows, your
phone loads it from Pexels' image server, which sees your device's internet address as with any website.
[VERIFY with legal: Pexels terms and privacy policy.]

Recipe suggestions are always checked by our own safety filter as well, but **always check labels for allergens**.
BaoFresh is not medical advice. Calories and savings are estimates.

## Where your data is stored
- Database and sign-in: Supabase, in the Sydney (Australia) region. [VERIFY: production project region.]
- Recipe photos: Pexels (stock photo library) receives recipe title words only.
- App updates: Expo (EAS Update) delivers new app versions; it does not receive your fridge or household data.
- Payments, when subscriptions start: handled by the Apple App Store or Google Play. We never see card details.

## How long we keep it
- While your account exists, we keep your data so the app works.
- Recipe ideas: up to 7 days.
- Scan photos and the fridge-front photo: not kept at all.
- Magnet cut-outs and fridge colours: until you retake the photo, or the household is deleted.
- When you delete your account, your sign-in, profile, allergy answers, tastes and health data are deleted. If you are the last member of a household, the household and all its data are deleted. Otherwise ownership passes to the next member, and the household's shared data (fridge, list, stock history) stays with them; stock changes you made remain without your name attached.
- Backups: [FILL IN once the production backup plan is chosen, for example "deleted data leaves backups within N days"].

## Your choices and rights
- Change or remove allergies, foods to avoid, diets, health data and tastes in Settings.
- Delete your account in Settings > Delete account.
- Ask for a copy of your data or a correction: [SUPPORT EMAIL]. We reply within [30] days.
- Australia: you can complain to the Office of the Australian Information Commissioner (OAIC) if you are not happy with our answer. [Legal: add other regions as needed.]

## Children
BaoFresh accounts are for adults ([MINIMUM AGE, for example 16 or 18]). An adult can add children to the household
without an account so their allergies are respected; the adult is responsible for that information.

## Security
Data is encrypted in transit. Access is limited by household at the database level. AI keys are kept on the server, never in the app.

## Changes
We will tell you in the app before any change that affects how your data is used.

---
### How this was written (remove before publishing)
Based on the database migrations in `supabase/migrations`, the edge functions in `supabase/functions` (scan, recipes, prices) and `SECURITY.md`, as of 2026-12-03. Re-check before launch if anything new is collected, for example push tokens (Milestone 5 part 2) or crash reports.
