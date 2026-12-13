# DEWEL — Vercel deployment and login checks

## Required Supabase environment variables

In Vercel, open **Project → Settings → Environment Variables** and configure these for every environment that you use (Production, Preview, and Development as applicable):

- `NEXT_PUBLIC_SUPABASE_URL` — the Supabase project URL.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — the legacy anon/public key; **or**
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — the newer publishable key.

The app accepts either public key variable. Do not put a Supabase `service_role` key in a `NEXT_PUBLIC_` variable, and never commit it to Git.

After changing environment variables, create a new deployment. Existing deployments do not receive updated environment variables.

## Authentication role lookup

The application migrations define `public.roles` and `public.user_roles`, but do not define an RPC named `get_my_role_codes`. Login and middleware now read the user's own role assignments from those tables directly, using the existing RLS policies. If role lookup fails, check that:

1. The account exists in Supabase Authentication → Users.
2. `public.user_roles` contains a row for that user's UUID.
3. `public.roles` contains the corresponding role ID and expected role code.
4. The `Users can read own roles` and `Authenticated users can read roles` SELECT policies are enabled.

Do not grant broad access to clinical records as a workaround for an authentication problem.

## npm `cache-dir` warning

The `cache-dir` warning is not an application runtime exception. If it continues in Vercel, inspect the Vercel build environment for an unsupported `NPM_CONFIG_CACHE_DIR` variable or project npm configuration. Do not use `npm audit fix --force` without reviewing the dependency changes.

## Diagnosing a runtime exception

If a server-side exception still occurs after deployment, open Vercel → Logs → Runtime Logs, reproduce the login, and inspect the server error at that timestamp. The browser's digest alone is not enough to identify the failing server function. The app now includes a safe error screen that displays the digest without exposing server secrets.
