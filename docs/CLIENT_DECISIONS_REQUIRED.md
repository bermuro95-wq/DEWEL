# Client Decisions Required — DEWEL Digital Health Management System

This document records outstanding decisions that must be provided by DEWEL / EMBARK Consulting PLC before certain features can be completed or activated in production.

**Status legend**

- **Pending** — Awaiting client input
- **Proposed** — Technical recommendation offered; not approved
- **Confirmed** — Client has confirmed (update this document when confirmed)

---

## 1. Clinical status criteria (Green / Yellow / Red)

| Item | Status | Notes |
|------|--------|-------|
| Approved clinical criteria for Green status | Pending | Do not invent thresholds |
| Approved clinical criteria for Yellow status | Pending | |
| Approved clinical criteria for Red status | Pending | |
| Clinical response times and escalation procedures | Pending | Do not invent emergency response times |
| Who may assign / change status | Partially defined | Clinical Coordinator controls process; other roles by authorization |

**Implementation stance:** Manual authorized assignment only until criteria are approved. Suggestions (if added later) never auto-activate.

---

## 2. Medical record retention and governance

| Item | Status | Notes |
|------|--------|-------|
| Final medical record retention policy | Pending | |
| Applicable legal / regulatory standards | Pending | |
| Consent withdrawal and data-handling procedure | Pending | Withdrawal must not auto-erase clinical records |
| Data controller confirmation | Confirmed (per client) | DEWEL Administration is data controller |

---

## 3. Branding and design

| Item | Status | Notes |
|------|--------|-------|
| Final logo (PNG) | Pending | Placeholder icon in use; logo area is replaceable |
| Final brand colours | Pending | Provisional teal/green + amber palette in theme tokens |
| Final public website design approval | Pending | Current homepage is professional reference implementation |

---

## 4. Partner facilities and integrations

| Item | Status | Notes |
|------|--------|-------|
| Confirmed partner hospitals / clinics | Pending | |
| Partner facility user access arrangements | Pending | Role is conditional |
| Hospital integration API documentation & credentials | Pending | Architecture will be extensible; no invented endpoints |

---

## 5. Messaging providers

| Item | Status | Notes |
|------|--------|-------|
| Approved SMS provider | Pending | Phone is mandatory contact method; OTP required |
| Approved WhatsApp provider (if any) | Pending | |
| Approved email provider | Pending | |
| Amharic notification templates review | Pending | Language-aware templates will be supported |

**Implementation stance:** Provider adapters; no pretended delivery.

---

## 6. Offline and mobile

| Item | Status | Notes |
|------|--------|-------|
| Offline access and synchronization policy | Pending | MVP is responsive; no offline clinical modifications |

---

## 7. Other

| Item | Status | Notes |
|------|--------|-------|
| Approved clinical note visibility categories | Pending | e.g. internal / team / participant-approved |
| Future maintenance and upgrade responsibilities | Pending | |
| Final consent versioning process | Pending | Consent status, timestamp, version will be stored |

---

## How to update this document

When DEWEL provides a decision:

1. Change the Status cell to **Confirmed**.
2. Add the decision summary and date in Notes.
3. Notify the development team so implementation can proceed safely.

Do not treat proposals in code comments or documentation as client-approved policy.
