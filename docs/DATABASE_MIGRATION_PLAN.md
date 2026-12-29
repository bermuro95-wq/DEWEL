# Initial Database Migration Plan

This document outlines the planned migration sequence. Actual SQL files will be added under `supabase/migrations/` as Phase 2 begins.

## Principles

- UUID primary keys where appropriate
- `created_at` / `updated_at` timestamps
- Soft-delete or archival for clinical records where needed
- RLS on every sensitive table from the first migration that creates it
- No production data in seed files used for development

## Planned migration order (high level)

1. **extensions & utilities** — pgcrypto / uuid if needed
2. **roles & profiles** — profiles, roles, user_roles, staff_approvals
3. **participants** — participants, contacts, emergency_contacts, consent_records, registration_requests, DEWEL ID generation
4. **facilities** — healthcare_facilities, facility_staff
5. **assignments** — clinician_assignments
6. **clinical core** — medical_histories, allergies, medications, surgeries, family_medical_histories, clinical_assessments, clinical_measurements, screening_records, wellbeing_assessments, clinical_notes, medical_documents
7. **health status** — health_status_history, status_review_requests (manual assignment only)
8. **operations** — appointments, followups, followup_submissions, referrals, referral_updates
9. **communications** — notifications, notification_preferences, announcements, internal_messages, message_threads
10. **audit & settings** — audit_logs, system_settings, report_records
11. **public content** — website_pages, news_articles, events, health_education_articles, health_ambassadors, partner_organizations, contact_submissions

## First concrete migration (to be authored next)

Will create:

- `profiles` (linked to `auth.users`)
- `roles` / `user_roles`
- Basic RLS so users can only read/update their own profile

Authentication must be configured in Supabase before these policies are meaningful.

## Note on clinical criteria

Green / Yellow / Red status tables will store assigned status, assigner, timestamp, and free-text reason. No automated clinical rule engine until client-approved criteria exist.
