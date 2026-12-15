-- Until We Bloom: database for a private two-player household.
-- Run this once in Supabase: Dashboard > SQL Editor > New query > paste this whole file > Run.
-- It is safe to run again (everything is "if not exists" / "or replace").
--
-- How the game's data maps onto the database:
--   * The game already stores everything as small documents addressed "collection/id" (for example
--     "furni/abc123", "letters/1734...", "homes/main", "biz/delicakes"). Those live in public.docs, one row each,
--     with the JSON exactly as the game writes it. This keeps the game's existing data structure unchanged.
--     Collections in use: biz, blooms, bouquets, challenges, clothes, delicakes, fridge, furni, furniture, goals,
--     home, homes, layout, letters, love, mart, misc, morning, outfits, photos, pups, realty, receipts, scrapbook,
--     seeds, surprises, trips, wish (players, outfits, furniture, properties, carts, pets, garden, businesses,
--     letters, gifts, scrapbook, Surprise Mode, goals and activities).
--   * Money, love, experience and the pantry are an append-only ledger (public.ledger). Balances are the sum of
--     the ledger. The database itself refuses any row that would spend more coins, savings or pantry items than
--     the household has, and a row id can only ever be written once, so purchases and rewards can't happen twice.
--   * Only the two members of a household can read or write its data (Row Level Security everywhere).

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------------------------------------------
-- Households and their two members
-- ---------------------------------------------------------------------------------------------------------------
create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Our home',
  created_at timestamptz not null default now()
);

create table if not exists public.household_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  role text not null check (role in ('you', 'her')),          -- 'you' plays Alex, 'her' plays PS
  display_name text not null check (char_length(display_name) between 1 and 40),
  created_at timestamptz not null default now(),
  unique (household_id, role)
);
create index if not exists household_members_household_idx on public.household_members (household_id);

-- The signed-in player's household and role. Security definer so policies can call it without recursion.
create or replace function public.my_household() returns uuid
language sql stable security definer set search_path = public as $$
  select household_id from public.household_members where user_id = auth.uid()
$$;
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.household_members where user_id = auth.uid()
$$;
revoke all on function public.my_household() from public, anon;
revoke all on function public.my_role() from public, anon;
grant execute on function public.my_household() to authenticated;
grant execute on function public.my_role() to authenticated;

-- ---------------------------------------------------------------------------------------------------------------
-- Game documents ("collection/id")
-- ---------------------------------------------------------------------------------------------------------------
create table if not exists public.docs (
  household_id uuid not null references public.households (id) on delete cascade,
  col text not null check (col ~ '^[a-z][a-z0-9_-]{0,40}$'),
  id text not null check (char_length(id) between 1 and 200),
  data jsonb,
  deleted boolean not null default false,                      -- removals are kept as tombstones (see below)
  version bigint not null default 1,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid(),
  primary key (household_id, col, id),
  constraint docs_size check (data is null or pg_column_size(data) < 262144),
  constraint docs_deleted_has_no_data check (not deleted or data is null)
);
create index if not exists docs_household_updated_idx on public.docs (household_id, updated_at);

