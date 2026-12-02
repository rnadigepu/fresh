-- Milestone 6: launch hardening, from the security review (docs/security/review-2026-12.md) and the Supabase
-- database advisors. No behaviour changes for the app; each block says what it closes.

-- 1. Fixed search_path on the last three functions without one (advisor 0011). Bodies use qualified names.
alter function public.stock_ledger_block_mutation() set search_path = '';
alter function public.stock_ledger_check_item() set search_path = '';
alter function public.post_ledger(uuid, jsonb) set search_path = '';

-- 2. The membership checks are for policies, not for signed-out callers (advisor 0028).
--    Signed-in users keep EXECUTE: policies run these as the caller.
revoke execute on function public.is_household_member(uuid) from public, anon;
revoke execute on function public.is_household_owner(uuid) from public, anon;
grant execute on function public.is_household_member(uuid) to authenticated;
grant execute on function public.is_household_owner(uuid) to authenticated;

-- 3. Defence in depth: a ledger row may never take an item below zero, even when inserted directly
--    (the server functions already check; this closes the direct-insert path).
create or replace function public.stock_ledger_check_item()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  bal numeric;
begin
  if not exists (select 1 from public.items i where i.id = new.item_id and i.household_id = new.household_id) then
    raise exception 'item does not belong to this household';
  end if;
  if new.delta < 0 then
    select coalesce(sum(l.delta), 0) into bal from public.stock_ledger l where l.item_id = new.item_id;
    if bal + new.delta < 0 then
      raise exception 'insufficient stock' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

-- 4. Evaluate auth.uid() once per query, not once per row (advisor 0003). Same rules as before.
drop policy profiles_select on public.profiles;
drop policy profiles_insert on public.profiles;
drop policy profiles_update on public.profiles;
create policy profiles_select on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profiles_insert on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy households_select on public.households;
drop policy households_insert on public.households;
create policy households_select on public.households for select to authenticated
  using (public.is_household_member(id) or created_by = (select auth.uid()));
create policy households_insert on public.households for insert to authenticated
  with check (created_by = (select auth.uid()));

drop policy members_insert_self_owner on public.household_members;
drop policy members_delete on public.household_members;
create policy members_insert_self_owner on public.household_members for insert to authenticated
  with check (
    user_id = (select auth.uid()) and role = 'owner'
    and exists (select 1 from public.households h where h.id = household_id and h.created_by = (select auth.uid()))
    and not exists (select 1 from public.household_members m where m.household_id = household_members.household_id)
  );
create policy members_delete on public.household_members for delete to authenticated
  using (user_id = (select auth.uid()) or public.is_household_owner(household_id));

drop policy ledger_insert on public.stock_ledger;
create policy ledger_insert on public.stock_ledger for insert to authenticated
  with check (public.is_household_member(household_id) and created_by = (select auth.uid()));

drop policy push_own on public.push_tokens;
create policy push_own on public.push_tokens for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy people_insert on public.household_people;
drop policy people_update on public.household_people;
create policy people_insert on public.household_people for insert to authenticated
  with check (public.is_household_member(household_id) and (user_id is null or user_id = (select auth.uid())));
create policy people_update on public.household_people for update to authenticated
  using (public.is_household_member(household_id) and (user_id is null or user_id = (select auth.uid())))
  with check (public.is_household_member(household_id) and (user_id is null or user_id = (select auth.uid())));

-- 5. One policy per action on devices (advisor 0006): members read; owners add, change and remove.
drop policy devices_owner_write on public.devices;
create policy devices_owner_insert on public.devices for insert to authenticated
  with check (public.is_household_owner(household_id));
create policy devices_owner_update on public.devices for update to authenticated
  using (public.is_household_owner(household_id)) with check (public.is_household_owner(household_id));
create policy devices_owner_delete on public.devices for delete to authenticated
  using (public.is_household_owner(household_id));

-- 6. Indexes for foreign keys used by policies, cascades and account deletion (advisor 0001).
create index devices_household_idx on public.devices (household_id);
create index devices_paired_by_idx on public.devices (paired_by);
create index household_invites_household_idx on public.household_invites (household_id);
create index household_invites_created_by_idx on public.household_invites (created_by);
create index household_invites_used_by_idx on public.household_invites (used_by);
create index household_people_user_idx on public.household_people (user_id);
create index household_people_created_by_idx on public.household_people (created_by);
create index households_created_by_idx on public.households (created_by);
create index person_health_household_idx on public.person_health (household_id);
create index push_tokens_user_idx on public.push_tokens (user_id);
