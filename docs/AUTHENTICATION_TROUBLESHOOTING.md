# DEWEL Authentication Fix — Setup and Verification

## What was corrected in this update

- Authenticated users opening `/login` or `/register` are redirected to the dashboard for their assigned DEWEL role, rather than being sent to the public homepage.
- Login now checks whether the account's role lookup succeeded. It no longer silently sends an account with a missing role to the participant dashboard.
- Registration now catches unexpected errors and displays useful error messages.
- The registration form requires consent before submission.
- Signup consent is stored by the database trigger even when email confirmation is enabled.
- Cookie callback and role-relation TypeScript issues were corrected.

## Preserve your local environment file

The updated ZIP intentionally does not include `.env.local` because it contains project-specific configuration. Keep your existing `.env.local` file in the project root. Do not replace it with `.env.example`.

Confirm that it contains:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Never expose or place a Supabase service-role key in browser code.

## Apply the database setup

If this is a new Supabase database, run `supabase/ONE_CLICK_SETUP.sql` in the Supabase SQL Editor.

If the database is already configured, run this additional SQL file once:

`supabase/FIX_SIGNUP_CONSENT.sql`

The same change is also available as:

`supabase/migrations/20261211000004_signup_consent.sql`

Do not run both copies; they contain the same migration.

## Check Supabase Auth URL settings

In Supabase Dashboard → Authentication → URL Configuration:

Local development:
- Site URL: `http://localhost:3000`
- Redirect URL allowlist: `http://localhost:3000/**`

For deployment, add the real HTTPS application domain to the Site URL and Redirect URL allowlist.

In Authentication → Providers → Email, decide whether email confirmation is enabled. If enabled, the participant must click the confirmation link before signing in.

## Run and test

```bash
npm install
npm run dev
```

Then test:
1. Open `/login` while signed out. It should show the login form.
2. Open `/register` while signed out. It should show the participant registration form.
3. Submit registration with the consent checkbox selected.
4. If email confirmation is enabled, confirm the email and then sign in.
5. Sign in with a participant account. It should route to `/participant`.
6. Sign in with an administrator account. It should route to `/admin`.
7. Sign in with a clinical account. It should route to `/clinical`.

A new participant registration remains pending until DEWEL administration approves it. This is intentional.

## If login still fails

The source code cannot verify your live Supabase project's Auth settings or database state. Check that the account exists in Supabase Authentication → Users, that the email is confirmed if required, and that the account has the correct row in `public.user_roles`.

Do not share passwords, service-role keys, or private tokens when reporting an error.
