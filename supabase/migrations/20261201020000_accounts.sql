-- Milestone 1: accounts, households, invites, private health data, account deletion.
-- Owner decisions (2026-12-01): health conditions are visible only to that person (or the household owner
-- for a person without an account); when an owner deletes their account, the earliest-joined member takes over.

-- ---------------------------------------------------------------------------
-- Profiles: created automatically for every new auth user; preferences and onboarding state
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column show_calories boolean not null default true,
  add column onboarded_at timestamptz;

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
insert into public.profiles (id) select id from auth.users on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Let accounts be deleted without breaking shared household history
-- ---------------------------------------------------------------------------
alter table public.households alter column created_by drop not null;
alter table public.households drop constraint households_created_by_fkey;
alter table public.households add constraint households_created_by_fkey
  foreign key (created_by) references auth.users (id) on delete set null;

alter table public.household_invites drop constraint household_invites_created_by_fkey;
alter table public.household_invites add constraint household_invites_created_by_fkey
  foreign key (created_by) references auth.users (id) on delete cascade;
alter table public.household_invites add column used_by uuid references auth.users (id) on delete set null;

alter table public.devices alter column paired_by drop not null;
alter table public.devices drop constraint devices_paired_by_fkey;
alter table public.devices add constraint devices_paired_by_fkey
  foreign key (paired_by) references auth.users (id) on delete set null;

-- The ledger is append-only, so a foreign key with ON DELETE SET NULL would be blocked by the update trigger.
-- created_by stays as an opaque id; after an account is deleted it no longer points at anyone.
alter table public.stock_ledger drop constraint stock_ledger_created_by_fkey;

-- One household per account in v1.
create unique index household_members_one_household_per_user on public.household_members (user_id);

-- ---------------------------------------------------------------------------
-- People: explicit "answered" flag for allergies and foods to avoid; health data moves out
-- ---------------------------------------------------------------------------
alter table public.household_people
  -- NULL means the person has not answered the required safety questions yet. Treat as unknown, never as "none".
  add column safety_confirmed_at timestamptz,
  add column created_by uuid references auth.users (id) on delete set null,
  add constraint household_people_avoided_foods_limit check (cardinality(avoided_foods) <= 30);
create unique index household_people_one_row_per_account on public.household_people (household_id, user_id)
  where user_id is not null;

