-- Milestone 7: fridge screen mode. An old phone on the fridge pairs into a household without anyone's email or
-- password (BUILD_PLAN.md). How it works:
--   1. A household member's phone asks for a pairing code (create_device_code): 6 characters, valid 10 minutes.
--   2. The old phone signs in anonymously (Supabase anonymous sign-in) and claims the code (claim_device).
--   3. It becomes a household member with role 'device': it can read the household and change stock and the
--      shopping list, but it cannot change people's allergy answers or see anyone's health data, invite people,
--      or create or join households.
--   4. The owner can unpair it at any time (revoke_device): access ends at once and the device account is deleted.

-- Roles: 'device' joins 'owner' and 'member'.
alter table public.household_members drop constraint household_members_role_check;
alter table public.household_members add constraint household_members_role_check
  check (role in ('owner', 'member', 'device'));

alter table public.devices
  add column user_id uuid references auth.users (id) on delete set null,
  add column pair_code text unique check (pair_code is null or pair_code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  add column code_expires_at timestamptz,
  add column paired_at timestamptz;
create index devices_user_idx on public.devices (user_id);

-- True for Supabase anonymous sign-ins (fridge screens), false for people.
create function public.is_anonymous_caller()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false);
$$;

-- A person (owner or member) of the household, not a fridge screen.
create function public.is_household_person(hid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.household_members m
    where m.household_id = hid and m.user_id = (select auth.uid()) and m.role in ('owner', 'member')
  );
$$;

-- Anonymous accounts can only ever join a household as a device. This also covers create_household and
-- join_household, which insert here.
create function public.household_members_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.is_anonymous_caller() and new.role <> 'device' then
    raise exception 'fridge screens cannot create or join households' using errcode = 'FR004';
  end if;
  return new;
end;
$$;
create trigger household_members_guard before insert on public.household_members
  for each row execute function public.household_members_guard();

create function public.households_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.is_anonymous_caller() then
    raise exception 'fridge screens cannot create households' using errcode = 'FR004';
  end if;
  return new;
end;
$$;
create trigger households_guard before insert on public.households
  for each row execute function public.households_guard();

-- People's safety answers: readable by the whole household (devices included, so recipes stay safe),
-- but only people can add or change them.
drop policy people_insert on public.household_people;
drop policy people_update on public.household_people;
drop policy people_delete on public.household_people;
create policy people_insert on public.household_people for insert to authenticated
  with check (public.is_household_person(household_id) and (user_id is null or user_id = (select auth.uid())));
create policy people_update on public.household_people for update to authenticated
  using (public.is_household_person(household_id) and (user_id is null or user_id = (select auth.uid())))
  with check (public.is_household_person(household_id) and (user_id is null or user_id = (select auth.uid())));
create policy people_delete on public.household_people for delete to authenticated
  using (public.is_household_person(household_id) and user_id is null);

-- 1. A person asks for a pairing code for a new fridge screen.
create function public.create_device_code(p_household uuid, p_name text default 'Fridge screen')
returns table (device_id uuid, code text, expires_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  c text;
  d uuid;
  exp timestamptz := now() + interval '10 minutes';
  nm text := btrim(coalesce(p_name, ''));
begin
  if not public.is_household_person(p_household) then
    raise exception 'only people in the household can add a fridge screen' using errcode = 'FR004';
  end if;
  if length(nm) not between 1 and 40 then nm := 'Fridge screen'; end if;
  if (select count(*) from public.devices
      where household_id = p_household and revoked_at is null
        and (paired_at is not null or code_expires_at > now())) >= 5 then
    raise exception 'at most 5 fridge screens per household' using errcode = 'FR003';
  end if;
  loop
    c := '';
    for i in 1..6 loop
      c := c || substr(alphabet, 1 + (get_byte(extensions.gen_random_bytes(1), 0) % 32), 1);
    end loop;
    exit when not exists (select 1 from public.devices where pair_code = c);
  end loop;
  insert into public.devices (household_id, name, paired_by, pair_code, code_expires_at)
  values (p_household, nm, auth.uid(), c, exp)
  returning id into d;
  return query select d, c, exp;
end;
$$;

-- 2. The old phone (signed in anonymously) claims the code and joins as a device.
create function public.claim_device(p_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  dev public.devices%rowtype;
begin
  if uid is null or not public.is_anonymous_caller() then
    raise exception 'only a fridge screen can claim a pairing code' using errcode = 'FR004';
  end if;
  if exists (select 1 from public.household_members where user_id = uid) then
    raise exception 'this screen is already paired' using errcode = 'FR001';
  end if;
  select * into dev from public.devices
  where pair_code = upper(btrim(p_code)) and revoked_at is null and paired_at is null
  for update;
  if not found or dev.code_expires_at <= now() then
    raise exception 'pairing code is not valid' using errcode = 'FR002';
  end if;
  insert into public.household_members (household_id, user_id, role) values (dev.household_id, uid, 'device');
  update public.devices
  set user_id = uid, paired_at = now(), last_seen_at = now(), pair_code = null, code_expires_at = null
  where id = dev.id;
  return dev.household_id;
end;
$$;

-- 3. The owner unpairs a screen (or cancels an unused code). Access ends at once.
create function public.revoke_device(p_device uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  dev public.devices%rowtype;
begin
  select * into dev from public.devices where id = p_device;
  if not found or not public.is_household_owner(dev.household_id) then
    raise exception 'only the household owner can remove a fridge screen' using errcode = 'FR004';
  end if;
  update public.devices set revoked_at = now(), pair_code = null, code_expires_at = null where id = p_device;
  if dev.user_id is not null then
    delete from public.household_members where household_id = dev.household_id and user_id = dev.user_id;
    -- The device account is anonymous and belongs to this screen only.
    delete from auth.users where id = dev.user_id and is_anonymous;
  end if;
end;
$$;

-- 4. The screen reports that it is alive (shown to the owner as "last seen").
create function public.device_heartbeat()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.devices set last_seen_at = now()
  where user_id = (select auth.uid()) and revoked_at is null;
$$;

revoke execute on function public.is_anonymous_caller() from public, anon;
revoke execute on function public.is_household_person(uuid) from public, anon;
revoke execute on function public.household_members_guard() from public, anon, authenticated;
revoke execute on function public.households_guard() from public, anon, authenticated;
revoke execute on function public.create_device_code(uuid, text) from public, anon;
revoke execute on function public.claim_device(text) from public, anon;
revoke execute on function public.revoke_device(uuid) from public, anon;
revoke execute on function public.device_heartbeat() from public, anon;
grant execute on function public.is_anonymous_caller() to authenticated;
grant execute on function public.is_household_person(uuid) to authenticated;
grant execute on function public.create_device_code(uuid, text) to authenticated;
grant execute on function public.claim_device(text) to authenticated;
grant execute on function public.revoke_device(uuid) to authenticated;
grant execute on function public.device_heartbeat() to authenticated;
