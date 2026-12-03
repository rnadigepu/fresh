-- Data for the new design (owner decisions 2026-12-03).

-- Nutrition goals: optional and private like the rest of person_health (same row-level rules). Not sent to the AI.
-- Existing health_conditions answers stay stored.
alter table public.person_health
  add column health_goals text[] not null default '{}'
    check (health_goals <@ array['low_sodium','blood_sugar','heart_healthy','high_protein']);

-- "No red meat" is a diet the safety filter enforces, so it joins the allowed diets.
alter table public.household_people drop constraint household_people_diets_check;
alter table public.household_people add constraint household_people_diets_check
  check (diets <@ array['vegetarian','vegan','gluten_free','dairy_free','halal','low_carb','no_red_meat']);

-- Where an item is kept. NULL means not set.
alter table public.items
  add column location text check (location is null or location in
    ('top_shelf','middle_shelf','bottom_shelf','crisper','meat_drawer','door_rack','freezer','pantry'));
