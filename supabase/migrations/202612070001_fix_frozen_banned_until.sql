-- Supabase Auth cannot read banned_until = 'infinity' (Go time.Time scan error): logging in
-- to a frozen account failed with HTTP 500 instead of "user banned". Use a far-future date.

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

  -- Supabase Auth refuses sign-in and token refresh while banned_until is in the future.
  update auth.users
     set banned_until = case when p_frozen then timestamptz '2999-12-31 00:00:00+00' end,
         updated_at = now()
   where id = p_user_id;
  if p_frozen then
    delete from auth.sessions where user_id = p_user_id;
  end if;
  return v_row;
end;
$$;

-- Repair accounts frozen with the old value.
update auth.users
   set banned_until = timestamptz '2999-12-31 00:00:00+00'
 where banned_until = 'infinity'::timestamptz;
