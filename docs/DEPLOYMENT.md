# Deployment (test data only)
Resolve data location (CLIENT_DECISIONS_REQUIRED.md) before any real data.
1. Push the project to a private GitHub repository. Never commit `.env.local`.
2. In Supabase, run the migrations in order and keep a separate project for production.
3. Import the repository in Vercel and add the variables from `.env.example`. Keep `ALLOW_DEV_REGISTRATION=false` in production.
4. Set `SITE_URL` to the live address and add `<address>/auth/callback` to Supabase Redirect URLs.
5. Turn Confirm email on in production.
6. Until consent text is approved, turn off new sign-ups in Supabase Authentication. The publishable key allows sign-up even when the form is closed.
