# DEWEL completion milestone implementation notes

This milestone adds the following foundations to the existing Next.js/Supabase project.

## Included in this codebase

- Locale dictionaries for English (`en`), Amharic (`am`) and Afaan Oromo (`om`) and a public-header language selector persisted in a browser cookie. The initial translated set covers global navigation and common account labels. Clinical, legal and public-content copy still requires a DEWEL-approved professional translation review before it can be described as fully translated.
- Participant profile editing through a server action with Zod validation. Participant self-service cannot change DEWEL ID, registration approval or clinical status. The SQL migration adds a database trigger to reject those changes even if a client bypasses the form.
- Staff approval screen and server-side approval action. Approval grants only the requested role; staff role requests must be reviewed by an authorized administrator.
- Private Supabase Storage bucket for medical documents, 10 MB limit, PDF/JPEG/PNG allowlist, file-signature checks, participant-scoped object paths and short-lived signed download links. The database metadata row is written after storage upload; failed metadata writes attempt to remove the uploaded object.
- Server-only notification provider adapters: Resend for email and Twilio for SMS/WhatsApp. A message is marked accepted only when the provider returns a message ID. Accepted is not the same as delivered; delivery confirmation callbacks are still required for final delivery status.
- Admin report summary using database counts and a print-to-PDF browser workflow. Audit UI reads metadata-only audit events; no clinical note or file contents are copied into audit logs.
- Clinical follow-up, referral and medical-document screens, plus an aggregated programme coordinator report.

## Apply the database migration

Run the SQL file `supabase/migrations/20261211000007_completion_workflows.sql` in the Supabase SQL editor or apply it with the Supabase CLI after reviewing it against the current production schema.

The migration creates a private bucket named `dewel-medical-documents`, a metadata-only `audit_logs` table, screening records, notification delivery attempts, indexes, RLS policies and audit triggers. Verify the policies using separate participant, assigned clinician, unassigned clinician, clinical coordinator and administrator test accounts before using real health data.

## Provider configuration

Set these variables only in server-side deployment secrets / local `.env.local` (never commit them):

- `RESEND_API_KEY`, `RESEND_FROM_EMAIL`
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_SMS_FROM`, `TWILIO_WHATSAPP_FROM`

DEWEL must choose and approve providers, configure sender identities/templates, confirm local country/number support and opt-in/consent requirements, and configure signed provider status webhooks. No credentials are included and no provider is enabled by default.

## Important remaining production work

- Expand translations to every public, clinical, participant and administrative page. All medical/legal wording requires DEWEL professional review; do not machine-invent clinical criteria or legal translations.
- Configure and verify provider webhooks, OTP, templates, consent/opt-out handling, retries, rate limits and delivery reconciliation.
- Add clinical/programme workflow transitions with explicit status validation and full test coverage, including participant follow-up submissions and referral outcome capture.
- Add signed PDF generation with approved organization logo, report metadata and role-based disclosure controls. Current report export uses browser Print / Save as PDF.
- Test storage policy edge cases and signed URL access expiration with real Supabase project settings.
- Review audit retention, privileged-access governance, regulatory obligations and disaster recovery with DEWEL.

## Environment variables

See `.env.example`. Never place service-role credentials in browser-exposed variables.
