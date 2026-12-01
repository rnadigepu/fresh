-- Fresh: initial schema. DRAFT written before any app code existed.
-- Rules: every table has row-level security; the ledger is append-only; nothing here trusts the client.
-- Claude Code: review this against BRIEF.md and DECISIONS.md, run supabase/tests, then adjust via NEW migrations.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Profiles (one per auth user)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Households and membership
-- ---------------------------------------------------------------------------
create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 80),
  created_by uuid not null references auth.users (id),
  created_at timestamptz not null default now()
);

create table public.household_members (
  household_id uuid not null references public.households (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (household_id, user_id)
);
create index household_members_user_idx on public.household_members (user_id);

-- Membership check used by every policy. SECURITY DEFINER avoids recursive RLS on household_members.
create function public.is_household_member(hid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.household_members m
    where m.household_id = hid and m.user_id = auth.uid()
  );
$$;

create function public.is_household_owner(hid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.household_members m
    where m.household_id = hid and m.user_id = auth.uid() and m.role = 'owner'
  );
$$;

-- People who eat in the household. Not every person has an account (children, guests).
create table public.household_people (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  display_name text not null check (length(display_name) between 1 and 60),
  -- Required at sign-up. Empty array means "none", never "unknown".
  allergies text[] not null default '{}'
    check (allergies <@ array['peanuts','tree_nuts','milk','eggs','shellfish','fish','soy','wheat','sesame','gluten']),
  avoided_foods text[] not null default '{}',
  diets text[] not null default '{}'
    check (diets <@ array['vegetarian','vegan','gluten_free','dairy_free','halal','low_carb']),
  -- SENSITIVE: optional health data. Never log, never send to analytics.
  health_conditions text[] not null default '{}',
  daily_calorie_goal int check (daily_calorie_goal is null or daily_calorie_goal between 800 and 6000),
  tastes jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index household_people_household_idx on public.household_people (household_id);

create table public.household_invites (
  code text primary key,
  household_id uuid not null references public.households (id) on delete cascade,
  created_by uuid not null references auth.users (id),
  expires_at timestamptz not null default (now() + interval '7 days'),
  used_at timestamptz
);

-- ---------------------------------------------------------------------------
-- Items and the append-only stock ledger
-- ---------------------------------------------------------------------------
create table public.items (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  name text not null check (length(name) between 1 and 80),
  category text,
  -- Quantities are stored in base units: g (mass), ml (volume), each (count).
  dimension text not null check (dimension in ('mass', 'volume', 'count')),
  display_unit text not null,
  low_threshold numeric not null default 0 check (low_threshold >= 0),
  calories_per_100 numeric check (calories_per_100 is null or calories_per_100 >= 0),
  expiry_date date,
  archived_at timestamptz,
  created_at timestamptz not null default now()
);
create index items_household_idx on public.items (household_id) where archived_at is null;

create table public.stock_ledger (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  item_id uuid not null references public.items (id) on delete cascade,
  delta numeric not null check (delta <> 0),
  reason text not null check (reason in ('bought', 'used_up', 'thrown_away', 'correction', 'cooked', 'scan_confirmed')),
  ref_id uuid,
  created_by uuid not null references auth.users (id),
  created_at timestamptz not null default now()
);
create index stock_ledger_item_idx on public.stock_ledger (item_id, created_at);
create index stock_ledger_household_idx on public.stock_ledger (household_id, created_at);

-- Append-only: block UPDATE and DELETE from everyone, including the app.
-- (Cascading deletes from households/items still work because those are not row-level DELETE statements on this table.)
create function public.stock_ledger_block_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'stock_ledger is append-only; add a correction entry instead';
end;
$$;
create trigger stock_ledger_no_update before update on public.stock_ledger
  for each row execute function public.stock_ledger_block_mutation();
create trigger stock_ledger_no_delete before delete on public.stock_ledger
  for each row when (pg_trigger_depth() = 0) execute function public.stock_ledger_block_mutation();

-- Entries must reference an item in the same household.
create function public.stock_ledger_check_item()
returns trigger
language plpgsql
as $$
begin
  if not exists (select 1 from public.items i where i.id = new.item_id and i.household_id = new.household_id) then
    raise exception 'item does not belong to this household';
  end if;
  return new;
end;
$$;
create trigger stock_ledger_item_check before insert on public.stock_ledger
  for each row execute function public.stock_ledger_check_item();

create view public.stock_balances
with (security_invoker = true) as
select i.id as item_id,
       i.household_id,
       coalesce(sum(l.delta), 0) as balance
from public.items i
left join public.stock_ledger l on l.item_id = i.id
where i.archived_at is null
group by i.id, i.household_id;

-- Post several ledger entries in ONE transaction (used for "I cooked this" and scan confirmation).
-- Rejects the whole batch if any item would go below zero. Runs as the caller, so RLS applies.
create function public.post_ledger(p_household uuid, p_entries jsonb)
returns void
language plpgsql
as $$
declare
  e jsonb;
  bad uuid;
begin
  if jsonb_typeof(p_entries) <> 'array' or jsonb_array_length(p_entries) = 0 then
    raise exception 'entries must be a non-empty array';
  end if;
  -- Serialise postings per household so two phones cannot both spend the last of an item.
  perform pg_advisory_xact_lock(hashtextextended(p_household::text, 0));

  for e in select * from jsonb_array_elements(p_entries) loop
    insert into public.stock_ledger (household_id, item_id, delta, reason, ref_id, created_by)
    values (
      p_household,
      (e ->> 'item_id')::uuid,
      (e ->> 'delta')::numeric,
      e ->> 'reason',
      nullif(e ->> 'ref_id', '')::uuid,
      auth.uid()
    );
  end loop;

  select b.item_id into bad
  from public.stock_balances b
  where b.household_id = p_household and b.balance < 0
  limit 1;
  if bad is not null then
    raise exception 'insufficient stock for item %', bad using errcode = 'P0001';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Shopping list, devices (fridge screens), push tokens, audit
-- ---------------------------------------------------------------------------
create table public.shopping_items (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  item_id uuid references public.items (id) on delete set null,
  name text not null check (length(name) between 1 and 80),
  quantity_text text,
  source text not null default 'manual' check (source in ('manual', 'low_stock', 'recipe')),
  done_at timestamptz,
  created_at timestamptz not null default now()
);
create index shopping_items_household_idx on public.shopping_items (household_id);

-- A paired fridge screen. The device session itself is issued by a server function; this row lets the owner revoke it.
create table public.devices (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  name text not null default 'Fridge screen',
  paired_by uuid not null references auth.users (id),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz,
  revoked_at timestamptz
);

create table public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  token text not null,
  platform text not null check (platform in ('ios', 'android')),
  created_at timestamptz not null default now(),
  unique (token)
);

-- Operational audit trail. Written only by server code; members may read their own household's rows.
-- Never store health data, allergies or photo content here.
create table public.audit_log (
  id bigint generated always as identity primary key,
  household_id uuid references public.households (id) on delete cascade,
  actor uuid,
  action text not null,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_household_idx on public.audit_log (household_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.household_people enable row level security;
alter table public.household_invites enable row level security;
alter table public.items enable row level security;
alter table public.stock_ledger enable row level security;
alter table public.shopping_items enable row level security;
alter table public.devices enable row level security;
alter table public.push_tokens enable row level security;
alter table public.audit_log enable row level security;

-- profiles: own row only
create policy profiles_select on public.profiles for select to authenticated using (id = auth.uid());
create policy profiles_insert on public.profiles for insert to authenticated with check (id = auth.uid());
create policy profiles_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- households
create policy households_select on public.households for select to authenticated
  using (public.is_household_member(id) or created_by = auth.uid());
create policy households_insert on public.households for insert to authenticated
  with check (created_by = auth.uid());
create policy households_update on public.households for update to authenticated
  using (public.is_household_owner(id)) with check (public.is_household_owner(id));
create policy households_delete on public.households for delete to authenticated
  using (public.is_household_owner(id));

-- household_members: see co-members; first owner row is added by the creator; owners manage the rest
create policy members_select on public.household_members for select to authenticated
  using (public.is_household_member(household_id));
create policy members_insert_self_owner on public.household_members for insert to authenticated
  with check (
    user_id = auth.uid() and role = 'owner'
    and exists (select 1 from public.households h where h.id = household_id and h.created_by = auth.uid())
    and not exists (select 1 from public.household_members m where m.household_id = household_members.household_id)
  );
create policy members_delete on public.household_members for delete to authenticated
  using (user_id = auth.uid() or public.is_household_owner(household_id));

-- household_people (contains sensitive data): members of the household only
create policy people_all on public.household_people for all to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));

-- invites: owners only; joining is done by a server function that validates the code
create policy invites_owner on public.household_invites for all to authenticated
  using (public.is_household_owner(household_id)) with check (public.is_household_owner(household_id));

-- items, shopping: household members
create policy items_all on public.items for all to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));
create policy shopping_all on public.shopping_items for all to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));

-- ledger: members may read and insert; nobody may update or delete (also enforced by triggers)
create policy ledger_select on public.stock_ledger for select to authenticated
  using (public.is_household_member(household_id));
create policy ledger_insert on public.stock_ledger for insert to authenticated
  with check (public.is_household_member(household_id) and created_by = auth.uid());

-- devices: members read; owners manage
create policy devices_select on public.devices for select to authenticated
  using (public.is_household_member(household_id));
create policy devices_owner_write on public.devices for all to authenticated
  using (public.is_household_owner(household_id)) with check (public.is_household_owner(household_id));

-- push tokens: own only
create policy push_own on public.push_tokens for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- audit: members may read; only the service role writes (no insert policy on purpose)
create policy audit_select on public.audit_log for select to authenticated
  using (household_id is not null and public.is_household_member(household_id));

-- ---------------------------------------------------------------------------
-- Privileges: the anon role gets nothing. Authenticated gets table access only through the policies above.
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon;
revoke all on all functions in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke update, delete on public.stock_ledger from authenticated;
revoke insert, update, delete on public.audit_log from authenticated;
grant select on public.stock_balances to authenticated;
grant execute on function public.post_ledger(uuid, jsonb) to authenticated;
