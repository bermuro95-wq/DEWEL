# DEWEL Auth Repair Instructions

## Root causes fixed in this package

1. **Login role load failure**  
   `session.ts` treated `roles` from Supabase as an array; nested select returns an object. Fixed.

2. **`has_any_role` 42P13 / 42883**  
   Parameter name conflict (`required_roles` vs `role_codes`). Repair script drops by signature and recreates cleanly.

3. **Registration "Database error saving new user"**  
   `handle_new_user` trigger was failing hard on participant column mismatches. Trigger is now resilient (warnings instead of aborting Auth signup).

## What you must run in Supabase SQL Editor

1. Run the **entire** file:
   `supabase/REPAIR_AUTH_AND_ROLES.sql`

2. Ensure the three users exist under **Authentication → Users**:
   - bermuro95@gmail.com
   - jossyabebe92@gmail.com
   - btlhmfikadu@gmail.com  

   If a user does not exist, create them via **Invite user** or the app Register page (do not invent passwords in SQL).

3. If roles did not assign (user had no profile yet), run:
   `supabase/MAKE_ME_ADMIN.sql`

4. Verify with:

```sql
SELECT u.email, r.code
FROM auth.users u
JOIN public.profiles p ON p.id = u.id
JOIN public.user_roles ur ON ur.user_id = p.id
JOIN public.roles r ON r.id = ur.role_id
WHERE lower(u.email) IN (
  'bermuro95@gmail.com',
  'jossyabebe92@gmail.com',
  'btlhmfikadu@gmail.com'
);
```

## App code

Replace your project with this ZIP (keep your existing `.env.local`).

```bash
npm install
npm run dev
```

## Expected behaviour after repair

| Account | Role | After login |
|---------|------|-------------|
| bermuro95@gmail.com | super_admin | `/admin` |
| jossyabebe92@gmail.com | dewel_admin | `/admin` |
| btlhmfikadu@gmail.com | participant | `/participant` |

New self-registrations get `participant` role + pending participant record automatically.
