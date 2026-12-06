-- Run after 202612060002_customer_admin_refunds.sql.
-- Security advisor follow-ups: fixed search_path, and trigger functions are not callable over the API.

alter function public.normalize_vn_phone(text) set search_path = public;

revoke all on function public.prepare_refund_request() from public, anon, authenticated;
revoke all on function public.touch_refund_request() from public, anon, authenticated;
revoke all on function public.guard_customer_profile_update() from public, anon, authenticated;
revoke all on function public.handle_new_customer() from public, anon, authenticated;
