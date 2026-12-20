-- Decision 0025: widgets on the Home fridge door (eat-me-first magnet first; shopping list, dinner vote and bin day
-- follow). One jsonb object on the household's fridge look holds each widget's place and whether it is hidden:
-- { "eat": { "x": 0.6, "y": 0.4, "hidden": false } }. The app reads it through readWidgets in packages/domain, which
-- drops anything it does not know. Existing policies apply: everyone in the household (fridge screens too) can read
-- it, only people can change it.
alter table public.fridge_looks
  add column widgets jsonb not null default '{}'::jsonb
    check (jsonb_typeof(widgets) = 'object' and pg_column_size(widgets) <= 4096);
