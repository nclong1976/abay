-- Security hardening for the initial schema. Run after 202612030001_initial.sql.
-- Chat messages and threads are private to the anonymous/authenticated Supabase
-- user that created them; admins are authorized through public.is_admin().

alter table public.chat_threads
  add column if not exists owner_user_id uuid references auth.users(id) on delete cascade;
alter table public.chat_messages
  add column if not exists owner_user_id uuid references auth.users(id) on delete cascade;

-- Remove broad policies from the initial migration.
drop policy if exists "Anyone can create chat threads" on public.chat_threads;
drop policy if exists "Anyone can read chat threads" on public.chat_threads;
drop policy if exists "Anyone can update chat threads" on public.chat_threads;
drop policy if exists "Anyone can create chat messages" on public.chat_messages;
drop policy if exists "Anyone can read chat messages" on public.chat_messages;

create policy "Owners and admins read chat threads" on public.chat_threads
  for select to authenticated
  using (owner_user_id = (select auth.uid()) or public.is_admin());

create policy "Owners create chat threads" on public.chat_threads
  for insert to authenticated
  with check (owner_user_id = (select auth.uid()) and not public.is_admin());

create policy "Owners update own chat threads and admins manage all" on public.chat_threads
  for update to authenticated
  using (owner_user_id = (select auth.uid()) or public.is_admin())
  with check (owner_user_id = (select auth.uid()) or public.is_admin());

create policy "Owners and admins read chat messages" on public.chat_messages
  for select to authenticated
  using (owner_user_id = (select auth.uid()) or public.is_admin());

create policy "Owners create customer messages" on public.chat_messages
  for insert to authenticated
  with check (
    owner_user_id = (select auth.uid())
    and sender = 'customer'
    and exists (
      select 1 from public.chat_threads t
      where t.session_id = chat_messages.session_id
        and t.owner_user_id = (select auth.uid())
    )
  );

create policy "Admins create admin messages" on public.chat_messages
  for insert to authenticated
  with check (public.is_admin() and sender = 'admin');

create policy "Admins update chat messages" on public.chat_messages
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Admin-only access to the roster. The is_admin() SECURITY DEFINER function
-- checks this table without exposing its rows to browser clients.
alter table public.admin_users force row level security;
drop policy if exists "Admins read admin roster" on public.admin_users;
create policy "Admins read admin roster" on public.admin_users
  for select to authenticated using (public.is_admin());

-- Existing public chat data has no trustworthy owner. Do not expose it; remove
-- rows that cannot be assigned safely before enabling the owner-based policies.
delete from public.chat_messages where owner_user_id is null;
delete from public.chat_threads where owner_user_id is null;
