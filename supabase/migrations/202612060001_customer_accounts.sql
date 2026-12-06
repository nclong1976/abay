-- Customer accounts: register with full name, phone, address, bank account, bank and
-- password; sign in with the registered phone number.
--
-- Supabase Auth stores the password (bcrypt). The phone number is mapped to an
-- internal email "<phone>@khachhang.abay365.com" so no SMS provider is needed.
-- Requirement: Authentication → Sign In / Providers → Email → turn OFF "Confirm email"
-- (these internal addresses cannot receive mail).

create table if not exists public.customer_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 80),
  phone text not null unique check (phone ~ '^0[0-9]{9,10}$'),
  address text not null check (char_length(address) between 5 and 200),
  bank_account text not null check (bank_account ~ '^[0-9]{6,20}$'),
  bank_name text not null check (char_length(bank_name) between 2 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.customer_profiles enable row level security;

drop policy if exists "Customers read own profile, admins read all" on public.customer_profiles;
create policy "Customers read own profile, admins read all" on public.customer_profiles
  for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

drop policy if exists "Customers update own profile" on public.customer_profiles;
create policy "Customers update own profile" on public.customer_profiles
  for update to authenticated
  using (user_id = (select auth.uid()) or public.is_admin())
  with check (user_id = (select auth.uid()) or public.is_admin());

-- Phone is the login: it cannot be changed from the profile.
create or replace function public.guard_customer_profile_update()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.user_id := old.user_id;
  new.phone := old.phone;
  new.created_at := old.created_at;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_guard_customer_profile_update on public.customer_profiles;
create trigger trg_guard_customer_profile_update
  before update on public.customer_profiles
  for each row execute function public.guard_customer_profile_update();

-- Create the profile from the sign-up metadata, in the same transaction as the
-- auth user, so an invalid form rejects the whole sign-up.
create or replace function public.handle_new_customer()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  if new.email is null or new.email not like '%@khachhang.abay365.com' then
    return new;
  end if;
  if split_part(new.email, '@', 1) <> coalesce(m ->> 'phone', '') then
    raise exception 'Số điện thoại không khớp.';
  end if;
  insert into public.customer_profiles (user_id, full_name, phone, address, bank_account, bank_name)
  values (
    new.id,
    trim(m ->> 'full_name'),
    m ->> 'phone',
    trim(m ->> 'address'),
    regexp_replace(coalesce(m ->> 'bank_account', ''), '\s', '', 'g'),
    trim(m ->> 'bank_name')
  );
  return new;
end;
$$;

revoke all on function public.handle_new_customer() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_customer on auth.users;
create trigger on_auth_user_created_customer
  after insert on auth.users
  for each row execute function public.handle_new_customer();

-- Lets the registration form say "this phone is already registered" before sign-up.
create or replace function public.is_phone_registered(p_phone text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.customer_profiles where phone = p_phone);
$$;

revoke all on function public.is_phone_registered(text) from public;
grant execute on function public.is_phone_registered(text) to anon, authenticated;
