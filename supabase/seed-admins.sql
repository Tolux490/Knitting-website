-- =============================================================================
-- Make mum and Antoni admins. TEMPLATE: edit the e-mails, then run it in the
-- Supabase dashboard -> SQL Editor (it runs as the database owner, which is the
-- only way to write to public.admins).
--
-- Before running:
--   1. Run supabase/migrations/20261218000000_init.sql.
--   2. Create both users in Authentication -> Users -> "Add user" ->
--      "Create new user" (tick "Auto Confirm User"). See docs/supabase-setup.md.
--   3. Replace the two example e-mails below with the real ones.
--
-- Safe to run more than once (ON CONFLICT DO NOTHING).
-- =============================================================================

insert into public.admins (user_id)
select u.id
from auth.users u
where lower(u.email) in (
  lower('mama@example.com'),     -- <- mum's login e-mail
  lower('antoni@example.com')    -- <- Antoni's login e-mail
)
on conflict (user_id) do nothing;

-- Check: should list exactly the two of you.
select a.user_id, u.email, a.created_at
from public.admins a
join auth.users u on u.id = a.user_id
order by a.created_at;

-- To remove someone's admin rights later (they can still log in, but the
-- database will refuse every change they try and hide hidden products from them):
--   delete from public.admins
--   where user_id = (select id from auth.users where lower(email) = lower('someone@example.com'));
