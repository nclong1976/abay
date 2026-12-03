-- Run after 202612030002_secure_chat_rls.sql (Supabase SQL Editor).
-- Adds what the static (GitHub Pages) front-end needs without an Express server.

-- 1) Booking lookup for customers: exact booking code or exact phone number only.
create or replace function public.lookup_bookings(q text)
returns setof public.bookings
language sql
stable
security definer
set search_path = public
as $$
  select *
  from public.bookings b
  where length(trim(coalesce(q, ''))) >= 4
    and (
      upper(b.booking_code) = upper(trim(q))
      or regexp_replace(b.contact_phone, '\s+', '', 'g') = regexp_replace(q, '\s+', '', 'g')
    )
  order by b.created_at desc
  limit 20;
$$;

revoke all on function public.lookup_bookings(text) from public;
grant execute on function public.lookup_bookings(text) to anon, authenticated;

-- 2) Keep chat_threads in sync when a message is inserted
--    (last activity + unread counter for admins).
create or replace function public.on_chat_message_inserted()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.chat_threads
     set last_activity_at = new.created_at,
         unread_by_admin = case
           when new.sender = 'customer' then unread_by_admin + 1
           else unread_by_admin
         end,
         status = case when new.sender = 'customer' then 'open' else status end
   where session_id = new.session_id;
  return new;
end;
$$;

drop trigger if exists trg_chat_message_inserted on public.chat_messages;
create trigger trg_chat_message_inserted
  after insert on public.chat_messages
  for each row execute function public.on_chat_message_inserted();

-- 3) Customers may not reset the admin unread counter or other fields of a thread
--    they own beyond their own contact details.
create or replace function public.guard_chat_thread_update()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if public.is_admin() or current_user in ('postgres', 'supabase_admin', 'service_role') then
    return new;
  end if;
  -- Non-admin owners can only change their display name / phone.
  new.status := old.status;
  new.unread_by_admin := old.unread_by_admin;
  new.last_activity_at := old.last_activity_at;
  new.owner_user_id := old.owner_user_id;
  return new;
end;
$$;

drop trigger if exists trg_guard_chat_thread_update on public.chat_threads;
create trigger trg_guard_chat_thread_update
  before update on public.chat_threads
  for each row execute function public.guard_chat_thread_update();
