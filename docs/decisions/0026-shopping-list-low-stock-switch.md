# 0026: Low stock goes on the shopping list only when the household switches it on

Date: 2026-12-20. Status: accepted (owner).

## Context

Since decision 0008 the database put every item that ran low on the shopping list by itself, and the list showed a
yellow "Auto-added from low fridge stock" bar. The owner found the list filling with things they did not mean to buy.

## Decision

- Each household has a switch, **Add low stock to the list**, in Settings. It is **off** by default.
- Only the household owner can change it (the existing rule for changing the household). Others see it, greyed out.
- With it off, food running low adds nothing. Buying an item back above its limit still ticks off any automatic
  entry already on the list.
- When the change went in, every open automatic entry was removed from every list (owner's choice).
- The yellow bar is gone. "Offline" now shows next to the item count when the list is not live.

Two smaller owner requests went in with it:

- **"I've done the shop"** removes everything ticked off, whether the person scans the receipt now or picks Later.
- **Swipe to delete tip:** the first time someone sees a shopping list, the top row slides left by itself to show
  the red Delete, then slides back. It plays once per phone, and not at all when the phone asks for reduced motion.

- **Undo:** anything taken off the list, by a swipe or by "I've done the shop", shows a dark bar with **Undo** at
  the top of the list. Undo puts the newest removal back, ticks and order as they were; older removals can be undone
  in turn. They are kept in the app's memory only, so a full close of the app forgets them.

## Approaches considered

1. **Never auto-add.** Simplest, but takes the choice away from households that liked it.
2. **A switch, off by default (chosen).** Keeps the feature for those who want it.
3. **Suggest, don't add.** Low-stock food shown above the list with a + each. More screen and more taps.

This changes BRIEF.md step 5 ("the shopping list fills itself from low stock"): it now does so only when switched on.
