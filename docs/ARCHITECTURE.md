# Architecture and permissions (as built)
```mermaid
flowchart LR
  B[Browser] --> N[Next.js server pages and actions]
  N --> A[Supabase Auth]
  N --> D[(PostgreSQL with RLS)]
  N --> S[Private file storage]
```
| Role | Can access |
|---|---|
| Participant | Own profile, status, approved records, appointments, follow-ups, referrals |
| DEWEL administrator | Registrations, identity files, website content, inbox, totals. No clinical records |
| Clinical coordinator | All participants' clinical data, assignments, status |
| Clinician | Assigned participants, status, records, referrals |
| Nurse | Assigned participants, measurements and team records. No internal notes |
| Programme coordinator | Totals only |
| Super administrator | Staff approval, roles, activity log. No participant records |
