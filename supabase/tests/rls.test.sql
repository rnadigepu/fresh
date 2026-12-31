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
insert into public.household_people (id, household_id, user_id, display_name, allergies, safety_confirmed_at)
  values ('a1000000-0000-0000-0000-00000000000a', 'a0000000-0000-0000-0000-00000000000a',
          'aaaaaaaa-0000-0000-0000-000000000001', 'Alice', array['peanuts'], now());
-- Health data lives in its own private table (migration 20261201020000).
insert into public.person_health (person_id, household_id, health_conditions)
  values ('a1000000-0000-0000-0000-00000000000a', 'a0000000-0000-0000-0000-00000000000a', array['diabetes']);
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
  if n <> 0 then raise exception 'FAIL: Bob can see Alice people (allergies!)'; end if;
  select count(*) into n from public.person_health;
  if n <> 0 then raise exception 'FAIL: Bob can see Alice health data'; end if;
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

-- ---------------------------------------------------------------------------
-- Milestone 1: accounts, invites, private health data, account deletion
-- ---------------------------------------------------------------------------

-- 11. Every new account gets a profile automatically.
select pg_temp.as_super();
do $$ begin
  if not exists (select 1 from public.profiles where id = 'cccccccc-0000-0000-0000-000000000003') then
    raise exception 'FAIL: profile not created for a new user';
  end if;
end $$;

-- 12. Invites: only the owner can create one, and it lets exactly one person join, once.
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select set_config('test.invite', public.create_invite('a0000000-0000-0000-0000-00000000000a'), true);
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000003'); -- Eve, not in any household yet
do $$ begin
  begin
    perform public.create_invite('a0000000-0000-0000-0000-00000000000a');
    raise exception 'FAIL: non-member created an invite';
  exception when sqlstate 'FR004' then null; end;
  begin
    perform public.join_household('NOTACODE', 'Eve');
    raise exception 'FAIL: made-up invite code accepted';
  exception when sqlstate 'FR002' then null; end;
end $$;
select public.join_household(lower(current_setting('test.invite')), 'Eve'); -- codes are case-insensitive
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
do $$ begin
  begin
    perform public.join_household(current_setting('test.invite'), 'Bob');
    raise exception 'FAIL: a used invite was accepted again';
  exception when sqlstate 'FR002' then null; end;
end $$;
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select set_config('test.invite2', public.create_invite('a0000000-0000-0000-0000-00000000000a'), true);
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002'); -- Bob already has household B
do $$ begin
  begin
    perform public.join_household(current_setting('test.invite2'), 'Bob');
    raise exception 'FAIL: joined a second household';
  exception when sqlstate 'FR001' then null; end;
  begin
    perform public.create_household('Bob again');
    raise exception 'FAIL: created a second household';
  exception when sqlstate 'FR001' then null; end;
end $$;

-- 13. Health data is private: Eve, now in Alice's household, sees Alice's allergies but not her health data,
--     and cannot change Alice's answers.
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000003');
do $$ declare n int; begin
  select count(*) into n from public.household_people where display_name = 'Alice' and 'peanuts' = any (allergies);
  if n <> 1 then raise exception 'FAIL: co-member cannot see allergies (needed for safe recipes)'; end if;
  select count(*) into n from public.person_health;
  if n <> 0 then raise exception 'FAIL: co-member can see another adult''s health data'; end if;
  update public.household_people set allergies = '{}' where display_name = 'Alice';
  select count(*) into n from public.household_people where display_name = 'Alice' and 'peanuts' = any (allergies);
  if n <> 1 then raise exception 'FAIL: co-member changed another adult''s allergies'; end if;
end $$;
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
do $$ declare n int; begin
  select count(*) into n from public.person_health;
  if n <> 1 then raise exception 'FAIL: Alice cannot see her own health data'; end if;
end $$;

-- 14. A person without an account (a child): any member can add and edit them; only the owner manages their health.
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000003');
insert into public.household_people (id, household_id, display_name, allergies, safety_confirmed_at)
  values ('d1000000-0000-0000-0000-00000000000a', 'a0000000-0000-0000-0000-00000000000a', 'Sam', array['milk'], now());
update public.household_people set avoided_foods = array['olives'] where id = 'd1000000-0000-0000-0000-00000000000a';
do $$ begin
  if not exists (select 1 from public.household_people where id = 'd1000000-0000-0000-0000-00000000000a' and avoided_foods = array['olives']) then
    raise exception 'FAIL: member could not edit a child''s foods to avoid';
  end if;
  begin
    insert into public.person_health (person_id, household_id, health_conditions)
      values ('d1000000-0000-0000-0000-00000000000a', 'a0000000-0000-0000-0000-00000000000a', array['other']);
    raise exception 'FAIL: non-owner wrote a child''s health data';
  exception when insufficient_privilege then null; end;
end $$;
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
insert into public.person_health (person_id, household_id, health_conditions)
  values ('d1000000-0000-0000-0000-00000000000a', 'a0000000-0000-0000-0000-00000000000a', array['other']);
do $$ declare n int; begin
  select count(*) into n from public.person_health;
  if n <> 2 then raise exception 'FAIL: owner should see own and child health rows, got %', n; end if;
end $$;

-- 15. Deleting an account: the earliest other member becomes owner, the leaver's data goes, shared history stays.
select pg_temp.as_super();
insert into auth.users (id, email) values
  ('dddddddd-0000-0000-0000-000000000004', 'dave@example.test'),
  ('ffffffff-0000-0000-0000-000000000006', 'fay@example.test');
