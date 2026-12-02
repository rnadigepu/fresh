-- Rename a fridge item. Open shopping list lines for the item take the new name too, so the list matches
-- the fridge. History is untouched: ledger rows point at the item id, not its name.
-- Runs as the caller (RLS applies): only members of the item's household can rename it.
create function public.rename_item(p_item uuid, p_name text)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  clean text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  hid uuid;
begin
  if length(clean) not between 1 and 80 then
    raise exception 'name must be 1 to 80 characters' using errcode = 'FR003';
  end if;
  select household_id into hid from public.items where id = p_item and archived_at is null;
  if hid is null then raise exception 'item not found' using errcode = 'FR005'; end if;

  update public.items set name = clean where id = p_item;
  update public.shopping_items set name = clean where item_id = p_item and done_at is null;
  return clean;
end;
$$;

revoke execute on function public.rename_item(uuid, text) from public, anon;
grant execute on function public.rename_item(uuid, text) to authenticated;
