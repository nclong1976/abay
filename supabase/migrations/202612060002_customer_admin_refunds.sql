-- Run after 202612060001_customer_accounts.sql.
-- 1) Admins edit every field of a customer (phone = login included) and reset passwords.
-- 2) Admins freeze / unfreeze customer accounts (blocked at sign-in by Supabase Auth).
-- 3) Customers request refunds for their bookings; admins process them.

create extension if not exists pgcrypto with schema extensions;

/* ---------- 1) Freeze columns + guard ---------- */
alter table public.customer_profiles
  add column if not exists is_frozen boolean not null default false,
  add column if not exists frozen_reason text,
  add column if not exists frozen_at timestamptz;

-- Customers may edit their own name / address / bank only; admins go through the RPCs below.
create or replace function public.guard_customer_profile_update()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.user_id := old.user_id;
  new.created_at := old.created_at;
  new.updated_at := now();
  if not (public.is_admin() and coalesce(current_setting('abay.admin_rpc', true), '') = 'on') then
    new.phone := old.phone;
    new.is_frozen := old.is_frozen;
    new.frozen_reason := old.frozen_reason;
    new.frozen_at := old.frozen_at;
  end if;
  return new;
end;
$$;

create or replace function public.normalize_vn_phone(p text)
returns text
language sql
immutable
as $$
  select case
    when d like '84%' and length(d) >= 11 then '0' || substr(d, 3)
    else d
  end
  from (select regexp_replace(coalesce(p, ''), '\D', '', 'g') as d) s;
$$;

/* ---------- Admin: edit customer ---------- */
create or replace function public.admin_update_customer(
  p_user_id uuid,
  p_full_name text,
  p_phone text,
  p_address text,
  p_bank_account text,
  p_bank_name text
)
returns public.customer_profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_phone text := public.normalize_vn_phone(p_phone);
  v_row public.customer_profiles;
begin
  if not public.is_admin() then
    raise exception 'Chỉ quản trị viên mới được sửa thông tin khách hàng.';
  end if;
  if v_phone !~ '^0[35789][0-9]{8}$' then
    raise exception 'Số điện thoại không hợp lệ.';
  end if;
  if exists (select 1 from public.customer_profiles where phone = v_phone and user_id <> p_user_id) then
    raise exception 'Số điện thoại đã được tài khoản khác sử dụng.';
  end if;

  perform set_config('abay.admin_rpc', 'on', true);
  update public.customer_profiles
     set full_name = trim(p_full_name),
         phone = v_phone,
         address = trim(p_address),
         bank_account = regexp_replace(coalesce(p_bank_account, ''), '\s', '', 'g'),
         bank_name = trim(p_bank_name)
   where user_id = p_user_id
  returning * into v_row;
  if v_row.user_id is null then
    raise exception 'Không tìm thấy khách hàng.';
  end if;

  -- The phone is the login: keep the auth email in step with it.
  update auth.users
     set email = v_phone || '@khachhang.abay365.com',
         raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb)
           || jsonb_build_object('full_name', v_row.full_name, 'phone', v_phone),
         updated_at = now()
   where id = p_user_id;
  update auth.identities
     set identity_data = coalesce(identity_data, '{}'::jsonb)
           || jsonb_build_object('email', v_phone || '@khachhang.abay365.com'),
         updated_at = now()
   where user_id = p_user_id and provider = 'email';

  return v_row;
end;
$$;