select pg_temp.as_user('dddddddd-0000-0000-0000-000000000004');
select set_config('test.hc', public.create_household('Dave')::text, true);
insert into public.items (id, household_id, name, dimension, display_unit)
  values ('22222222-0000-0000-0000-000000000002', current_setting('test.hc')::uuid, 'Rice', 'mass', 'g');
select public.post_ledger(current_setting('test.hc')::uuid,
  '[{"item_id":"22222222-0000-0000-0000-000000000002","delta":500,"reason":"bought"}]'::jsonb);
select set_config('test.invite3', public.create_invite(current_setting('test.hc')::uuid), true);
select pg_temp.as_user('ffffffff-0000-0000-0000-000000000006');
select public.join_household(current_setting('test.invite3'), 'Fay');
select pg_temp.as_user('dddddddd-0000-0000-0000-000000000004');
select public.delete_my_account();
select pg_temp.as_super();
do $$ declare n int; r text; begin
  select count(*) into n from auth.users where id = 'dddddddd-0000-0000-0000-000000000004';
  if n <> 0 then raise exception 'FAIL: account not deleted'; end if;
  select count(*) into n from public.profiles where id = 'dddddddd-0000-0000-0000-000000000004';
  if n <> 0 then raise exception 'FAIL: profile left behind'; end if;
  select count(*) into n from public.household_people where household_id = current_setting('test.hc')::uuid and display_name = 'Dave';
  if n <> 0 then raise exception 'FAIL: leaver''s person row left behind'; end if;
  select role into r from public.household_members where user_id = 'ffffffff-0000-0000-0000-000000000006';
  if r is distinct from 'owner' then raise exception 'FAIL: next member did not become owner'; end if;
  select count(*) into n from public.stock_ledger where household_id = current_setting('test.hc')::uuid;
  if n = 0 then raise exception 'FAIL: shared household history was lost'; end if;
end $$;
-- The last member leaving deletes the household and everything in it.
select pg_temp.as_user('ffffffff-0000-0000-0000-000000000006');
select public.delete_my_account();
select pg_temp.as_super();
do $$ declare n int; begin
  select count(*) into n from public.households where id = current_setting('test.hc')::uuid;
  if n <> 0 then raise exception 'FAIL: empty household not deleted'; end if;
  select count(*) into n from public.stock_ledger where household_id = current_setting('test.hc')::uuid;
  if n <> 0 then raise exception 'FAIL: ledger rows remain after last member left'; end if;
end $$;

-- 16. Anonymous users cannot call the account functions.
set local role anon;
do $$ begin
  begin
    perform public.create_household('Anon');
    raise exception 'FAIL: anon called create_household';
  exception when insufficient_privilege then null; end;
  begin
    perform public.join_household('ABCDEFGH', 'Anon');
    raise exception 'FAIL: anon called join_household';
  exception when insufficient_privilege then null; end;
end $$;

-- ---------------------------------------------------------------------------
-- Milestone 2: stock functions and the automatic shopping list
-- ---------------------------------------------------------------------------

-- 17. add_item creates the item with its starting stock in one step, and a retry does not add it twice.
select pg_temp.as_super(); -- test 16 left the session as anon
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select public.add_item('33333333-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-00000000000a',
  'Greek yogurt', 'dairy', 'mass', 'g', 500, 200);
select public.add_item('33333333-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-00000000000a',
  'Greek yogurt', 'dairy', 'mass', 'g', 500, 200);
do $$ declare n int; b numeric; begin
  select count(*) into n from public.items where id = '33333333-0000-0000-0000-000000000003';
  if n <> 1 then raise exception 'FAIL: add_item retry created % items', n; end if;
  select balance into b from public.stock_balances where item_id = '33333333-0000-0000-0000-000000000003';
  if b <> 500 then raise exception 'FAIL: expected 500 g after add_item retry, got %', b; end if;
  select count(*) into n from public.shopping_items where item_id = '33333333-0000-0000-0000-000000000003';
  if n <> 0 then raise exception 'FAIL: item above its limit was put on the shopping list'; end if;
end $$;

-- 17b. With the household's auto-add switch off (the default), going low puts nothing on the list (decision 0026).
select public.record_stock_change('44444444-0000-0000-0000-000000000001', '33333333-0000-0000-0000-000000000003', -350, 'used_up');
do $$ declare n int; on_ boolean; begin
  select auto_add_low_stock into on_ from public.households where id = 'a0000000-0000-0000-0000-00000000000a';
  if on_ then raise exception 'FAIL: auto-add should be off for a new household'; end if;
  select count(*) into n from public.shopping_items where item_id = '33333333-0000-0000-0000-000000000003';
  if n <> 0 then raise exception 'FAIL: low item added to the list with auto-add off, got %', n; end if;
end $$;
-- The owner turns it on; the tests below run with it on.
update public.households set auto_add_low_stock = true where id = 'a0000000-0000-0000-0000-00000000000a';

