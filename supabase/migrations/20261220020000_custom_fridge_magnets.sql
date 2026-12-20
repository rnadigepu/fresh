-- Decision 0027: magnets people make for the Home fridge door (owner request 2026-12-20): food stickers, word
-- magnets and round photos. One jsonb list on the household's fridge look, read through readCustomMagnets in
-- packages/domain, which drops anything malformed. Photo magnets are small JPEGs in the existing private
-- "fridge-magnets" bucket under the household's folder, so the existing storage policies apply. Existing table
-- policies apply too: everyone in the household (fridge screens too) can read it, only people can change it.
alter table public.fridge_looks
  add column custom_magnets jsonb not null default '[]'::jsonb
    check (jsonb_typeof(custom_magnets) = 'array' and pg_column_size(custom_magnets) <= 8192);