-- Every change bumps the version and the time on the server (clients can't backdate a change).
create or replace function public.docs_touch() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' then
    if new.household_id <> old.household_id or new.col <> old.col or new.id <> old.id then
      raise exception 'a document cannot move' using errcode = '42501';
    end if;
    new.version := old.version + 1;
  else
    new.version := 1;
  end if;
  new.updated_at := clock_timestamp();
  new.updated_by := coalesce(auth.uid(), new.updated_by);
  return new;
end $$;
drop trigger if exists docs_touch on public.docs;
create trigger docs_touch before insert or update on public.docs for each row execute function public.docs_touch();

-- ---------------------------------------------------------------------------------------------------------------
-- The ledger: coins, savings, love, experience and pantry items. Append-only.
-- ---------------------------------------------------------------------------------------------------------------
create table if not exists public.ledger (
  household_id uuid not null references public.households (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 200),
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  coins bigint not null default 0,
  bank bigint not null default 0,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid(),
  primary key (household_id, id),
  constraint ledger_size check (pg_column_size(data) < 32768)
);
create index if not exists ledger_household_created_idx on public.ledger (household_id, created_at);

create or replace function public.jnum(v jsonb) returns numeric
language sql immutable as $$
  select case when jsonb_typeof(v) = 'number' then (v #>> '{}')::numeric else 0 end
$$;

-- Server-side check for every new ledger row: no spending below zero, ever.
-- A per-household lock makes two simultaneous purchases (one on each phone) take turns, so both can't pass
-- the check against the same balance.
create or replace function public.ledger_validate() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  have_coins numeric; have_bank numeric; have_item numeric; k text; v jsonb;
begin
  new.coins := round(public.jnum(new.data -> 'coins'));
  new.bank := round(public.jnum(new.data -> 'bank'));
  new.created_at := clock_timestamp();
  new.created_by := coalesce(auth.uid(), new.created_by);
  if coalesce(current_setting('uwb.importing', true), '') = 'on' then
    return new;                                                 -- restoring a backup: history is taken as it was
  end if;
  perform pg_advisory_xact_lock(hashtextextended('uwb-ledger:' || new.household_id::text, 0));
  -- the same row sent again (a retry after a dropped connection) is left to the primary key, never re-checked
  if exists (select 1 from public.ledger where household_id = new.household_id and id = new.id) then
    return new;
  end if;
  if new.coins < 0 or new.bank < 0 then
    select coalesce(sum(coins), 0), coalesce(sum(bank), 0) into have_coins, have_bank
      from public.ledger where household_id = new.household_id;
    if greatest(have_coins, 0) + new.coins < 0 then
      raise exception 'not_enough_coins' using errcode = 'P0001', hint = 'The shared wallet does not have enough Bloom Coins.';
    end if;
    if greatest(have_bank, 0) + new.bank < 0 then
      raise exception 'not_enough_savings' using errcode = 'P0001', hint = 'Savings do not cover this.';
    end if;
  end if;
  if jsonb_typeof(new.data -> 'items') = 'object' then
    for k, v in select key, value from jsonb_each(new.data -> 'items') loop
      if public.jnum(v) < 0 then
        select coalesce(sum(public.jnum(data -> 'items' -> k)), 0) into have_item
          from public.ledger where household_id = new.household_id and data -> 'items' ? k;
        if greatest(have_item, 0) + public.jnum(v) < 0 then
          raise exception 'not_enough_items' using errcode = 'P0001', hint = 'The pantry does not have enough ' || k || '.';
        end if;
      end if;
    end loop;
  end if;
  return new;
end $$;
drop trigger if exists ledger_validate on public.ledger;
create trigger ledger_validate before insert on public.ledger for each row execute function public.ledger_validate();

-- The ledger is history: nobody (not even a household member) can change or delete a row.
create or replace function public.ledger_frozen() returns trigger
language plpgsql as $$
begin
  if coalesce(current_setting('uwb.importing', true), '') = 'on' then return coalesce(new, old); end if;
  raise exception 'the ledger is append-only' using errcode = '42501';
end $$;
drop trigger if exists ledger_frozen on public.ledger;
create trigger ledger_frozen before update or delete on public.ledger for each row execute function public.ledger_frozen();

-- ---------------------------------------------------------------------------------------------------------------
-- Row Level Security: only your own household, only when signed in
-- ---------------------------------------------------------------------------------------------------------------
alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.docs enable row level security;
alter table public.ledger enable row level security;

drop policy if exists "members read their household" on public.households;
create policy "members read their household" on public.households
  for select to authenticated using (id = public.my_household());

drop policy if exists "members read their household's members" on public.household_members;
create policy "members read their household's members" on public.household_members
  for select to authenticated using (household_id = public.my_household());
-- (no insert/update/delete policies: membership is managed only by you in the SQL editor)

drop policy if exists "members read docs" on public.docs;
create policy "members read docs" on public.docs
  for select to authenticated using (household_id = public.my_household());
drop policy if exists "members add docs" on public.docs;
create policy "members add docs" on public.docs
  for insert to authenticated with check (household_id = public.my_household());
drop policy if exists "members change docs" on public.docs;
create policy "members change docs" on public.docs
  for update to authenticated using (household_id = public.my_household()) with check (household_id = public.my_household());
-- (no delete policy: removing something writes a tombstone, which also reaches the other player live)

drop policy if exists "members read ledger" on public.ledger;
create policy "members read ledger" on public.ledger
  for select to authenticated using (household_id = public.my_household());
drop policy if exists "members add to ledger" on public.ledger;
create policy "members add to ledger" on public.ledger
  for insert to authenticated with check (household_id = public.my_household());

-- Supabase gives new tables broad default privileges; narrow them to exactly what the game needs.
-- (Row Level Security above would block the rest anyway; this is a second lock.)
revoke all on public.households, public.household_members, public.docs, public.ledger from anon, authenticated;
grant select on public.households, public.household_members to authenticated;
grant select, insert, update on public.docs to authenticated;
grant select, insert on public.ledger to authenticated;

-- ---------------------------------------------------------------------------------------------------------------
-- Moving your progress in (from the backup file) and restoring a cloud backup
-- ---------------------------------------------------------------------------------------------------------------
-- p_docs: [{"col": "...", "id": "...", "data": {...}}, ...]   p_ledger: [{"id": "...", "data": {...}}, ...]
-- The first part of an import (p_start = true) only works on an empty household, unless p_replace = true
-- (used by "Restore a cloud backup", after the game has saved a fresh backup of the current state).
create or replace function public.import_part(p_docs jsonb, p_ledger jsonb, p_start boolean, p_replace boolean default false)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  hid uuid := public.my_household();
  nd int := 0; nl int := 0;
begin
  if hid is null then raise exception 'not_a_member' using errcode = '42501'; end if;
  perform set_config('uwb.importing', 'on', true);             -- only for this transaction
  perform pg_advisory_xact_lock(hashtextextended('uwb-ledger:' || hid::text, 0));
  if p_start then
    if p_replace then
      delete from public.docs where household_id = hid;
      delete from public.ledger where household_id = hid;
    elsif exists (select 1 from public.ledger where household_id = hid)
       or exists (select 1 from public.docs where household_id = hid and not deleted) then
      raise exception 'household_not_empty' using errcode = 'P0001',
        hint = 'This household already has progress. Use Restore if you really want to replace it.';
    end if;
  end if;
  insert into public.docs (household_id, col, id, data)
    select hid, d ->> 'col', d ->> 'id', d -> 'data'
    from jsonb_array_elements(coalesce(p_docs, '[]'::jsonb)) d
    where d ->> 'col' <> 'ledger' and jsonb_typeof(d -> 'data') = 'object'
  on conflict (household_id, col, id) do update set data = excluded.data, deleted = false;
  get diagnostics nd = row_count;
  insert into public.ledger (household_id, id, data)
    select hid, l ->> 'id', l -> 'data'
    from jsonb_array_elements(coalesce(p_ledger, '[]'::jsonb)) l
    where jsonb_typeof(l -> 'data') = 'object'
  on conflict (household_id, id) do nothing;
  get diagnostics nl = row_count;
  return jsonb_build_object('docs', nd, 'ledger', nl);
end $$;
revoke all on function public.import_part(jsonb, jsonb, boolean, boolean) from public, anon;
grant execute on function public.import_part(jsonb, jsonb, boolean, boolean) to authenticated;

-- ---------------------------------------------------------------------------------------------------------------
-- Live updates (Supabase Realtime)
-- ---------------------------------------------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'docs') then
    alter publication supabase_realtime add table public.docs;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'ledger') then
    alter publication supabase_realtime add table public.ledger;
  end if;
