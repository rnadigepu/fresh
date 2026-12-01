-- Milestone 2: fridge and stock. Server functions for every stock action, each ONE transaction:
-- record a change, add an item, remove an item. All run as the caller (security invoker), so row-level
-- security still decides what they may touch. Each takes a client-made id so a retry (double tap, flaky
-- network, later the offline queue) never counts twice.
--
-- Low-stock rule (mirrors isLow in packages/domain/src/ledger.ts): an item is low when its balance is at or
-- below low_threshold. Going low adds it to the shopping list once; buying it back above the threshold ticks
-- that automatic entry off.

-- One open automatic low-stock entry per item at most.
create unique index shopping_items_one_open_low_per_item on public.shopping_items (item_id)
  where source = 'low_stock' and done_at is null and item_id is not null;

create function public.sync_low_stock(p_item uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  it public.items%rowtype;
  bal numeric;
begin
  select * into it from public.items where id = p_item;
  if not found then return; end if;
  select coalesce(sum(delta), 0) into bal from public.stock_ledger where item_id = p_item;
  if it.archived_at is null and bal <= it.low_threshold then
    insert into public.shopping_items (household_id, item_id, name, source)
    values (it.household_id, it.id, it.name, 'low_stock')
    on conflict (item_id) where source = 'low_stock' and done_at is null and item_id is not null do nothing;
  else
    update public.shopping_items set done_at = now()
    where item_id = p_item and source = 'low_stock' and done_at is null;
  end if;
end;
$$;

-- Record one stock change for one item. p_delta is in base units (g, ml, each) and may be 0 when only the
-- expiry date changes. Returns the new balance. Rejects anything that would take stock below zero.
create function public.record_stock_change(
  p_entry_id uuid,
  p_item uuid,
  p_delta numeric,
  p_reason text,
  p_expiry date default null,
  p_set_expiry boolean default false
)
returns numeric
language plpgsql
security invoker
set search_path = ''
as $$
declare
  hid uuid;
  bal numeric;
begin
  select household_id into hid from public.items where id = p_item and archived_at is null;
  if hid is null then raise exception 'item not found' using errcode = 'FR005'; end if;
  perform pg_advisory_xact_lock(hashtextextended(hid::text, 0)); -- same lock as post_ledger

  -- Idempotent: a retry with the same id changes nothing.
  if p_delta <> 0 and not exists (select 1 from public.stock_ledger where id = p_entry_id) then
    insert into public.stock_ledger (id, household_id, item_id, delta, reason, created_by)
    values (p_entry_id, hid, p_item, p_delta, p_reason, auth.uid());
  end if;

  select coalesce(sum(delta), 0) into bal from public.stock_ledger where item_id = p_item;
  if bal < 0 then raise exception 'insufficient stock' using errcode = 'P0001'; end if;

  if p_set_expiry then
    update public.items set expiry_date = p_expiry where id = p_item;
  end if;
  perform public.sync_low_stock(p_item);
  return bal;
end;
$$;

-- Add a new item with its starting stock ("bought"). p_item_id is made by the client, so a retry is harmless.
create function public.add_item(
  p_item_id uuid,
  p_household uuid,
  p_name text,
  p_category text,
  p_dimension text,
  p_display_unit text,
  p_quantity numeric,
  p_low_threshold numeric,
  p_calories_per_100 numeric default null,
  p_expiry date default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if exists (select 1 from public.items where id = p_item_id) then return p_item_id; end if;
  if p_quantity < 0 then raise exception 'quantity cannot be negative' using errcode = 'FR003'; end if;
  insert into public.items (id, household_id, name, category, dimension, display_unit, low_threshold, calories_per_100, expiry_date)
  values (p_item_id, p_household, btrim(p_name), p_category, p_dimension, p_display_unit, p_low_threshold, p_calories_per_100, p_expiry);
  if p_quantity > 0 then
    -- The starting entry reuses the item id, which keeps the call idempotent.
    perform public.record_stock_change(p_item_id, p_item_id, p_quantity, 'bought');
  else
    perform public.sync_low_stock(p_item_id);
  end if;
  return p_item_id;
end;
$$;

-- Take an item out of the fridge: what is left is recorded as used up or thrown away, then it is archived.
-- History stays in the ledger for savings and waste figures.
create function public.remove_item(p_entry_id uuid, p_item uuid, p_reason text)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  bal numeric;
begin
  if p_reason not in ('used_up', 'thrown_away', 'correction') then
    raise exception 'reason must be used_up, thrown_away or correction' using errcode = 'FR003';
  end if;
  if not exists (select 1 from public.items where id = p_item and archived_at is null) then
    raise exception 'item not found' using errcode = 'FR005';
  end if;
  select coalesce(sum(delta), 0) into bal from public.stock_ledger where item_id = p_item;
  if bal > 0 then
    perform public.record_stock_change(p_entry_id, p_item, -bal, p_reason);
  end if;
  update public.items set archived_at = now() where id = p_item and archived_at is null;
  update public.shopping_items set done_at = now()
  where item_id = p_item and source = 'low_stock' and done_at is null;
end;
$$;

revoke execute on function public.sync_low_stock(uuid) from public, anon;
revoke execute on function public.record_stock_change(uuid, uuid, numeric, text, date, boolean) from public, anon;
revoke execute on function public.add_item(uuid, uuid, text, text, text, text, numeric, numeric, numeric, date) from public, anon;
revoke execute on function public.remove_item(uuid, uuid, text) from public, anon;
grant execute on function public.sync_low_stock(uuid) to authenticated;
grant execute on function public.record_stock_change(uuid, uuid, numeric, text, date, boolean) to authenticated;
grant execute on function public.add_item(uuid, uuid, text, text, text, text, numeric, numeric, numeric, date) to authenticated;
grant execute on function public.remove_item(uuid, uuid, text) to authenticated;
