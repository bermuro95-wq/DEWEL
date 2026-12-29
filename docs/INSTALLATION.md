# Installation Guide — DEWEL

## 1. Clone / obtain the repository

```bash
cd /path/to/workspace
# If using git:
# git clone <repository-url> dewel-health
cd dewel-health
```

## 2. Install dependencies

```bash
npm install
```

## 3. Configure environment

```bash
cp .env.example .env.local
```

Edit `.env.local`:

1. Create a project at [https://supabase.com](https://supabase.com).
2. Go to **Project Settings → API**.
3. Copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` `public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. (Server only) Service role key → `SUPABASE_SERVICE_ROLE_KEY`  
   **Never** put the service role key in a `NEXT_PUBLIC_` variable or in frontend code.

Optional for later milestones:

- Messaging provider keys (SMS / WhatsApp / email)
- `NEXT_PUBLIC_APP_URL`

## 4. Run the development server

```bash
npm run dev
```

Visit http://localhost:3000

## 5. Configure Supabase Authentication URLs

In Supabase, open **Authentication → URL Configuration**.

For local development, set:

- Site URL: `http://localhost:3000`
- Redirect URL allowlist: `http://localhost:3000/**`

When deploying, add your real HTTPS domain to the Site URL / Redirect URL allowlist.

Email confirmation must be enabled or disabled intentionally in **Authentication → Providers → Email**. If confirmation is enabled, users must confirm their email before signing in.

## 6. Apply the database setup

Run `supabase/ONE_CLICK_SETUP.sql` in the Supabase SQL Editor, or apply the ordered SQL migrations in `supabase/migrations/`.

The signup-consent migration is `20261211000004_signup_consent.sql`. It records the consent accepted during registration even when email confirmation is enabled.

Do not skip the database setup. The application needs the roles, profiles, user_roles, participants, and related tables and triggers for registration and role-based login.

## 7. Run the application

```bash
npm run dev
```

Visit http://localhost:3000

Public pages can load without Supabase, but authentication, registration, and data-backed features require valid Supabase credentials and the database setup above.

## 8. Next steps after credentials

1. Confirm the environment variables match the Supabase project.
2. Apply the database setup and signup-consent migration.
3. Configure the Email provider and confirmation behavior.
4. Create or promote the initial administrator using a verified Auth user ID.
5. Test participant registration and each role's login separately.

## Troubleshooting

| Issue | Action |
|-------|--------|
| Missing env vars error | Ensure `.env.local` exists and keys are set |
| Styles missing | Confirm Tailwind is installed and `globals.css` is imported |
| Port in use | `npm run dev -- -p 3001` |

## Security reminders

- Do not commit `.env.local`
- Do not share the service-role key in chat or tickets without secure channels
- Rotate keys if accidentally exposed