end $$;

-- Private live room per household (positions, hearts, who's online). Only members can join their own room.
-- Supabase already turns this on and owns the table, so only switch it on if it is somehow off.
do $$ begin if not (select relrowsecurity from pg_class where oid = 'realtime.messages'::regclass) then alter table realtime.messages enable row level security; end if; end $$;
drop policy if exists "household members listen" on realtime.messages;
create policy "household members listen" on realtime.messages
  for select to authenticated
  using (realtime.topic() = 'household:' || public.my_household()::text and realtime.messages.extension in ('broadcast', 'presence'));
drop policy if exists "household members talk" on realtime.messages;
create policy "household members talk" on realtime.messages
  for insert to authenticated
  with check (realtime.topic() = 'household:' || public.my_household()::text and realtime.messages.extension in ('broadcast', 'presence'));

-- ---------------------------------------------------------------------------------------------------------------
-- Private storage: household/<household id>/... (the game keeps daily backups in .../backups/)
-- ---------------------------------------------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('household', 'household', false, 20971520)
on conflict (id) do update set public = false;

drop policy if exists "household files read" on storage.objects;
create policy "household files read" on storage.objects for select to authenticated
  using (bucket_id = 'household' and (storage.foldername(name))[1] = public.my_household()::text);
drop policy if exists "household files add" on storage.objects;
create policy "household files add" on storage.objects for insert to authenticated
  with check (bucket_id = 'household' and (storage.foldername(name))[1] = public.my_household()::text);
drop policy if exists "household files change" on storage.objects;
create policy "household files change" on storage.objects for update to authenticated
  using (bucket_id = 'household' and (storage.foldername(name))[1] = public.my_household()::text)
  with check (bucket_id = 'household' and (storage.foldername(name))[1] = public.my_household()::text);
drop policy if exists "household files remove" on storage.objects;
create policy "household files remove" on storage.objects for delete to authenticated
  using (bucket_id = 'household' and (storage.foldername(name))[1] = public.my_household()::text);
