-- Milestone 5: what food is worth, for the Savings screen. Always shown as an estimate.
-- unit_price_cents: cents per base unit (per g, per ml, or per item), in the currency set in packages/config.
-- A receipt sets a real price (price_is_estimate = false). Items without one get a typical-price estimate from the
-- prices edge function (owner decision 2026-12-02), which never overwrites a receipt price.
alter table public.items
  add column unit_price_cents numeric check (unit_price_cents is null or (unit_price_cents >= 0 and unit_price_cents < 100000)),
  add column price_is_estimate boolean not null default true;

-- confirm_scan now also records the unit price from a receipt line (price for the quantity bought).
create or replace function public.confirm_scan(p_household uuid, p_reason text, p_lines jsonb)
returns int
language plpgsql
security invoker
set search_path = ''
as $$
declare
  l jsonb;
  item uuid;
  n int := 0;
begin
  if p_reason not in ('scan_confirmed', 'bought') then
    raise exception 'reason must be scan_confirmed or bought' using errcode = 'FR003';
  end if;
  if jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 or jsonb_array_length(p_lines) > 60 then
    raise exception 'between 1 and 60 lines' using errcode = 'FR003';
  end if;
  if not public.is_household_member(p_household) then
    raise exception 'not a member of this household' using errcode = 'FR004';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_household::text, 0));

  for l in select * from jsonb_array_elements(p_lines) loop
    if (l ->> 'quantity')::numeric is null or (l ->> 'quantity')::numeric <= 0 then
      raise exception 'quantity must be above zero' using errcode = 'FR003';
    end if;

    if l ? 'item_id' and l ->> 'item_id' is not null then
      item := (l ->> 'item_id')::uuid;
      if not exists (select 1 from public.items where id = item and household_id = p_household and archived_at is null) then
        raise exception 'item not found' using errcode = 'FR005';
      end if;
    else
      item := (l ->> 'new_item_id')::uuid;
      if not exists (select 1 from public.items where id = item) then
        insert into public.items (id, household_id, name, category, dimension, display_unit, low_threshold)
        values (item, p_household, btrim(l ->> 'name'), l ->> 'category', l ->> 'dimension', l ->> 'display_unit',
                coalesce((l ->> 'low_threshold')::numeric, 0));
      end if;
    end if;

    perform public.record_stock_change(
      (l ->> 'entry_id')::uuid, item, (l ->> 'quantity')::numeric, p_reason,
      nullif(l ->> 'expiry', '')::date, l ->> 'expiry' is not null);

    if l ->> 'price_cents' is not null then
      update public.items
      set last_price_cents = (l ->> 'price_cents')::int,
          unit_price_cents = least((l ->> 'price_cents')::numeric / (l ->> 'quantity')::numeric, 99999),
          price_is_estimate = false
      where id = item;
    end if;
    n := n + 1;
  end loop;
  return n;
end;
$$;
