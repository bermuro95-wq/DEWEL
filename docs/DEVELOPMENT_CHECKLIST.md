# DEWEL Development Checklist

Last updated: 2026-12-11 (phases expanded)

## Legend
- [x] Complete in codebase
- [~] Partial
- [ ] Not started
- [!] Blocked on client decision / external provider

## Phase 1 — Foundation
- [x] Apply supplied DEWEL logo asset consistently to public header, footer, and browser icon
- [x] Improve public header navigation breakpoints and mobile-menu dismissal
- [x] Add subtle entrance/hover motion with reduced-motion support and responsive overflow safeguards
- [x] Next.js + TypeScript + Tailwind
- [x] Folder structure, layouts, design tokens
- [x] Supabase clients, env example, README, docs

## Phase 2 — Authentication & permissions
- [x] Login, register, password reset
- [x] Roles, requireRole, middleware
- [x] Migrations: profiles, roles, participants, consent
- [x] Admin approve/reject registrations
- [ ] Phone OTP provider [!]
- [ ] Staff approval UI for new clinical staff

## Phase 3 — Public website
- [x] Home, About, Services, Privacy, Contact
- [x] Health education, News, Ambassadors, Partners (content pages)
- [x] Contact form + honeypot
- [ ] Full i18n content (EN/Am/Om) [!] translations

## Phase 4 — Participant management
- [x] Registration → pending → approval → DEWEL ID
- [x] Participant dashboard (DEWEL ID, status, links)
- [x] Appointments request/view
- [x] Records (status + participant-visible notes)
- [x] Notification preferences
- [x] Withdrawal request
- [~] Full profile edit form (settings shows read-only core fields)

## Phase 5 — Clinical management
- [x] Clinical dashboard
- [x] Participants list + detail
- [x] Manual Green/Yellow/Red status + reason + history table
- [x] Measurements (BP, glucose, height, weight, BMI)
- [x] Clinical notes (visibility levels)
- [x] Medical history form
- [x] Clinician assignments table (schema + RLS)
- [ ] Document file upload to Storage UI [!] needs Storage bucket setup
- [!] Automated status rules — blocked until DEWEL clinical criteria

## Phase 6 — Programme operations
- [x] Appointments create/update
- [x] Follow-ups schema + create action
- [x] Referrals schema + create action
- [x] Notifications + preferences tables
- [ ] SMS/Email/WhatsApp provider adapters [!]
- [~] Follow-up questionnaire UI
- [~] Referral outcome tracking UI

## Phase 7 — Administration & reports
- [x] Admin dashboard live counts
- [x] Registrations management
- [x] Facilities CRUD
- [x] Announcements
- [~] Programme coordinator aggregated shell
- [ ] PDF report generation
- [ ] Full audit log UI

## Phase 8 — Testing & release
- [ ] Automated tests
- [ ] RLS penetration tests
- [ ] Accessibility pass
- [ ] Vercel deployment
- [ ] UAT with DEWEL

## What YOU must do
1. Apply **all** SQL migrations in order in Supabase SQL Editor (including 05 clinical, 06 operations).
2. Set `.env.local` with Supabase URL + anon key.
3. Run `MAKE_ME_ADMIN.sql` for your user after signup.
4. Create Storage bucket `medical-documents` (private) when enabling uploads.
5. Configure SMS/email providers later — do not hardcode secrets.
6. Obtain DEWEL clinical criteria before any automation of G/Y/R.

## Completion milestone (2026-12-11)

- [x] Add locale dictionary and language preference selector (initial common UI strings; full page-by-page translation still pending professional review).
- [x] Add participant self-service profile editing with server validation and database guard trigger.
- [x] Add staff approval queue and role grant action.
- [x] Add private medical-document bucket, upload route, file signature validation and signed downloads.
- [x] Add Resend/Twilio server-side messaging adapters and notification outbox/retry screen (provider credentials/webhooks pending).
- [x] Add metadata-only audit log table/triggers and admin audit interface.
- [x] Add database-backed aggregate reports with print-to-PDF workflow.
- [x] Add clinical follow-up and referral management screens and participant follow-up submission.
- [ ] Complete every page translation and professionally review Amharic/Afaan Oromo clinical/legal wording.
- [ ] Apply and verify migration in DEWEL Supabase project.
- [ ] Configure approved SMS, WhatsApp and email providers, signed delivery webhooks and test numbers.
- [ ] Execute role-based RLS, storage, clinical workflow and end-to-end tests with test accounts.
- [ ] Replace browser print PDF with approved branded server-side PDF output.
- [ ] Run production build in an environment with the matching Linux Next.js SWC binary.
