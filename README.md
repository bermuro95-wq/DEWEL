# DEWEL (early build, test data only)
## Setup
1. `npm install`
2. In a development Supabase project, run the files in `supabase/migrations` (0001 to 0024, in order) in the SQL editor. In Authentication settings, turn off Confirm email for testing.
3. Copy `.env.example` to `.env.local`, add the URL and publishable key, set `ALLOW_DEV_REGISTRATION=true`.
4. `npm run dev`
5. Create staff users under Authentication, then in SQL (roles: dewel_admin, clinical_coordinator, clinician):
   `insert into user_roles values ('<user id>','dewel_admin');`
   `insert into staff values ('<user id>','Name');`

Flow: register, admin approves, coordinator assigns a clinician, status is recorded, participant sees it.

RLS tests (empty local Postgres): `psql -v ON_ERROR_STOP=1 -f tests/auth_stub.sql -f supabase/migrations/0001_core.sql -f supabase/migrations/0002_scheduling.sql -f supabase/migrations/0003_clinical.sql -f supabase/migrations/0004_documents_notices_stats.sql -f supabase/migrations/0005_public_account.sql -f supabase/migrations/0006_staff_profile.sql -f supabase/migrations/0007_content_facilities_messages.sql -f supabase/migrations/0008_outcomes_reschedule.sql -f supabase/migrations/0009_safety.sql -f supabase/migrations/0010_registration.sql -f supabase/migrations/0011_staff_notes_pages.sql -f supabase/migrations/0012_calendar_reports.sql -f supabase/migrations/0013_details_targets.sql -f supabase/migrations/0014_preferences.sql -f supabase/migrations/0015_questions.sql -f supabase/migrations/0016_activity_log.sql -f supabase/migrations/0017_contact_page.sql -f supabase/migrations/0018_trends_retention.sql -f supabase/migrations/0019_fixes.sql -f supabase/migrations/0020_reviews_enrolment_edit.sql -f supabase/migrations/0021_staff_archive_limits.sql -f supabase/migrations/0022_referral_performance.sql -f supabase/migrations/0023_screening_stat.sql -f supabase/migrations/0024_report_log.sql -f supabase/migrations/0019_fixes.sql -f tests/rls.sql -f tests/rls_scheduling.sql -f tests/rls_clinical.sql -f tests/rls_documents.sql -f tests/rls_public.sql -f tests/rls_staff.sql -f tests/rls_content.sql -f tests/rls_followon.sql -f tests/rls_safety.sql -f tests/rls_registration.sql -f tests/rls_more.sql -f tests/rls_daily.sql -f tests/rls_targets.sql -f tests/rls_prefs.sql -f tests/rls_questions.sql -f tests/rls_audit.sql -f tests/rls_contact.sql -f tests/rls_trends.sql -f tests/rls_fixes.sql -f tests/rls_reviews.sql -f tests/rls_admin.sql -f tests/rls_performance.sql -f tests/rls_stats.sql -f tests/rls_reports.sql -f tests/rls_fixes.sql`

Do not enter real data: see docs/CLIENT_DECISIONS_REQUIRED.md.

First super administrator (SQL): `insert into user_roles values ('<user id>','super_admin');`
Password reset: add `http://localhost:3000/auth/callback` to Redirect URLs in Supabase Authentication.

Remaining work: see docs/REMAINING.md.

Quick setup: see docs/QUICKSTART.md.
Registration stays closed until you run: `update app_settings set registration_open=true;`

Query check: `node tests/check-queries.mjs > check.sql`, then run check.sql on a test database. No BAD rows means every table, column and function the app asks for exists and is allowed.

Phone sign-in: see docs/PHONE_SETUP.md.

## UI redesign (v32+)

Premium healthcare visual system:
- Animated DEWEL bell logo in header, auth screens, and loading state
- Responsive mobile navigation
- Auth cards for login / register / forgot password
- Consistent cards, buttons, fields, and tables

### Environment
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
ALLOW_DEV_REGISTRATION=true
SITE_URL=http://localhost:3000
```

Login and registration buttons require `NEXT_PUBLIC_SUPABASE_URL` to be set.
