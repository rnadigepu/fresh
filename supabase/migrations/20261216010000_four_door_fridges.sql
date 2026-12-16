-- Decision 0022: people choose their fridge type in sign-up, including four-door fridges with two freezer doors above
-- or below two fridge doors. Widens the allowed door styles; existing rows are unaffected.
alter table public.fridge_looks drop constraint if exists fridge_looks_door_style_check;
alter table public.fridge_looks
  add constraint fridge_looks_door_style_check
  check (door_style in (
    'single', 'french', 'side_by_side', 'top_freezer', 'bottom_freezer', 'four_top_freezer', 'four_bottom_freezer'
  ));