-- 18. Going low adds the item to the shopping list exactly once; a retried change does not count twice.
select public.record_stock_change('44444444-0000-0000-0000-000000000001', '33333333-0000-0000-0000-000000000003', -350, 'used_up');
select public.record_stock_change('44444444-0000-0000-0000-000000000001', '33333333-0000-0000-0000-000000000003', -350, 'used_up');
select public.record_stock_change('44444444-0000-0000-0000-000000000002', '33333333-0000-0000-0000-000000000003', -50, 'used_up');
do $$ declare n int; b numeric; begin
  select balance into b from public.stock_balances where item_id = '33333333-0000-0000-0000-000000000003';
  if b <> 100 then raise exception 'FAIL: expected 100 g (retry must not double count), got %', b; end if;
  select count(*) into n from public.shopping_items
  where item_id = '33333333-0000-0000-0000-000000000003' and source = 'low_stock' and done_at is null;
  if n <> 1 then raise exception 'FAIL: expected one open low-stock entry, got %', n; end if;
end $$;

-- 19. Buying it back above the limit ticks the automatic entry off.
select public.record_stock_change('44444444-0000-0000-0000-000000000003', '33333333-0000-0000-0000-000000000003', 400, 'bought');
do $$ declare n int; begin
  select count(*) into n from public.shopping_items
  where item_id = '33333333-0000-0000-0000-000000000003' and source = 'low_stock' and done_at is null;
  if n <> 0 then raise exception 'FAIL: low-stock entry still open after restocking'; end if;
end $$;

-- 20. A change that would go below zero is rejected and changes nothing.
do $$ declare b numeric; begin
  begin
    perform public.record_stock_change('44444444-0000-0000-0000-000000000004', '33333333-0000-0000-0000-000000000003', -600, 'used_up');
    raise exception 'FAIL: stock went below zero';
  exception when others then if sqlerrm like 'FAIL:%' then raise; end if; end;
  select balance into b from public.stock_balances where item_id = '33333333-0000-0000-0000-000000000003';
  if b <> 500 then raise exception 'FAIL: rejected change still altered stock, got %', b; end if;
end $$;

-- 21. Changing only the expiry date writes no ledger row.
select public.record_stock_change('44444444-0000-0000-0000-000000000005', '33333333-0000-0000-0000-000000000003', 0, 'correction', date '2030-01-15', true);
do $$ declare n int; d date; begin
  select expiry_date into d from public.items where id = '33333333-0000-0000-0000-000000000003';
  if d is distinct from date '2030-01-15' then raise exception 'FAIL: expiry not updated'; end if;
  select count(*) into n from public.stock_ledger where id = '44444444-0000-0000-0000-000000000005';
  if n <> 0 then raise exception 'FAIL: expiry-only change wrote a ledger row'; end if;
end $$;

-- 22. Outsiders cannot change, add or remove items in someone else's household.
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
do $$ begin
  begin
    perform public.record_stock_change('44444444-0000-0000-0000-000000000006', '33333333-0000-0000-0000-000000000003', -10, 'used_up');
    raise exception 'FAIL: outsider changed stock';
  exception when sqlstate 'FR005' then null; end;
  begin
    perform public.remove_item('44444444-0000-0000-0000-000000000007', '33333333-0000-0000-0000-000000000003', 'thrown_away');
    raise exception 'FAIL: outsider removed an item';
  exception when sqlstate 'FR005' then null; end;
  begin
    perform public.add_item('55555555-0000-0000-0000-000000000005', 'a0000000-0000-0000-0000-00000000000a',
      'Hack', 'other', 'count', 'each', 1, 0);
    raise exception 'FAIL: outsider added an item';
  exception when insufficient_privilege then null; end;
end $$;

-- 23. Removing an item records what was left as thrown away, archives it, and keeps the history.
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000003'); -- Eve, a member
select public.remove_item('44444444-0000-0000-0000-000000000008', '33333333-0000-0000-0000-000000000003', 'thrown_away');
do $$ declare n int; begin
  select count(*) into n from public.stock_balances where item_id = '33333333-0000-0000-0000-000000000003';
  if n <> 0 then raise exception 'FAIL: removed item still listed in the fridge'; end if;
  select count(*) into n from public.stock_ledger
  where item_id = '33333333-0000-0000-0000-000000000003' and reason = 'thrown_away' and delta = -500;
  if n <> 1 then raise exception 'FAIL: removal did not record the 500 g thrown away'; end if;
  select count(*) into n from public.stock_ledger where item_id = '33333333-0000-0000-0000-000000000003';
  if n < 4 then raise exception 'FAIL: history lost on removal'; end if;
end $$;

-- 23b. Undo (decision 0034): the food comes back, the history stays, twice changes nothing, only for food taken out.
select public.add_item('55555555-0000-0000-0000-0000000000a1', 'a0000000-0000-0000-0000-00000000000a',
  'Undo milk', 'dairy', 'volume', 'ml', 1000, 100, null, '2027-01-05');
select public.record_stock_change('44444444-0000-0000-0000-0000000000a1', '55555555-0000-0000-0000-0000000000a1', -250, 'thrown_away');
select public.undo_stock_take('44444444-0000-0000-0000-0000000000a1', '55555555-0000-0000-0000-0000000000a1');
select public.undo_stock_take('44444444-0000-0000-0000-0000000000a1', '55555555-0000-0000-0000-0000000000a1');
do $$ declare n int; b numeric; begin
  select balance into b from public.stock_balances where item_id = '55555555-0000-0000-0000-0000000000a1';
  if b <> 1000 then raise exception 'FAIL: undo of a part should give 1000, got %', b; end if;
  select count(*) into n from public.stock_ledger
  where item_id = '55555555-0000-0000-0000-0000000000a1' and reason = 'correction' and delta = 250
    and ref_id = '44444444-0000-0000-0000-0000000000a1';
  if n <> 1 then raise exception 'FAIL: undo should add one linked correction, got %', n; end if;