/* ---------- Admin: reset password ---------- */
create or replace function public.admin_set_customer_password(p_user_id uuid, p_password text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.is_admin() then
    raise exception 'Chỉ quản trị viên mới được đặt lại mật khẩu.';
  end if;
  if length(coalesce(p_password, '')) < 6 then
    raise exception 'Mật khẩu phải có ít nhất 6 ký tự.';
  end if;
  if not exists (select 1 from public.customer_profiles where user_id = p_user_id) then
    raise exception 'Không tìm thấy khách hàng.';
  end if;
  update auth.users
     set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')),
         updated_at = now()
   where id = p_user_id;
  delete from auth.sessions where user_id = p_user_id; -- sign out everywhere
end;
$$;

/* ---------- 2) Admin: freeze / unfreeze ---------- */
create or replace function public.admin_set_customer_frozen(p_user_id uuid, p_frozen boolean, p_reason text default null)
returns public.customer_profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.customer_profiles;
begin
  if not public.is_admin() then
    raise exception 'Chỉ quản trị viên mới được đóng băng tài khoản.';
  end if;
  perform set_config('abay.admin_rpc', 'on', true);
  update public.customer_profiles
     set is_frozen = p_frozen,
         frozen_reason = case when p_frozen then nullif(trim(p_reason), '') end,
         frozen_at = case when p_frozen then now() end
   where user_id = p_user_id
  returning * into v_row;
  if v_row.user_id is null then
    raise exception 'Không tìm thấy khách hàng.';
  end if;

  -- Supabase Auth refuses sign-in and token refresh for banned users.
  update auth.users
     set banned_until = case when p_frozen then 'infinity'::timestamptz end,
         updated_at = now()
   where id = p_user_id;
  if p_frozen then
    delete from auth.sessions where user_id = p_user_id;
  end if;
  return v_row;
end;
$$;

revoke all on function public.admin_update_customer(uuid, text, text, text, text, text) from public, anon;
revoke all on function public.admin_set_customer_password(uuid, text) from public, anon;
revoke all on function public.admin_set_customer_frozen(uuid, boolean, text) from public, anon;
grant execute on function public.admin_update_customer(uuid, text, text, text, text, text) to authenticated;
grant execute on function public.admin_set_customer_password(uuid, text) to authenticated;
grant execute on function public.admin_set_customer_frozen(uuid, boolean, text) to authenticated;

/* ---------- 3) Refund requests ---------- */
create table if not exists public.refund_requests (
  id bigint generated by default as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  booking_code text not null,
  booking_total numeric not null default 0,
  reason text not null check (char_length(reason) between 5 and 1000),
  customer_name text not null,
  customer_phone text not null,
  bank_account text not null,
  bank_name text not null,
  status text not null default 'Chờ xử lý'
    check (status in ('Chờ xử lý', 'Đang xử lý', 'Đã hoàn tiền', 'Từ chối')),
  refund_amount numeric,
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists refund_requests_user_idx on public.refund_requests (user_id, created_at desc);
-- One open request per booking.
create unique index if not exists refund_requests_open_booking_idx
  on public.refund_requests (booking_code)
  where status in ('Chờ xử lý', 'Đang xử lý');

alter table public.refund_requests enable row level security;

drop policy if exists "Customers read own refunds, admins all" on public.refund_requests;
create policy "Customers read own refunds, admins all" on public.refund_requests
  for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

drop policy if exists "Customers create own refunds" on public.refund_requests;
create policy "Customers create own refunds" on public.refund_requests
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.customer_profiles p
       where p.user_id = (select auth.uid()) and not p.is_frozen
    )
  );

drop policy if exists "Admins update refunds" on public.refund_requests;
create policy "Admins update refunds" on public.refund_requests
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- On insert: amount, contact and bank details come from the database, not the browser,
-- and the booking must have been placed with the customer's phone number.
create or replace function public.prepare_refund_request()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.customer_profiles;
  v_booking public.bookings;
begin
  select * into v_profile from public.customer_profiles where user_id = new.user_id;
  if v_profile.user_id is null then
    raise exception 'Chỉ khách hàng đã đăng ký mới gửi được yêu cầu hoàn tiền.';
  end if;
  select * into v_booking from public.bookings where upper(booking_code) = upper(trim(new.booking_code));
  if v_booking.id is null then
    raise exception 'Không tìm thấy mã đơn hàng %.', new.booking_code;
  end if;
  if public.normalize_vn_phone(v_booking.contact_phone) <> v_profile.phone then
    raise exception 'Đơn hàng này không được đặt bằng số điện thoại của tài khoản.';
  end if;

  new.booking_code := v_booking.booking_code;
  new.booking_total := coalesce(nullif(v_booking.payload ->> 'totalAmount', '')::numeric, 0);
  new.customer_name := v_profile.full_name;
  new.customer_phone := v_profile.phone;
  new.bank_account := v_profile.bank_account;
  new.bank_name := v_profile.bank_name;
  new.status := 'Chờ xử lý';
  new.refund_amount := null;
  new.admin_note := null;
  new.reason := trim(new.reason);
  new.created_at := now();
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_prepare_refund_request on public.refund_requests;
create trigger trg_prepare_refund_request
  before insert on public.refund_requests
  for each row execute function public.prepare_refund_request();

create or replace function public.touch_refund_request()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.id := old.id;
  new.user_id := old.user_id;
  new.booking_code := old.booking_code;
  new.created_at := old.created_at;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_touch_refund_request on public.refund_requests;
create trigger trg_touch_refund_request
  before update on public.refund_requests
  for each row execute function public.touch_refund_request();

-- Realtime: customers see refund updates and a freeze immediately.
do $$
begin
  if not exists (select 1 from pg_publication_tables
                  where pubname = 'supabase_realtime' and schemaname = 'public'
                    and tablename = 'refund_requests') then
    alter publication supabase_realtime add table public.refund_requests;
  end if;
  if not exists (select 1 from pg_publication_tables
                  where pubname = 'supabase_realtime' and schemaname = 'public'
                    and tablename = 'customer_profiles') then
    alter publication supabase_realtime add table public.customer_profiles;
  end if;
end $$;
