# BaoFresh: product brief

Name: **BaoFresh**, chosen by the owner on 2026-12-24 (decision 0030). It is kept in one config file, `packages/config`.

## Problem
People throw out food they already bought because they forget what is in the fridge. BaoFresh makes the fridge visible, tells people what to cook before it spoils, and keeps the shopping list honest.

## Core loop (the main product)
1. **Shop:** scan a receipt, or add items by hand. Items land in the fridge.
2. **Track:** the fridge shows quantity, expiry and calories. Low-stock and expiry alerts arrive as push notifications.
3. **Cook:** recipes are suggested from current stock, ranked by what expires soonest. Marking a recipe as cooked deducts ingredients in one transaction.
4. **Save:** a savings screen shows money and food kept out of the bin.
5. The shopping list fills itself from recipe needs, and from low stock when the household turns that on (decision 0026), then the loop restarts.

Everything else (calorie ring, health profile, tour) supports this loop. Do not let secondary features crowd the loop.

## Users
- Households of 1 or more. A single user is a household with one member, so build the household model from day one.
- Each member has their own diet, allergies and health needs.

## Must-have behaviour
- **Photo scans are always confirmed by the user** before items are saved.
- **Allergies and foods to avoid are required at sign-up** (with explicit "None" options). Recipes must never include them.
- **Health conditions are optional.** The app is not medical advice. Never claim a recipe is "safe" for a condition.
- **Calories shown** next to foods and recipes, labelled as estimates.
- **Manual stock control:** users can adjust quantity (stepper and typed exact amount), choose a unit per item, give a reason (bought, used up, thrown away, correction), set expiry, add or remove items.
- Alerts: **push notifications only** for v1.

## Platforms
iOS and Android from one Expo (React Native) codebase.

## Business
Free tier plus subscription, sold through the app stores. Prices are **undecided**; use placeholders and keep them in config. Free tier limits (for example scans per month) are also undecided.

## Out of scope for v1
Grocery delivery, dietitian tier, school or restaurant version, email alerts, barcode scan, voice add, meal plans. Keep a backlog in `docs/backlog.md`.

## Success measures (suggested)
- Share of users who confirm a scan and cook at least one recipe in week 1.
- Items used before expiry vs thrown away.
- Week-4 retention.
