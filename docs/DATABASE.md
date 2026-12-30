# Database design and access (row level security on every table)
```mermaid
erDiagram
  participants ||--o{ clinician_assignments : has
  participants ||--o{ health_status_history : has
  participants ||--o{ clinical_records : has
  participants ||--o{ measurements : has
  participants ||--o{ medical_documents : has
  participants ||--o{ appointments : books
  participants ||--o{ followups : has
  participants ||--o{ referrals : has
  participants ||--o| withdrawal_requests : makes
  followups ||--o{ followup_notes : has
  staff |o--o{ appointments : takes
  facilities |o--o{ appointments : hosts
  staff ||--o{ staff_messages : receives
```
Care team = clinical coordinator, or assigned clinician or nurse.

| Tables | Read | Write |
|---|---|---|
| participants | self, administrator, care team | administrator (review), controlled functions |
| user_roles, staff, staff_requests | limited by role | sign-up and approval functions |
| clinician_assignments | coordinator, assigned staff | coordinator |
| health_status_history | care team, own | coordinator, assigned clinician |
| clinical_records | care team (nurses: no internal notes), own approved entries | assigned staff; no edits |
| measurements, followup_notes | care team | care team |
| medical_documents | care team, own shared | assigned staff |
| appointments, followups, referrals | care team, own | care team; participants request, cancel and answer |
| notifications, notification_preferences | own | system; own preferences |
| announcements, staff_messages | audience or parties | administrator; staff |
| posts, page_text | public | administrator |
| facilities | signed in | administrator |
| contact_messages, withdrawal_requests | administrator (and own withdrawal) | public; participant |
| audit_logs | super administrator | system |
