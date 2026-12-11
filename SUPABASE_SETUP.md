# Supabase setup for ABAY

1. Create a Supabase project.
2. Open **SQL Editor** and run, in order:
   - `supabase/migrations/202612030001_initial.sql`
   - `supabase/migrations/202612030002_secure_chat_rls.sql`
   - `supabase/migrations/202612030003_customer_functions.sql`
   - `supabase/migrations/202612050001_payment_autoreply.sql`
   - `supabase/migrations/202612060001_customer_accounts.sql` (customer login / registration)
   - `supabase/migrations/202612060002_customer_admin_refunds.sql` (admin edits / freezes customers, refund requests)
   - `supabase/migrations/202612060003_harden_customer_functions.sql`
   - `supabase/migrations/202612070001_fix_frozen_banned_until.sql`
   - `supabase/migrations/202612110001_link_bookings_to_customers.sql` (orders linked to the customer account)
   - In **Authentication → Sign In / Providers → Email**, turn **off** *Confirm email*. Customers sign in with their phone number, which is stored as the internal address `<phone>@khachhang.abay365.com`; that address cannot receive mail.
   - In **Authentication → Sign In / Providers**, turn on **Allow anonymous sign-ins** (needed for the customer live chat).
3. Open **Authentication → Users → Add user**, create the admin account (tick *Auto Confirm User*).
4. In the same SQL Editor, register that account as an admin:

```sql
insert into public.admin_users (user_id, email)
select id, email from auth.users where email = 'YOUR_ADMIN_EMAIL@example.com'
on conflict (user_id) do update set email = excluded.email;
```

5. Open **Project Settings → API** and copy:
   - Project URL → `VITE_SUPABASE_URL`
   - anon/public key → `VITE_SUPABASE_ANON_KEY`
6. Add these variables in Vercel or GitHub Actions environments. Never use the `service_role` key in the frontend.
7. The site is served at https://abay365.com (GitHub Pages custom domain), so `base` is `/`. The domain is set by `public/CNAME`.

The SQL migration enables RLS and Supabase Realtime. Public visitors can create bookings/chat data, and only emails registered in `public.admin_users` can update or manage it.

The site runs fully static (GitHub Pages): no Express server is needed. `server.ts` is only kept for local legacy use.
Admins sign in at `https://abay365.com/admin.html` with the Supabase email + password above. Do not test the customer chat in the same browser where an admin is signed in (the chat would use the admin session).

## Customer accounts

Visitors see the login / register page before the booking site. Registration asks for full name, phone, address, bank account number, bank and password; login uses the registered phone number and password. Passwords are kept by Supabase Auth; the other fields are in `public.customer_profiles` (readable by the customer themself and by admins). Signing in on the customer site replaces any admin session in the same browser.

Admins (tab **Khách hàng**) can edit every customer field including the login phone, reset a customer's password and freeze / unfreeze the account. A frozen account is banned in Supabase Auth (cannot sign in, sessions revoked) and is signed out of an open page immediately.

Customers send refund requests from the **Hoàn tiền** section of the home page; the amount, name and bank account are filled in from the booking and profile by the database. Admins process them in the **Hoàn tiền** tab (status, refunded amount, reply to the customer), and the customer sees updates live.