end $$;
select public.remove_item('44444444-0000-0000-0000-0000000000a2', '55555555-0000-0000-0000-0000000000a1', 'used_up');
select public.undo_stock_take('44444444-0000-0000-0000-0000000000a2', '55555555-0000-0000-0000-0000000000a1');
do $$ declare n int; b numeric; begin
  select balance into b from public.stock_balances where item_id = '55555555-0000-0000-0000-0000000000a1';
  if b is distinct from 1000 then raise exception 'FAIL: undo of a removal should give 1000, got %', b; end if;
  select count(*) into n from public.items
  where id = '55555555-0000-0000-0000-0000000000a1' and archived_at is null and expiry_date = '2027-01-05';
  if n <> 1 then raise exception 'FAIL: the removed item did not come back with its date'; end if;
  select count(*) into n from public.shopping_items
  where item_id = '55555555-0000-0000-0000-0000000000a1' and done_at is null;
  if n <> 0 then raise exception 'FAIL: undo left the item on the shopping list'; end if;
  begin
    perform public.undo_stock_take('55555555-0000-0000-0000-0000000000a1', '55555555-0000-0000-0000-0000000000a1');
    raise exception 'FAIL: buying was undone';
  exception when sqlstate 'FR003' then null; end;
end $$;
-- An empty item writes no entry when removed; undo still brings it back.
select public.record_stock_change('44444444-0000-0000-0000-0000000000a3', '55555555-0000-0000-0000-0000000000a1', -1000, 'used_up');
select public.remove_item('44444444-0000-0000-0000-0000000000a4', '55555555-0000-0000-0000-0000000000a1', 'used_up');
select public.undo_stock_take('44444444-0000-0000-0000-0000000000a4', '55555555-0000-0000-0000-0000000000a1');
do $$ declare n int; begin
  select count(*) into n from public.stock_balances
  where item_id = '55555555-0000-0000-0000-0000000000a1' and balance = 0;
  if n <> 1 then raise exception 'FAIL: the removed empty item did not come back'; end if;
  select count(*) into n from public.shopping_items
  where item_id = '55555555-0000-0000-0000-0000000000a1' and source = 'low_stock' and done_at is null;
  if n <> 1 then raise exception 'FAIL: the empty item should be back on the shopping list once, got %', n; end if;
end $$;
-- An outsider cannot undo.
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
do $$ begin
  begin
    perform public.undo_stock_take('44444444-0000-0000-0000-0000000000a3', '55555555-0000-0000-0000-0000000000a1');
    raise exception 'FAIL: outsider undid a change';
  exception when sqlstate 'FR005' then null; end;
end $$;
select pg_temp.as_user('cccccccc-0000-0000-0000-000000000003');
-- Gone again, so the tests below see the fridge as before.
select public.remove_item('44444444-0000-0000-0000-0000000000a5', '55555555-0000-0000-0000-0000000000a1', 'used_up');

-- ---------------------------------------------------------------------------
-- Milestone 3: confirming a scan
-- ---------------------------------------------------------------------------

-- 24. A confirmed receipt restocks an existing item and adds a new one in one step; a retry changes nothing.
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select public.confirm_scan('a0000000-0000-0000-0000-00000000000a', 'bought', '[
  {"entry_id":"66666666-0000-0000-0000-000000000001","item_id":"11111111-0000-0000-0000-000000000001","quantity":1000,"expiry":"2030-02-01","price_cents":210},
  {"entry_id":"66666666-0000-0000-0000-000000000002","new_item_id":"77777777-0000-0000-0000-000000000001","name":"Bread","category":"bakery","dimension":"count","display_unit":"each","quantity":1,"low_threshold":0,"expiry":null,"price_cents":350}
]'::jsonb);
select public.confirm_scan('a0000000-0000-0000-0000-00000000000a', 'bought', '[
  {"entry_id":"66666666-0000-0000-0000-000000000001","item_id":"11111111-0000-0000-0000-000000000001","quantity":1000,"expiry":"2030-02-01","price_cents":210},
  {"entry_id":"66666666-0000-0000-0000-000000000002","new_item_id":"77777777-0000-0000-0000-000000000001","name":"Bread","category":"bakery","dimension":"count","display_unit":"each","quantity":1,"low_threshold":0,"expiry":null,"price_cents":350}
]'::jsonb);
do $$ declare b numeric; n int; d date; p int; begin
  select balance into b from public.stock_balances where item_id = '11111111-0000-0000-0000-000000000001';
  if b <> 1300 then raise exception 'FAIL: milk should be 300 + 1000 = 1300 after a retried confirm, got %', b; end if;
  select count(*) into n from public.items where id = '77777777-0000-0000-0000-000000000001';
  if n <> 1 then raise exception 'FAIL: retried confirm created % breads', n; end if;
  select expiry_date, last_price_cents into d, p from public.items where id = '11111111-0000-0000-0000-000000000001';
  if d is distinct from date '2030-02-01' or p is distinct from 210 then raise exception 'FAIL: expiry or price not saved'; end if;
  select count(*) into n from public.stock_ledger where id in ('66666666-0000-0000-0000-000000000001','66666666-0000-0000-0000-000000000002') and reason = 'bought';
  if n <> 2 then raise exception 'FAIL: expected two bought entries, got %', n; end if;
end $$;

