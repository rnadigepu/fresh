-- Security and ledger tests. Run after the migration. Any failed assertion raises an error and stops the run.
-- Local usage: see supabase/tests/README.md

\set ON_ERROR_STOP on
begin;

-- Two users in two households, plus one outsider. Created as the superuser (bypasses RLS).
insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'alice@example.test'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'bob@example.test'),
  ('cccccccc-0000-0000-0000-000000000003', 'eve@example.test');

create function pg_temp.as_user(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid)::text, true);
  execute 'set local role authenticated';
end $$;
create function pg_temp.as_super() returns void language plpgsql as $$
begin
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);
end $$;

-- Alice creates household A with a person who has allergies, and a milk item.
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
insert into public.households (id, name, created_by) values ('a0000000-0000-0000-0000-00000000000a', 'Alice home', 'aaaaaaaa-0000-0000-0000-000000000001');
insert into public.household_members (household_id, user_id, role) values ('a0000000-0000-0000-0000-00000000000a', 'aaaaaaaa-0000-0000-0000-000000000001', 'owner');
insert into public.household_people (household_id, display_name, allergies, health_conditions)
  values ('a0000000-0000-0000-0000-00000000000a', 'Alice', array['peanuts'], array['diabetes']);
insert into public.items (id, household_id, name, dimension, display_unit, low_threshold)
  values ('11111111-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-00000000000a', 'Milk', 'volume', 'l', 500);
select public.post_ledger('a0000000-0000-0000-0000-00000000000a',
  '[{"item_id":"11111111-0000-0000-0000-000000000001","delta":1000,"reason":"bought"}]'::jsonb);

-- Bob creates household B.
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
insert into public.households (id, name, created_by) values ('b0000000-0000-0000-0000-00000000000b', 'Bob home', 'bbbbbbbb-0000-0000-0000-000000000002');
insert into public.household_members (household_id, user_id, role) values ('b0000000-0000-0000-0000-00000000000b', 'bbbbbbbb-0000-0000-0000-000000000002', 'owner');

-- 1. Bob cannot see Alice's data at all.
do $$ declare n int; begin
  select count(*) into n from public.households where id = 'a0000000-0000-0000-0000-00000000000a';
  if n <> 0 then raise exception 'FAIL: Bob can see Alice household'; end if;
  select count(*) into n from public.household_people;
  if n <> 0 then raise exception 'FAIL: Bob can see Alice people (health data!)'; end if;
  select count(*) into n from public.items;
  if n <> 0 then raise exception 'FAIL: Bob can see Alice items'; end if;
  select count(*) into n from public.stock_ledger;
  if n <> 0 then raise exception 'FAIL: Bob can see Alice ledger'; end if;
  select count(*) into n from public.stock_balances;
  if n <> 0 then raise exception 'FAIL: Bob can see Alice balances'; end if;
end $$;

-- 2. Bob cannot write into Alice's household.
do $$ begin
  begin
    insert into public.items (household_id, name, dimension, display_unit) values ('a0000000-0000-0000-0000-00000000000a', 'Hack', 'count', 'each');
    raise exception 'FAIL: Bob inserted an item into Alice household';
  exception when insufficient_privilege or check_violation then null; -- expected
  end;
  begin
    perform public.post_ledger('a0000000-0000-0000-0000-00000000000a',
      '[{"item_id":"11111111-0000-0000-0000-000000000001","delta":-100,"reason":"used_up"}]'::jsonb);
    raise exception 'FAIL: Bob posted to Alice ledger';
  exception when insufficient_privilege or check_violation or others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end $$;

-- 3. Bob cannot add himself to Alice's household.
do $$ begin
  begin
    insert into public.household_members (household_id, user_id, role) values ('a0000000-0000-0000-0000-00000000000a', 'bbbbbbbb-0000-0000-0000-000000000002', 'member');
    raise exception 'FAIL: Bob joined Alice household';
  exception when insufficient_privilege or check_violation then null;
  end;
end $$;

-- 4. Alice can read her own data, and the balance is right.
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
do $$ declare b numeric; begin
  select balance into b from public.stock_balances where item_id = '11111111-0000-0000-0000-000000000001';
  if b <> 1000 then raise exception 'FAIL: expected balance 1000, got %', b; end if;
end $$;

-- 5. Overspending is rejected and rolls the whole batch back.
do $$ declare b numeric; begin
  begin
    perform public.post_ledger('a0000000-0000-0000-0000-00000000000a',
      '[{"item_id":"11111111-0000-0000-0000-000000000001","delta":-300,"reason":"cooked"},
        {"item_id":"11111111-0000-0000-0000-000000000001","delta":-900,"reason":"cooked"}]'::jsonb);
    raise exception 'FAIL: overspend was allowed';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;
end $$;

-- 6. Ledger is append-only, even for the household owner.
do $$ begin
  begin
    update public.stock_ledger set delta = 5;
    raise exception 'FAIL: ledger update allowed';
  exception when others then if sqlerrm like 'FAIL:%' then raise; end if; end;
  begin
    delete from public.stock_ledger;
    raise exception 'FAIL: ledger delete allowed';
  exception when others then if sqlerrm like 'FAIL:%' then raise; end if; end;
end $$;

-- 7. A valid cook goes through, and a low-stock balance is visible.
select public.post_ledger('a0000000-0000-0000-0000-00000000000a',
  '[{"item_id":"11111111-0000-0000-0000-000000000001","delta":-700,"reason":"cooked"}]'::jsonb);
do $$ declare b numeric; begin
  select balance into b from public.stock_balances where item_id = '11111111-0000-0000-0000-000000000001';
  if b <> 300 then raise exception 'FAIL: expected balance 300, got %', b; end if;
end $$;

-- 8. Anonymous users see nothing and can do nothing.
select pg_temp.as_super();
set local role anon;
do $$ begin
  begin
    perform count(*) from public.households;
    raise exception 'FAIL: anon can read households';
  exception when insufficient_privilege then null; end;
end $$;

-- 9. Invalid allergen values are rejected at the database level.
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
do $$ begin
  begin
    insert into public.household_people (household_id, display_name, allergies) values ('a0000000-0000-0000-0000-00000000000a', 'Kid', array['pollen']);
    raise exception 'FAIL: unknown allergen accepted';
  exception when check_violation then null; end;
end $$;

-- 10. Deleting a household cascades cleanly, including ledger rows (account deletion path).
select pg_temp.as_super();
delete from public.households where id = 'a0000000-0000-0000-0000-00000000000a';
do $$ declare n int; begin
  select count(*) into n from public.stock_ledger;
  if n <> 0 then raise exception 'FAIL: ledger rows remain after household delete'; end if;
end $$;

rollback;
\echo ALL SECURITY TESTS PASSED
