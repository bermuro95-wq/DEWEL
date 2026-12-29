# DEWEL Digital Health Management System

Professional digital health management platform for **DEWEL**, associated with **EMBARK Consulting PLC**.

**Status:** Phase 1 complete + Phase 2 foundations (auth helpers, migrations, role-gated shells).

## Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Lucide React |
| Backend | Supabase (PostgreSQL, Auth, Storage, RLS) |
| Validation | Zod, React Hook Form |
| Deployment target | Vercel + Supabase |

## Project structure

```
dewel-health/
├── public/branding/          # Logo (replaceable)
├── src/
│   ├── app/
│   │   ├── (public)/         # Home, About, Services, Contact, Privacy
│   │   ├── (auth)/           # Login, Register
│   │   ├── participant/      # Participant portal (protected)
│   │   ├── admin/            # Administration (protected)
│   │   ├── clinical/         # Clinical workspace (protected)
│   │   ├── coordinator/      # Programme coordination (protected)
│   │   └── unauthorized/
│   ├── components/layout/    # PublicHeader, PublicFooter
│   ├── lib/
│   │   ├── auth/             # session, require-role, actions
│   │   ├── supabase/         # browser + server clients
│   │   └── utilities/
│   ├── types/database.ts
│   └── middleware.ts
├── supabase/migrations/      # Versioned SQL (roles, participants, RLS)
├── docs/
└── tests/
```

## Getting started

**New to running this project?** Follow [docs/START_HERE_VSCODE.md](docs/START_HERE_VSCODE.md) for the VS Code setup, Windows commands, and first-run troubleshooting.


### Prerequisites

- Node.js 20+
- npm 10+
- A Supabase project (for auth and database)

### Install

```bash
cd dewel-health
npm install
```

### Environment

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
# SUPABASE_SERVICE_ROLE_KEY=...   # server-only; never NEXT_PUBLIC_
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_DEV_MESSAGING_MODE=true
```

**Never** put the service-role key in any `NEXT_PUBLIC_` variable or commit `.env.local`.

### Apply database migrations

1. Open Supabase Dashboard → SQL Editor.
2. Run in order:
   - `supabase/migrations/20241211000001_extensions_and_roles.sql`
   - `supabase/migrations/20241211000002_participants.sql`
3. Confirm tables: `profiles`, `roles`, `user_roles`, `participants`, etc.

See `docs/APPLY_MIGRATION.md` for details.

### Run development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Public pages work without Supabase credentials. Login, registration, and dashboards require a configured project and migrations.

### Create a first admin (after migrations)

1. Sign up via `/register` or create a user in Supabase Auth.
2. In SQL Editor:

```sql
-- Replace USER_UUID with the auth.users id
INSERT INTO public.user_roles (user_id, role_id)
SELECT 'USER_UUID', id FROM public.roles WHERE code = 'dewel_admin';
```

3. Sign in at `/login` → redirected to `/admin`.

## Current milestone summary

**Done**

- Runnable Next.js app structure with TypeScript and Tailwind
- Professional public homepage + core public pages
- Login and registration UI (Supabase-ready)
- Role-based layouts: Admin, Clinical, Coordinator, Participant
- Auth helpers (`requireRole`, session, middleware)
- Initial SQL migrations with RLS for profiles/roles/participants
- DEWEL ID generator function
- Client decisions log and development checklist

**Not yet (by design or blocked)**

- Live messaging / OTP providers (pending client choice)
- Automated Green/Yellow/Red clinical rules (pending approved criteria)
- Full medical record modules, appointments, follow-ups, referrals
- Multilingual content (architecture ready)
- PDF reports, hospital APIs

## Documentation

| Document | Purpose |
|----------|---------|
| `docs/PROJECT_OVERVIEW.md` | Purpose, roles, principles |
| `docs/CLIENT_DECISIONS_REQUIRED.md` | Outstanding client decisions |
| `docs/DATABASE_MIGRATION_PLAN.md` | Planned schema sequence |
| `docs/APPLY_MIGRATION.md` | How to apply SQL |
| `docs/INSTALLATION.md` | Setup steps |
| `docs/DEVELOPMENT_CHECKLIST.md` | Phase progress tracker |

## Security principles (non-negotiable)

- RLS on every sensitive table from the first migration that creates it
- Server-side role checks in addition to middleware
- Super Admin does **not** automatically receive clinical record access
- Participants only see their own authorised data
- No secrets in the repository or client bundles

## Branding note

Colours and logo usage are **provisional**. Final brand guidelines are pending client approval. All colours are centralised in `tailwind.config.ts` and CSS variables so they can be updated without redesigning layouts.

---

Client: DEWEL · Organisation: EMBARK Consulting PLC  
Planning target: 30 December 2026 (planning target, not a hard guarantee)

## Latest completion milestone

See [docs/COMPLETION_MILESTONE.md](docs/COMPLETION_MILESTONE.md) for the added language framework, participant profile editing, staff approvals, private medical-document storage, messaging adapters, audit logging, reporting, and clinical/programme workflow screens. Apply the new migration `supabase/migrations/20261211000007_completion_workflows.sql` before testing these features.
