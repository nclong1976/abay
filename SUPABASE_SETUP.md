# Supabase setup for ABAY

1. Create a Supabase project.
2. Open **SQL Editor**, run `supabase/migrations/202612030001_initial.sql`.
3. Open **Authentication → Users** and create the admin account.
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
7. In Vercel set `base: '/'`; in GitHub Pages keep `base: '/abay/'`.

The SQL migration enables RLS and Supabase Realtime. Public visitors can create bookings/chat data, and only emails registered in `public.admin_users` can update or manage it.
