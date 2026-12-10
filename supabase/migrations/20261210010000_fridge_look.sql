-- The look of a household's real fridge for the Home door (owner request 2026-12-10, decision 0020).
-- One row per household: colours, door style and where the magnets sit. The fridge photo itself is never stored;
-- only small cut-outs of the magnets, in the private "fridge-magnets" storage bucket under <household_id>/.
-- Everyone in the household can see it (fridge screens too, they show the door). Only people, not fridge
-- screens, can change it.

create table public.fridge_looks (
  household_id uuid primary key references public.households (id) on delete cascade,
  body_colour text check (body_colour ~ '^#[0-9A-F]{6}$'),
  handle_colour text check (handle_colour ~ '^#[0-9A-F]{6}$'),
  door_style text not null default 'single'
    check (door_style in ('single', 'french', 'side_by_side', 'top_freezer', 'bottom_freezer')),
  door_aspect numeric not null default 0.6 check (door_aspect between 0.2 and 1.5),
  -- [{ "path": "<household_id>/<id>.jpg", "x": 0.1, "y": 0.2, "w": 0.1, "h": 0.07 }], placed as fractions of the door.
  magnets jsonb not null default '[]'::jsonb
    check (jsonb_typeof(magnets) = 'array' and jsonb_array_length(magnets) <= 8),
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.fridge_looks enable row level security;

create policy fridge_looks_select on public.fridge_looks for select to authenticated
  using (public.is_household_member(household_id));
create policy fridge_looks_insert on public.fridge_looks for insert to authenticated
  with check (public.is_household_person(household_id));
create policy fridge_looks_update on public.fridge_looks for update to authenticated
  using (public.is_household_person(household_id)) with check (public.is_household_person(household_id));
create policy fridge_looks_delete on public.fridge_looks for delete to authenticated
  using (public.is_household_person(household_id));

revoke all on public.fridge_looks from anon;
grant select, insert, update, delete on public.fridge_looks to authenticated;

-- ---------------------------------------------------------------------------
-- Magnet cut-outs: private bucket, files under <household_id>/. Small JPEGs only.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fridge-magnets', 'fridge-magnets', false, 524288, array['image/jpeg'])
on conflict (id) do nothing;

-- The household a storage path belongs to, or null when the first folder is not a household id.
create function public.storage_household(p_name text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select case
    when split_part(p_name, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then split_part(p_name, '/', 1)::uuid
  end;
$$;
revoke execute on function public.storage_household(text) from public, anon;
grant execute on function public.storage_household(text) to authenticated;

create policy fridge_magnets_select on storage.objects for select to authenticated
  using (bucket_id = 'fridge-magnets' and public.is_household_member(public.storage_household(name)));
create policy fridge_magnets_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'fridge-magnets' and public.is_household_person(public.storage_household(name)));
create policy fridge_magnets_update on storage.objects for update to authenticated
  using (bucket_id = 'fridge-magnets' and public.is_household_person(public.storage_household(name)))
  with check (bucket_id = 'fridge-magnets' and public.is_household_person(public.storage_household(name)));
create policy fridge_magnets_delete on storage.objects for delete to authenticated
  using (bucket_id = 'fridge-magnets' and public.is_household_person(public.storage_household(name)));
