# API reference
The app has no separate public API. Changes go through Next.js server actions:
| File in `src/app` | Actions |
|---|---|
| actions.ts | login, logout, register, review, assign, setHealthStatus |
| scheduling.ts | book, setAppointment, reschedule, planFollowup, setDue, submitFollowup, completeFollowup |
| clinical-actions.ts | addRecord, correctRecord, addMeasurement, addReferral, updateReferral, saveOutcome, uploadDocument |
| registration-actions.ts | registerFor, resubmit, uploadIdentity, markError |
| staff-actions.ts | setStaffRole, saveProfile, requestReset |
| more-actions.ts | applyStaff, decideStaff, addNote, savePage |
| content-actions.ts, public-actions.ts, daily-actions.ts | content, facilities, messages, contact, announcements, account, appointment assignment |

HTTP routes: `GET /auth/callback`, `GET /report/export`.

Supabase's own API is reachable with the publishable key, so database rules (RLS) are the real protection.

# MVP scope
In scope: registration, roles, clinical records, manual health status, appointments, follow-ups, referrals, documents, basic reports, public website.
Later: hospital integration, mobile app, offline sync, advanced analytics, chatbot and other AI features.