-- SENSITIVE: optional health data, readable only by the person (or the owner, for a person without an account).
create table public.person_health (
  person_id uuid primary key references public.household_people (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  health_conditions text[] not null default '{}'
    check (health_conditions <@ array['diabetes','high_blood_pressure','high_cholesterol','coeliac','kidney_disease','pregnancy','other']),
  daily_calorie_goal int check (daily_calorie_goal is null or daily_calorie_goal between 800 and 6000),
  updated_at timestamptz not null default now()
);

insert into public.person_health (person_id, household_id, health_conditions, daily_calorie_goal)
select id, household_id,
       array(select c from unnest(health_conditions) c
             where c in ('diabetes','high_blood_pressure','high_cholesterol','coeliac','kidney_disease','pregnancy','other')),
       daily_calorie_goal
from public.household_people
where health_conditions <> '{}' or daily_calorie_goal is not null;

alter table public.household_people drop column health_conditions, drop column daily_calorie_goal;

create function public.can_manage_health(pid uuid, hid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.household_people p
    where p.id = pid and p.household_id = hid
      and (p.user_id = auth.uid() or (p.user_id is null and public.is_household_owner(hid)))
  );
$$;

alter table public.person_health enable row level security;
create policy health_own on public.person_health for all to authenticated
  using (public.can_manage_health(person_id, household_id))
  with check (public.can_manage_health(person_id, household_id));
grant select, insert, update, delete on public.person_health to authenticated;
revoke all on public.person_health from anon;

-- People policies: everyone in the household can READ allergies (recipes must respect them),
-- but an adult's row can be changed only by that adult. People without an account can be managed by any member.
drop policy people_all on public.household_people;
create policy people_select on public.household_people for select to authenticated
  using (public.is_household_member(household_id));
create policy people_insert on public.household_people for insert to authenticated
  with check (public.is_household_member(household_id) and (user_id is null or user_id = auth.uid()));
create policy people_update on public.household_people for update to authenticated
  using (public.is_household_member(household_id) and (user_id is null or user_id = auth.uid()))
  with check (public.is_household_member(household_id) and (user_id is null or user_id = auth.uid()));
create policy people_delete on public.household_people for delete to authenticated
  using (public.is_household_member(household_id) and user_id is null);

-- ---------------------------------------------------------------------------
-- Server functions (run as the definer, so each one checks the caller itself)
-- Custom error codes: FR001 already in a household, FR002 invite not valid, FR003 bad input, FR004 not allowed.
-- ---------------------------------------------------------------------------
create function public.create_household(p_display_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  nm text := btrim(coalesce(p_display_name, ''));
  hid uuid;
begin
  if uid is null then raise exception 'not signed in' using errcode = 'FR004'; end if;
  if length(nm) not between 1 and 60 then raise exception 'name must be 1 to 60 characters' using errcode = 'FR003'; end if;
  if exists (select 1 from public.household_members where user_id = uid) then
    raise exception 'already in a household' using errcode = 'FR001';
  end if;
  insert into public.households (name, created_by) values (left(nm || '''s household', 80), uid) returning id into hid;
  insert into public.household_members (household_id, user_id, role) values (hid, uid, 'owner');
  insert into public.household_people (household_id, user_id, display_name, created_by) values (hid, uid, nm, uid);
  update public.profiles set display_name = nm where id = uid;
  return hid;
end;
$$;

-- Returns a single-use, 8-character code valid for 7 days. Owners only.
create function public.create_invite(p_household uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- 32 symbols, no 0/O or 1/I
  b bytea;
  c text;
begin
  if auth.uid() is null or not public.is_household_owner(p_household) then
    raise exception 'only the household owner can invite' using errcode = 'FR004';
  end if;
  if (select count(*) from public.household_invites
      where household_id = p_household and used_at is null and expires_at > now()) >= 20 then
    raise exception 'too many open invites' using errcode = 'FR003';
  end if;
  loop
    b := extensions.gen_random_bytes(8);
    c := '';
    for i in 0..7 loop
      c := c || substr(alphabet, (get_byte(b, i) % 32) + 1, 1); -- 256 is a multiple of 32, so no bias
    end loop;
    exit when not exists (select 1 from public.household_invites where code = c);
  end loop;
  insert into public.household_invites (code, household_id, created_by) values (c, p_household, auth.uid());
  return c;
end;
$$;

create function public.join_household(p_code text, p_display_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  c text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  nm text := btrim(coalesce(p_display_name, ''));
  inv public.household_invites%rowtype;
begin
  if uid is null then raise exception 'not signed in' using errcode = 'FR004'; end if;
  if length(nm) not between 1 and 60 then raise exception 'name must be 1 to 60 characters' using errcode = 'FR003'; end if;
  select * into inv from public.household_invites where code = c for update;
  if not found or inv.used_at is not null or inv.expires_at <= now() then
    raise exception 'invite code is not valid' using errcode = 'FR002';
  end if;
  if exists (select 1 from public.household_members where user_id = uid) then
    raise exception 'already in a household' using errcode = 'FR001';
  end if;
  insert into public.household_members (household_id, user_id, role) values (inv.household_id, uid, 'member');
  insert into public.household_people (household_id, user_id, display_name, created_by) values (inv.household_id, uid, nm, uid);
  update public.household_invites set used_at = now(), used_by = uid where code = c;
  update public.profiles set display_name = nm where id = uid;
  return inv.household_id;
end;
$$;

-- In-app account deletion (required by Apple). Removes the caller's own data; a household they were the last
-- member of is deleted with everything in it; otherwise the earliest-joined remaining member becomes owner.
create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  m record;
  next_owner uuid;
begin
  if uid is null then raise exception 'not signed in' using errcode = 'FR004'; end if;
  for m in select household_id, role from public.household_members where user_id = uid loop
    if not exists (select 1 from public.household_members where household_id = m.household_id and user_id <> uid) then
      delete from public.households where id = m.household_id;
    else
      if m.role = 'owner' then
        select user_id into next_owner from public.household_members
        where household_id = m.household_id and user_id <> uid
        order by joined_at, user_id limit 1;
        update public.household_members set role = 'owner' where household_id = m.household_id and user_id = next_owner;
      end if;
      delete from public.household_people where household_id = m.household_id and user_id = uid;
      delete from public.household_members where household_id = m.household_id and user_id = uid;
    end if;
  end loop;
  delete from auth.users where id = uid; -- cascades profile, push tokens, own invites
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.create_household(text) from public, anon;
revoke execute on function public.create_invite(uuid) from public, anon;
revoke execute on function public.join_household(text, text) from public, anon;
revoke execute on function public.delete_my_account() from public, anon;
revoke execute on function public.can_manage_health(uuid, uuid) from public, anon;
grant execute on function public.create_household(text) to authenticated;
grant execute on function public.create_invite(uuid) to authenticated;
grant execute on function public.join_household(text, text) to authenticated;
grant execute on function public.delete_my_account() to authenticated;
grant execute on function public.can_manage_health(uuid, uuid) to authenticated;
