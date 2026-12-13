# Project Overview — DEWEL Digital Health Management System

## Purpose

Deliver a secure, role-based digital health management ecosystem for DEWEL that supports:

- Public information and participant registration
- Participant portal (approved records, appointments, notifications)
- Clinical management (assessments, status, notes, documents)
- Administration and programme coordination
- Appointments, biweekly follow-ups, referrals
- Reporting and PDF exports
- Strong data protection via Supabase RLS and least-privilege roles

## Delivery approach

Minimum Viable Product (MVP) first, then controlled expansion.

Target planning date supplied by client: **30 December 2026** (planning target, not a hard guarantee).

Initial capacity guidance: ~500–1,000 participants; ~11–20 healthcare professionals.

## Roles (summary)

| Role | Primary focus |
|------|----------------|
| Super Administrator | System config, staff approval, facilities — **not** automatic clinical record access |
| DEWEL Administrator | Registrations, enrolment, announcements, authorized reports |
| Clinical Coordinator | Clinical workflow, assignments, status process control |
| Doctor / Clinician | Assigned participants, assessments, notes, referrals |
| Nurse | Authorized histories, measurements, follow-up support |
| Programme Coordinator | Aggregated statistics and performance (not identifiable clinical detail by default) |
| Participant | Own profile, approved records, appointments, notifications |
| Partner Facility User | Conditional; referral-scoped only when arrangements approved |

## Technology principles

- Single shared PostgreSQL/Supabase backend
- Server-side authorization + RLS on every sensitive table
- No invented clinical rules, hospital APIs, or compliance claims
- Provisional UI branding until client finalizes logo and colours
- Multilingual architecture (EN / Amharic / Afaan Oromo) with editable content

## Current phase

**Phase 1 — Foundation** (in progress)

See README checklist and `docs/CLIENT_DECISIONS_REQUIRED.md`.