-- 25. Bad confirmations are rejected whole: an empty list, a zero quantity, a wrong reason.
do $$ declare n int; begin
  begin
    perform public.confirm_scan('a0000000-0000-0000-0000-00000000000a', 'bought', '[]'::jsonb);
    raise exception 'FAIL: empty confirm accepted';
  exception when sqlstate 'FR003' then null; end;
  begin
    perform public.confirm_scan('a0000000-0000-0000-0000-00000000000a', 'bought', '[
      {"entry_id":"66666666-0000-0000-0000-000000000003","new_item_id":"77777777-0000-0000-0000-000000000002","name":"Jam","category":"pantry","dimension":"count","display_unit":"each","quantity":1,"low_threshold":0},
      {"entry_id":"66666666-0000-0000-0000-000000000004","item_id":"11111111-0000-0000-0000-000000000001","quantity":0}
    ]'::jsonb);
    raise exception 'FAIL: zero quantity accepted';
  exception when sqlstate 'FR003' then null; end;
  select count(*) into n from public.items where id = '77777777-0000-0000-0000-000000000002';
  if n <> 0 then raise exception 'FAIL: a rejected confirm still added an item'; end if;
  begin
    perform public.confirm_scan('a0000000-0000-0000-0000-00000000000a', 'used_up', '[
      {"entry_id":"66666666-0000-0000-0000-000000000005","item_id":"11111111-0000-0000-0000-000000000001","quantity":1}
    ]'::jsonb);
    raise exception 'FAIL: wrong reason accepted';
  exception when sqlstate 'FR003' then null; end;
end $$;

-- 26. Outsiders cannot confirm a scan into someone else's household.
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
do $$ begin
  begin
    perform public.confirm_scan('a0000000-0000-0000-0000-00000000000a', 'bought', '[
      {"entry_id":"66666666-0000-0000-0000-000000000006","item_id":"11111111-0000-0000-0000-000000000001","quantity":5}
    ]'::jsonb);
    raise exception 'FAIL: outsider confirmed a scan';
  exception when sqlstate 'FR004' then null; end;
end $$;

-- ---------------------------------------------------------------------------
-- Milestone 4: cooking and recipe ideas
-- ---------------------------------------------------------------------------

-- 27. "I cooked this" takes every ingredient in one step, marks it cooked, adds low items to the shopping
--     list, and a retry changes nothing. Milk is 1300 ml (threshold 500); bread is 1.
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select public.cook_recipe('a0000000-0000-0000-0000-00000000000a', '88888888-0000-0000-0000-000000000001', '[
  {"entry_id":"88888888-0000-0000-0000-000000000011","item_id":"11111111-0000-0000-0000-000000000001","delta":-900},
  {"entry_id":"88888888-0000-0000-0000-000000000012","item_id":"77777777-0000-0000-0000-000000000001","delta":-1}
]'::jsonb);
select public.cook_recipe('a0000000-0000-0000-0000-00000000000a', '88888888-0000-0000-0000-000000000001', '[
  {"entry_id":"88888888-0000-0000-0000-000000000011","item_id":"11111111-0000-0000-0000-000000000001","delta":-900},
  {"entry_id":"88888888-0000-0000-0000-000000000012","item_id":"77777777-0000-0000-0000-000000000001","delta":-1}
]'::jsonb);
do $$ declare b numeric; n int; begin
  select balance into b from public.stock_balances where item_id = '11111111-0000-0000-0000-000000000001';
  if b <> 400 then raise exception 'FAIL: milk should be 1300 - 900 = 400 after a retried cook, got %', b; end if;
  select count(*) into n from public.stock_ledger
  where ref_id = '88888888-0000-0000-0000-000000000001' and reason = 'cooked';
  if n <> 2 then raise exception 'FAIL: expected 2 cooked entries for this cooking, got %', n; end if;
  select count(*) into n from public.shopping_items
  where item_id = '11111111-0000-0000-0000-000000000001' and source = 'low_stock' and done_at is null;
  if n <> 1 then raise exception 'FAIL: low milk should be on the shopping list once, got %', n; end if;
end $$;

-- 28. Cooking more than is there is rejected whole, and cooking cannot add food.
do $$ declare b numeric; begin
  begin
    perform public.cook_recipe('a0000000-0000-0000-0000-00000000000a', '88888888-0000-0000-0000-000000000002', '[
      {"entry_id":"88888888-0000-0000-0000-000000000021","item_id":"11111111-0000-0000-0000-000000000001","delta":-100},
      {"entry_id":"88888888-0000-0000-0000-000000000022","item_id":"77777777-0000-0000-0000-000000000001","delta":-1}
    ]'::jsonb);
    raise exception 'FAIL: cooking more bread than there is was accepted';
  exception when sqlstate 'P0001' then null; end;
  select balance into b from public.stock_balances where item_id = '11111111-0000-0000-0000-000000000001';
  if b <> 400 then raise exception 'FAIL: a rejected cook still took milk (now %)', b; end if;
  begin
    perform public.cook_recipe('a0000000-0000-0000-0000-00000000000a', '88888888-0000-0000-0000-000000000003', '[
      {"entry_id":"88888888-0000-0000-0000-000000000031","item_id":"11111111-0000-0000-0000-000000000001","delta":50}
    ]'::jsonb);
    raise exception 'FAIL: cooking added food';
  exception when sqlstate 'FR003' then null; end;
end $$;

