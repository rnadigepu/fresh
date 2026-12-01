-- Milestone 3: confirmed scans go into the fridge in ONE transaction.
-- Scan photos are never stored (owner decision 2026-12-02); only the confirmed list reaches the database.

-- Last price paid, from a receipt, in the household's local currency (whole cents). Used later for
-- shopping list estimates.
alter table public.items add column last_price_cents int check (last_price_cents is null or last_price_cents between 0 and 10000000);

-- p_lines: array of up to 60 objects, each either
--   restock: { "entry_id": uuid, "item_id": uuid, "quantity": base units, "expiry": date|null, "price_cents": int|null }
--   new:     { "entry_id": uuid, "new_item_id": uuid, "name": text, "category": text, "dimension": text,
--              "display_unit": text, "quantity": base units, "low_threshold": base units,
--              "expiry": date|null, "price_cents": int|null }
-- p_reason: 'scan_confirmed' (fridge photo) or 'bought' (receipt).
-- Ids come from the client, so retrying the same confirmation changes nothing. Runs as the caller (RLS applies).
create function public.confirm_scan(p_household uuid, p_reason text, p_lines jsonb)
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

    -- record_stock_change is idempotent on entry_id and keeps the low-stock list in step.
    perform public.record_stock_change(
      (l ->> 'entry_id')::uuid, item, (l ->> 'quantity')::numeric, p_reason,
      nullif(l ->> 'expiry', '')::date, l ->> 'expiry' is not null);

    if l ->> 'price_cents' is not null then
      update public.items set last_price_cents = (l ->> 'price_cents')::int where id = item;
    end if;
    n := n + 1;
  end loop;
  return n;
end;
$$;

revoke execute on function public.confirm_scan(uuid, text, jsonb) from public, anon;
grant execute on function public.confirm_scan(uuid, text, jsonb) to authenticated;
