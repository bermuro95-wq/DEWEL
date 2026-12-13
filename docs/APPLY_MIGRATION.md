# How to Apply Migrations (Supabase)

Apply these SQL files **in order** in the Supabase SQL Editor.

## Files (current — 3 migrations)

1. `supabase/migrations/20241211000001_extensions_and_roles.sql`  
   profiles, roles, user_roles, staff_approvals, RLS helpers, auto-profile trigger

2. `supabase/migrations/20241211000002_participants.sql`  
   participants, emergency_contacts, consent_records, generate_dewel_id()

3. `supabase/migrations/20241211000003_registration_and_contact.sql`  
   enhanced signup trigger (participant role + pending participant row), contact_submissions

## Steps for each file

1. Open Supabase Dashboard → your project → **SQL Editor** → **New query**
2. In VS Code open the migration file → **Ctrl+A** → **Copy**
3. Paste into SQL Editor → **Run**
4. Confirm **Success**

## Verification

```sql
SELECT code, name FROM public.roles ORDER BY code;

SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN (
    'profiles', 'roles', 'user_roles', 'staff_approvals',
    'participants', 'emergency_contacts', 'consent_records',
    'contact_submissions'
  )
ORDER BY table_name;

SELECT public.generate_dewel_id();
```

## First admin

```sql
INSERT INTO public.user_roles (user_id, role_id)
SELECT 'PASTE_USER_UUID_HERE', id
FROM public.roles
WHERE code = 'dewel_admin';
```

## Auth settings (recommended for local testing)

Supabase → Authentication → Providers → Email:
- You may disable “Confirm email” temporarily for faster local testing, or keep it on and use the confirmation link.

Authentication → URL Configuration:
- Site URL: `http://localhost:3000`
- Redirect URLs: `http://localhost:3000/**`, `http://localhost:3000/reset-password`

## Environment

`.env.local` should contain your project URL and **anon** key only for the browser.
Put `SUPABASE_SERVICE_ROLE_KEY` only on the server if needed later — never `NEXT_PUBLIC_`.