-- 29. Outsiders cannot cook from someone else's fridge or read their recipe ideas.
select pg_temp.as_super();
insert into public.recipe_batches (household_id, stock_key, model, prompt_version, recipes)
values ('a0000000-0000-0000-0000-00000000000a', 'test-key-1234', 'test-model', 1, '[]'::jsonb);
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
do $$ declare n int; begin
  begin
    perform public.cook_recipe('a0000000-0000-0000-0000-00000000000a', '88888888-0000-0000-0000-000000000004', '[
      {"entry_id":"88888888-0000-0000-0000-000000000041","item_id":"11111111-0000-0000-0000-000000000001","delta":-10}
    ]'::jsonb);
    raise exception 'FAIL: outsider cooked from household A';
  exception when sqlstate 'FR004' then null; end;
  select count(*) into n from public.recipe_batches where household_id = 'a0000000-0000-0000-0000-00000000000a';
  if n <> 0 then raise exception 'FAIL: outsider can read household A recipe ideas'; end if;
  begin
    insert into public.recipe_batches (household_id, stock_key, model, prompt_version, recipes)
    values ('b0000000-0000-0000-0000-00000000000b', 'test-key-5678', 'm', 1, '[]'::jsonb);
    raise exception 'FAIL: a user wrote recipe ideas directly';
  exception when insufficient_privilege then null; end;
end $$;
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
do $$ declare n int; begin
  select count(*) into n from public.recipe_batches where household_id = 'a0000000-0000-0000-0000-00000000000a';
  if n <> 1 then raise exception 'FAIL: member cannot read their recipe ideas'; end if;
end $$;

-- 30. Renaming an item tidies the name, updates its open shopping list line, and refuses empty names.
--     Milk is low after test 27, so it has an open low-stock line.
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select public.rename_item('11111111-0000-0000-0000-000000000001', '  Oat   milk ');
do $$ declare n text; c int; begin
  select name into n from public.items where id = '11111111-0000-0000-0000-000000000001';
  if n <> 'Oat milk' then raise exception 'FAIL: rename stored %', n; end if;
  select count(*) into c from public.shopping_items
  where item_id = '11111111-0000-0000-0000-000000000001' and done_at is null and name <> 'Oat milk';
  if c <> 0 then raise exception 'FAIL: open shopping line kept the old name'; end if;
  begin
    perform public.rename_item('11111111-0000-0000-0000-000000000001', '   ');
    raise exception 'FAIL: empty name accepted';
  exception when sqlstate 'FR003' then null; end;
end $$;

-- 31. Outsiders cannot rename another household's item (RLS hides it, so it is "not found").
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
do $$ begin
  begin
    perform public.rename_item('11111111-0000-0000-0000-000000000001', 'Hacked');
    raise exception 'FAIL: outsider renamed an item';
  exception when sqlstate 'FR005' then null; end;
end $$;

-- 32. A receipt price becomes a real (not estimated) price per base unit. From test 24:
--     milk 210 cents for 1000 ml = 0.21 cents per ml; bread 350 cents for 1 = 350 cents each.
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
do $$ declare u numeric; e boolean; begin
  select unit_price_cents, price_is_estimate into u, e from public.items where id = '11111111-0000-0000-0000-000000000001';
  if u <> 0.21 or e then raise exception 'FAIL: milk unit price %, estimate %', u, e; end if;
  select unit_price_cents, price_is_estimate into u, e from public.items where id = '77777777-0000-0000-0000-000000000001';
  if u <> 350 or e then raise exception 'FAIL: bread unit price %, estimate %', u, e; end if;
end $$;

-- 33. A ledger row inserted directly (not through a server function) still cannot take food below zero,
--     and signed-out callers cannot run the membership checks. Milk is 400 ml here.
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
do $$ declare b numeric; begin
  begin
    insert into public.stock_ledger (household_id, item_id, delta, reason, created_by)
    values ('a0000000-0000-0000-0000-00000000000a', '11111111-0000-0000-0000-000000000001', -401, 'used_up',
            'aaaaaaaa-0000-0000-0000-000000000001');
    raise exception 'FAIL: direct insert took milk below zero';
  exception when sqlstate 'P0001' then null; end;
  select balance into b from public.stock_balances where item_id = '11111111-0000-0000-0000-000000000001';
  if b <> 400 then raise exception 'FAIL: milk changed to % after a rejected insert', b; end if;
end $$;
do $$ begin
  if has_function_privilege('anon', 'public.is_household_member(uuid)', 'execute') then
    raise exception 'FAIL: anon can run is_household_member';
  end if;
  if has_function_privilege('anon', 'public.is_household_owner(uuid)', 'execute') then
    raise exception 'FAIL: anon can run is_household_owner';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Milestone 7: fridge screens (anonymous device accounts)
-- ---------------------------------------------------------------------------
select pg_temp.as_super();
insert into auth.users (id, email, is_anonymous) values
  ('dddddddd-0000-0000-0000-000000000004', null, true),
  ('dddddddd-0000-0000-0000-000000000005', null, true);
create function pg_temp.as_device(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'is_anonymous', true)::text, true);
  execute 'set local role authenticated';
end $$;

-- 34. A person can make a pairing code for their own household only; an outsider cannot.
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
do $$ begin
  begin
    perform public.create_device_code('a0000000-0000-0000-0000-00000000000a');
    raise exception 'FAIL: outsider made a pairing code for household A';
  exception when sqlstate 'FR004' then null; end;
end $$;
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
do $$ declare c text; begin
  select code into c from public.create_device_code('a0000000-0000-0000-0000-00000000000a', 'Kitchen');
  if c !~ '^[A-HJ-NP-Z2-9]{6}$' then raise exception 'FAIL: odd pairing code %', c; end if;
  perform set_config('test.pair_code', c, false);
