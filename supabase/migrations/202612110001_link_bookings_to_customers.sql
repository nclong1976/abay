-- Link every booking to the customer account that placed it, so the refund form can list a
-- customer's orders even when a different contact phone was typed on the booking form.

alter table public.bookings
  add column if not exists customer_user_id uuid references auth.users(id) on delete set null;

create index if not exists bookings_customer_user_idx on public.bookings (customer_user_id, created_at desc);

-- The owner is always the signed-in customer (never a value sent by the browser).
create or replace function public.set_booking_customer()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.customer_user_id := (
    select p.user_id from public.customer_profiles p where p.user_id = auth.uid()
  );
  return new;
end;
$$;

revoke all on function public.set_booking_customer() from public, anon, authenticated;

drop trigger if exists trg_set_booking_customer on public.bookings;
create trigger trg_set_booking_customer
  before insert on public.bookings
  for each row execute function public.set_booking_customer();

-- Existing orders: attach them to the account registered with the same phone.
update public.bookings b
   set customer_user_id = p.user_id
  from public.customer_profiles p
 where b.customer_user_id is null
   and public.normalize_vn_phone(b.contact_phone) = p.phone;

-- Customers read their own orders (also lets Realtime push status changes to them).
drop policy if exists "Customers read own bookings" on public.bookings;
create policy "Customers read own bookings" on public.bookings
  for select to authenticated
  using (customer_user_id = (select auth.uid()));

-- Refunds: the booking must belong to the account, or have been placed with its phone.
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
  if v_booking.customer_user_id is distinct from v_profile.user_id
     and public.normalize_vn_phone(v_booking.contact_phone) <> v_profile.phone then
    raise exception 'Đơn hàng này không thuộc tài khoản của Quý khách.';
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

revoke all on function public.prepare_refund_request() from public, anon, authenticated;
