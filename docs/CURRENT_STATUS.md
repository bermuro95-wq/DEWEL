# DEWEL — Current status

## Working
- Public website (home, about, services, contact, privacy, news, partners, ambassadors, health education)
- Auth login / register / password flows
- Role-based redirects (admin, clinical, coordinator, participant)
- Admin shell: dashboard, registrations, staff, participants, facilities, announcements, reports, audit, notifications, settings
- Participant shell: dashboard, appointments, records, notifications, settings, withdrawal
- Clinical shell: participants, appointments, followups, documents, referrals
- Coordinator reports shell
- Multilingual switcher (EN / Amharic / Afaan Oromo) on public header
- Schema repair scripts for missing columns / RLS / grants

## You must run in Supabase
1. `RUN_ME_FIRST_SCHEMA_FIX.sql` (or `supabase/FIX_ALL_MISSING_SCHEMA.sql`)
2. Confirm roles for admin accounts (MAKE_ME_ADMIN / ASSIGN_THREE_ROLES)

## Cannot be 100% without client inputs
- Final clinical Green/Yellow/Red criteria (manual assignment only until approved)
- SMS / WhatsApp / email provider credentials and templates
- Final privacy/legal text and branding sign-off
- Hospital API integrations
- Signed production PDF certificates / full offline mode

These are blocked by DEWEL decisions or external credentials, not missing UI shells.
