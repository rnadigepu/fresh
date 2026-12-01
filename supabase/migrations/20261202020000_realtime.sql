-- Live updates for the fridge: phones in the same household see each other's changes within seconds.
-- Supabase Realtime only sends rows the listener may read under row-level security.
-- Guarded so the migration also applies to plain Postgres in CI, where the publication does not exist.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.items, public.stock_ledger, public.shopping_items;
  end if;
end $$;
