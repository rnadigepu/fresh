-- A picture chosen by a person for a fridge item (owner request 2026-12-02). NULL means automatic: the app picks
-- a picture from the item's name and category (foodIconFor in packages/domain). Values are icon keys from
-- FOOD_ICONS in packages/domain; the app checks them before saving, and this keeps the format tidy.
alter table public.items
  add column icon text check (icon is null or icon ~ '^[a-z][a-z_]{1,29}$');
