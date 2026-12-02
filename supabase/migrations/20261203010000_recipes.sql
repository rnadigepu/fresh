-- Milestone 4: recipe ideas and "I cooked this".

-- Recipe ideas the server made for a household, kept so the same fridge does not pay for the same answer twice.
-- Only recipes that passed the allergy filter on the server are stored; the app filters again before showing.
-- No health data and no photos here. stock_key is a hash of the fridge and the household's safety answers.
create table public.recipe_batches (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  stock_key text not null check (length(stock_key) between 8 and 128),
  model text not null,
  prompt_version int not null,
  recipes jsonb not null check (jsonb_typeof(recipes) = 'array'),
  created_at timestamptz not null default now()
);
create index recipe_batches_household_idx on public.recipe_batches (household_id, created_at desc);

alter table public.recipe_batches enable row level security;
-- Members read their household's batches. Only the server function (service role) writes them.
create policy recipe_batches_select on public.recipe_batches for select to authenticated
  using (public.is_household_member(household_id));
grant select on public.recipe_batches to authenticated;
revoke all on public.recipe_batches from anon;

-- Cooking takes ingredients out of the fridge in ONE transaction: all of it or none of it.
-- p_cook_id identifies this cooking (stored as ref_id on every entry). p_lines: up to 40 objects
--   { "entry_id": uuid, "item_id": uuid, "delta": negative base units }
-- Entry ids come from the client, so retrying the same "I cooked this" changes nothing.
-- Runs as the caller (RLS applies). Items that drop to their low level join the shopping list.
create function public.cook_recipe(p_household uuid, p_cook_id uuid, p_lines jsonb)
returns int
language plpgsql
security invoker
set search_path = ''
as $$
declare
  l jsonb;
  item uuid;
  bal numeric;
  n int := 0;
begin
  if jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 or jsonb_array_length(p_lines) > 40 then
    raise exception 'between 1 and 40 lines' using errcode = 'FR003';
  end if;
  if not public.is_household_member(p_household) then
    raise exception 'not a member of this household' using errcode = 'FR004';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_household::text, 0)); -- same lock as every stock change

  for l in select * from jsonb_array_elements(p_lines) loop
    if (l ->> 'delta')::numeric is null or (l ->> 'delta')::numeric >= 0 then
      raise exception 'cooking can only take food out' using errcode = 'FR003';
    end if;
    item := (l ->> 'item_id')::uuid;
    if not exists (select 1 from public.items where id = item and household_id = p_household and archived_at is null) then
      raise exception 'item not found' using errcode = 'FR005';
    end if;
    if not exists (select 1 from public.stock_ledger where id = (l ->> 'entry_id')::uuid) then
      insert into public.stock_ledger (id, household_id, item_id, delta, reason, ref_id, created_by)
      values ((l ->> 'entry_id')::uuid, p_household, item, (l ->> 'delta')::numeric, 'cooked', p_cook_id, auth.uid());
    end if;
    select coalesce(sum(delta), 0) into bal from public.stock_ledger where item_id = item;
    if bal < 0 then raise exception 'insufficient stock' using errcode = 'P0001'; end if;
    perform public.sync_low_stock(item);
    n := n + 1;
  end loop;
  return n;
end;
$$;

revoke execute on function public.cook_recipe(uuid, uuid, jsonb) from public, anon;
grant execute on function public.cook_recipe(uuid, uuid, jsonb) to authenticated;
