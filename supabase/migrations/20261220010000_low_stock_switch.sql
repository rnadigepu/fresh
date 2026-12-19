-- Owner request 2026-12-20 (decision 0026): food running low no longer goes on the shopping list by itself. Each
-- household has a switch, off by default, and only the household owner can change it (households_update policy).
-- With the switch off, going low adds nothing; buying an item back above its limit still ticks off any automatic
-- entry that is already there. The open automatic entries are cleared once, as the owner asked.

alter table public.households
  add column auto_add_low_stock boolean not null default false;

create or replace function public.sync_low_stock(p_item uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  it public.items%rowtype;
  bal numeric;
  auto boolean;
begin
  select * into it from public.items where id = p_item;
  if not found then return; end if;
  select coalesce(sum(delta), 0) into bal from public.stock_ledger where item_id = p_item;
  if it.archived_at is null and bal <= it.low_threshold then
    select h.auto_add_low_stock into auto from public.households h where h.id = it.household_id;
    if coalesce(auto, false) then
      insert into public.shopping_items (household_id, item_id, name, source)
      values (it.household_id, it.id, it.name, 'low_stock')
      on conflict (item_id) where source = 'low_stock' and done_at is null and item_id is not null do nothing;
    end if;
  else
    update public.shopping_items set done_at = now()
    where item_id = p_item and source = 'low_stock' and done_at is null;
  end if;
end;
$$;

delete from public.shopping_items where source = 'low_stock' and done_at is null;
