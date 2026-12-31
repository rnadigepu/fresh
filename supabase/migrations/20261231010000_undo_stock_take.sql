-- Owner request 2026-12-31 (decision 0034): Undo right after food is binned, used up or removed.
-- The ledger stays append-only: undo adds a 'correction' for the same amount whose ref_id is the entry it undoes, so
-- savings and waste can leave both out (withoutUndone in packages/domain/src/savings.ts). A removed item comes back
-- with its date, shelf and picture. One transaction, as the caller, so row-level security still decides.
-- Only food taken out by hand can be undone, not cooking or buying. Undoing the same entry twice changes nothing.

create function public.undo_stock_take(p_entry_id uuid, p_item uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  it public.items%rowtype;
  entry public.stock_ledger%rowtype;
begin
  select * into it from public.items where id = p_item;
  if not found then raise exception 'item not found' using errcode = 'FR005'; end if;
  perform pg_advisory_xact_lock(hashtextextended(it.household_id::text, 0)); -- same lock as record_stock_change
  select * into it from public.items where id = p_item; -- again: it may have changed while waiting for the lock

  select * into entry from public.stock_ledger where id = p_entry_id and item_id = p_item;
  if found then
    if entry.delta >= 0 or entry.reason not in ('used_up', 'thrown_away') then
      raise exception 'only food used up or thrown away can be undone' using errcode = 'FR003';
    end if;
    if exists (
      select 1 from public.stock_ledger
      where item_id = p_item and reason = 'correction' and ref_id = p_entry_id
    ) then
      return; -- already undone
    end if;
    insert into public.stock_ledger (household_id, item_id, delta, reason, ref_id, created_by)
    values (it.household_id, p_item, -entry.delta, 'correction', p_entry_id, auth.uid());
  elsif it.archived_at is null then
    raise exception 'nothing to undo' using errcode = 'FR005';
  end if; -- no entry but removed: the item was already empty, so only the item itself comes back

  if it.archived_at is not null then
    update public.items set archived_at = null where id = p_item;
    -- Removing ticked off its automatic shopping line at the same moment; reopen it. One at most: an item may have
    -- only one open automatic line.
    update public.shopping_items set done_at = null
    where id = (
      select id from public.shopping_items
      where item_id = p_item and source = 'low_stock' and done_at = it.archived_at
      order by created_at desc, id limit 1
    ) and not exists (
      select 1 from public.shopping_items
      where item_id = p_item and source = 'low_stock' and done_at is null
    );
  end if;
  perform public.sync_low_stock(p_item);
end;
$$;

revoke execute on function public.undo_stock_take(uuid, uuid) from public, anon;
grant execute on function public.undo_stock_take(uuid, uuid) to authenticated;