end $$;

-- 35. A signed-in person cannot claim a code; an anonymous screen can, once, and becomes a device member.
do $$ begin
  begin
    perform public.claim_device(current_setting('test.pair_code'));
    raise exception 'FAIL: a person claimed a fridge screen code';
  exception when sqlstate 'FR004' then null; end;
end $$;
select pg_temp.as_device('dddddddd-0000-0000-0000-000000000004');
select public.claim_device(lower(current_setting('test.pair_code')));
do $$ declare n int; r text; begin
  select role into r from public.household_members where user_id = 'dddddddd-0000-0000-0000-000000000004';
  if r is distinct from 'device' then raise exception 'FAIL: screen joined with role %', r; end if;
  select count(*) into n from public.items where household_id = 'a0000000-0000-0000-0000-00000000000a';
  if n = 0 then raise exception 'FAIL: paired screen cannot see the fridge'; end if;
  perform public.record_stock_change('99999999-0000-0000-0000-000000000001',
    '11111111-0000-0000-0000-000000000001', 100, 'bought');
  perform public.device_heartbeat();
end $$;
select pg_temp.as_device('dddddddd-0000-0000-0000-000000000005');
do $$ begin
  begin
    perform public.claim_device(current_setting('test.pair_code'));
    raise exception 'FAIL: a pairing code worked twice';
  exception when sqlstate 'FR002' then null; end;
end $$;

-- 36. A screen cannot change allergy answers, see health data, invite, add screens or make a household.
select pg_temp.as_device('dddddddd-0000-0000-0000-000000000004');
do $$ declare n int; a text[]; begin
  update public.household_people set allergies = '{}' where id = 'a1000000-0000-0000-0000-00000000000a';
  select count(*) into n from public.person_health;
  if n <> 0 then raise exception 'FAIL: screen can read health data'; end if;
  begin
    perform public.create_invite('a0000000-0000-0000-0000-00000000000a');
    raise exception 'FAIL: screen made an invite';
  exception when sqlstate 'FR004' then null; end;
  begin
    perform public.create_device_code('a0000000-0000-0000-0000-00000000000a');
    raise exception 'FAIL: screen made a pairing code';
  exception when sqlstate 'FR004' then null; end;
  begin
    insert into public.households (name, created_by) values ('Screen home', 'dddddddd-0000-0000-0000-000000000004');
    raise exception 'FAIL: screen created a household';
  exception when sqlstate 'FR004' then null; end;
end $$;
select pg_temp.as_super();
do $$ declare a text[]; begin
  select allergies into a from public.household_people where id = 'a1000000-0000-0000-0000-00000000000a';
  if a <> array['peanuts'] then raise exception 'FAIL: screen changed allergies to %', a; end if;
end $$;

-- 37. An anonymous account cannot join a household with an invite (only as a device, with a pairing code).
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
do $$ declare c text; begin
  c := public.create_invite('a0000000-0000-0000-0000-00000000000a');
  perform set_config('test.invite_code', c, false);
end $$;
select pg_temp.as_device('dddddddd-0000-0000-0000-000000000005');
do $$ begin
  begin
    perform public.join_household(current_setting('test.invite_code'), 'Sneaky');
    raise exception 'FAIL: anonymous account joined with an invite';
  exception when sqlstate 'FR004' then null; end;
end $$;

-- 38. Only the owner can unpair; afterwards the screen sees nothing and its account is gone.
select pg_temp.as_super();
do $$ declare d uuid; begin
  select id into d from public.devices where user_id = 'dddddddd-0000-0000-0000-000000000004';
  perform set_config('test.device_id', d::text, false);
end $$;
select pg_temp.as_device('dddddddd-0000-0000-0000-000000000004');
do $$ begin
  begin
    perform public.revoke_device(current_setting('test.device_id')::uuid);
    raise exception 'FAIL: a screen unpaired itself without the owner';
  exception when sqlstate 'FR004' then null; end;
end $$;
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
select public.revoke_device(current_setting('test.device_id')::uuid);
select pg_temp.as_device('dddddddd-0000-0000-0000-000000000004');
do $$ declare n int; begin
  select count(*) into n from public.items;
  if n <> 0 then raise exception 'FAIL: unpaired screen can still see % items', n; end if;
end $$;
select pg_temp.as_super();
do $$ declare n int; begin
  select count(*) into n from auth.users where id = 'dddddddd-0000-0000-0000-000000000004';
  if n <> 0 then raise exception 'FAIL: unpaired screen account still exists'; end if;
end $$;

-- 39. A member can choose a picture for an item or set it back to automatic; junk values are refused;
--     outsiders cannot change it.
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
do $$ declare i text; begin
  update public.items set icon = 'coffee' where id = '11111111-0000-0000-0000-000000000001';
  select icon into i from public.items where id = '11111111-0000-0000-0000-000000000001';
  if i is distinct from 'coffee' then raise exception 'FAIL: chosen picture not saved'; end if;
  update public.items set icon = null where id = '11111111-0000-0000-0000-000000000001';
  begin
    update public.items set icon = '<svg>' where id = '11111111-0000-0000-0000-000000000001';
    raise exception 'FAIL: junk picture value accepted';
  exception when check_violation then null; end;
end $$;
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
update public.items set icon = 'beer' where id = '11111111-0000-0000-0000-000000000001';
select pg_temp.as_super();
do $$ declare i text; begin
  select icon into i from public.items where id = '11111111-0000-0000-0000-000000000001';
  if i is not null then raise exception 'FAIL: outsider changed the picture to %', i; end if;
