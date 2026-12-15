-- Until We Bloom: create your household and link your two accounts to Alex and PS.
-- Do this AFTER running the migration and AFTER adding both users under Authentication > Users.
-- 1. Replace the two example emails below with the real ones (keep the quotes).
-- 2. Paste into Dashboard > SQL Editor > New query and press Run.
-- No passwords go here. It is safe to run twice: it stops if the household already exists.
do $$
declare
  alex_email text := 'alex@example.com';    -- the email Alex signs in with
  ps_email   text := 'ps@example.com';      -- the email PS signs in with
  alex_id uuid; ps_id uuid; hid uuid;
begin
  select id into alex_id from auth.users where lower(email) = lower(alex_email);
  select id into ps_id   from auth.users where lower(email) = lower(ps_email);
  if alex_id is null then raise exception 'No user with the email % yet. Add it under Authentication > Users first.', alex_email; end if;
  if ps_id is null then raise exception 'No user with the email % yet. Add it under Authentication > Users first.', ps_email; end if;
  if exists (select 1 from public.household_members where user_id in (alex_id, ps_id)) then
    raise notice 'These accounts already belong to a household. Nothing changed.';
    return;
  end if;
  insert into public.households (name) values ('Alex & PS') returning id into hid;
  insert into public.household_members (user_id, household_id, role, display_name) values
    (alex_id, hid, 'you', 'Alex'),
    (ps_id,   hid, 'her', 'PS');
  raise notice 'Household created. Alex and PS are linked.';
end $$;

-- Check: you should see two rows, Alex (you) and PS (her).
select m.display_name, m.role, u.email
from public.household_members m join auth.users u on u.id = m.user_id
order by m.role desc;