end $$;

-- 40. New design data: goals stay private, known values only; no red meat is a diet; locations are checked.
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
do $$ begin
  update public.person_health set health_goals = array['low_sodium'] where person_id = 'a1000000-0000-0000-0000-00000000000a';
  update public.household_people set diets = array['no_red_meat'] where id = 'a1000000-0000-0000-0000-00000000000a';
  update public.items set location = 'crisper' where id = '11111111-0000-0000-0000-000000000001';
  begin
    update public.person_health set health_goals = array['cure'] where person_id = 'a1000000-0000-0000-0000-00000000000a';
    raise exception 'FAIL: unknown health goal accepted';
  exception when check_violation then null; end;
  begin
    update public.items set location = 'garage' where id = '11111111-0000-0000-0000-000000000001';
    raise exception 'FAIL: unknown location accepted';
  exception when check_violation then null; end;
end $$;
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
do $$ declare n int; begin
  select count(*) into n from public.person_health where health_goals <> '{}';
  if n <> 0 then raise exception 'FAIL: outsider can read health goals'; end if;
end $$;

-- 41. Fridge look (decision 0020): the household sees and sets its own; outsiders cannot; junk is refused;
-- magnet cut-outs live only under the household's own folder.
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001');
insert into public.fridge_looks (household_id, body_colour, handle_colour, door_style, magnets)
  values ('a0000000-0000-0000-0000-00000000000a', '#C0C0C0', '#333333', 'french',
          '[{"path":"a0000000-0000-0000-0000-00000000000a/m1.jpg","x":0.1,"y":0.1,"w":0.1,"h":0.07}]');
insert into storage.objects (bucket_id, name) values ('fridge-magnets', 'a0000000-0000-0000-0000-00000000000a/m1.jpg');
do $$ begin
  begin
    update public.fridge_looks set body_colour = 'silver' where household_id = 'a0000000-0000-0000-0000-00000000000a';
    raise exception 'FAIL: junk fridge colour accepted';
  exception when check_violation then null; end;
  begin
    update public.fridge_looks set door_style = 'spaceship' where household_id = 'a0000000-0000-0000-0000-00000000000a';
    raise exception 'FAIL: unknown door style accepted';
  exception when check_violation then null; end;
  begin
    insert into storage.objects (bucket_id, name) values ('fridge-magnets', 'not-a-household/m2.jpg');
    raise exception 'FAIL: magnet saved outside a household folder';
  exception when insufficient_privilege then null; end;
end $$;
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002');
do $$ declare n int; begin
  select count(*) into n from public.fridge_looks where household_id = 'a0000000-0000-0000-0000-00000000000a';
  if n <> 0 then raise exception 'FAIL: outsider can see the fridge look'; end if;
  select count(*) into n from storage.objects where name like 'a0000000-0000-0000-0000-00000000000a/%';
  if n <> 0 then raise exception 'FAIL: outsider can see magnet cut-outs'; end if;
  update public.fridge_looks set body_colour = '#000000' where household_id = 'a0000000-0000-0000-0000-00000000000a';
  delete from storage.objects where name like 'a0000000-0000-0000-0000-00000000000a/%';
  begin
    insert into public.fridge_looks (household_id) values ('a0000000-0000-0000-0000-00000000000a');
    raise exception 'FAIL: outsider set the fridge look';
  exception when insufficient_privilege then null; end;
  begin
    insert into storage.objects (bucket_id, name) values ('fridge-magnets', 'a0000000-0000-0000-0000-00000000000a/x.jpg');
    raise exception 'FAIL: outsider uploaded a magnet';
  exception when insufficient_privilege then null; end;
end $$;
select pg_temp.as_super();
do $$ declare n int; begin
  select count(*) into n from public.fridge_looks
    where household_id = 'a0000000-0000-0000-0000-00000000000a' and body_colour = '#C0C0C0';
  if n <> 1 then raise exception 'FAIL: outsider changed the fridge look'; end if;
  select count(*) into n from storage.objects where name = 'a0000000-0000-0000-0000-00000000000a/m1.jpg';
  if n <> 1 then raise exception 'FAIL: outsider deleted a magnet cut-out'; end if;
end $$;
set local role anon;
do $$ declare n int; begin
  begin
    select count(*) into n from public.fridge_looks;
    raise exception 'FAIL: anon can read fridge looks';
  exception when insufficient_privilege then null; end;
end $$;
select pg_temp.as_super();

-- 10. Deleting a household cascades cleanly, including ledger rows (account deletion path).
select pg_temp.as_super();
delete from public.households where id = 'a0000000-0000-0000-0000-00000000000a';
do $$ declare n int; begin
  -- Scoped to household A so the test also runs on a database that holds other households' real data.
  select count(*) into n from public.stock_ledger where household_id = 'a0000000-0000-0000-0000-00000000000a';
  if n <> 0 then raise exception 'FAIL: ledger rows remain after household delete'; end if;
  select count(*) into n from public.items where household_id = 'a0000000-0000-0000-0000-00000000000a';
  if n <> 0 then raise exception 'FAIL: items remain after household delete'; end if;
  select count(*) into n from public.fridge_looks where household_id = 'a0000000-0000-0000-0000-00000000000a';
  if n <> 0 then raise exception 'FAIL: fridge look remains after household delete'; end if;
end $$;

rollback;
\echo ALL SECURITY TESTS PASSED
