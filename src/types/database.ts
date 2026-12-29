/**
 * Core application types for DEWEL Digital Health Management System.
 * These mirror the planned PostgreSQL schema. Keep in sync with migrations.
 */

export type RoleCode =
  | "super_admin"
  | "dewel_admin"
  | "clinical_coordinator"
  | "doctor"
  | "nurse"
  | "programme_coordinator"
  | "participant"
  | "partner_facility";

export type RegistrationStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "suspended"
  | "withdrawn";

export type HealthStatusCode = "green" | "yellow" | "red" | "pending";

export type AppointmentStatus =
  | "requested"
  | "scheduled"
  | "confirmed"
  | "completed"
  | "cancelled"
  | "no_show"
  | "rescheduled";

export type ReferralStatus =
  | "created"
  | "sent"
  | "acknowledged"
  | "scheduled"
  | "attended"
  | "completed"
  | "declined"
  | "cancelled";

export type FollowUpStatus =
  | "scheduled"
  | "in_progress"
  | "completed"
  | "overdue"
  | "cancelled";

export type Gender = "male" | "female" | "other" | "prefer_not_to_say";

export interface Profile {
  id: string;
  full_name: string | null;
  phone: string | null;
  email: string | null;
  avatar_url: string | null;
  preferred_language: "en" | "am" | "om";
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Role {
  id: string;
  code: RoleCode;
  name: string;
  description: string | null;
}

export interface UserRole {
  id: string;
  user_id: string;
  role_id: string;
  assigned_at: string;
  assigned_by: string | null;
}

export interface AppUser {
  id: string;
  email: string | null;
  phone: string | null;
  profile: Profile | null;
  roles: RoleCode[];
}

export interface Participant {
  id: string;
  user_id: string | null;
  dewel_id: string | null;
  full_legal_name: string;
  date_of_birth: string | null;
  gender: Gender | null;
  phone: string;
  email: string | null;
  residential_address: string | null;
  city: string | null;
  region: string | null;
  occupation: string | null;
  registration_status: RegistrationStatus;
  rejection_reason: string | null;
  approved_at: string | null;
  approved_by: string | null;
  current_health_status: HealthStatusCode;
  created_at: string;
  updated_at: string;
}

export interface EmergencyContact {
  id: string;
  participant_id: string;
  full_name: string;
  relationship: string | null;
  phone: string;
  email: string | null;
  is_primary: boolean;
}

export interface ConsentRecord {
  id: string;
  participant_id: string;
  consent_version: string;
  accepted: boolean;
  accepted_at: string;
  ip_address: string | null;
}

export interface HealthcareFacility {
  id: string;
  name: string;
  code: string | null;
  address: string | null;
  city: string | null;
  region: string | null;
  phone: string | null;
  email: string | null;
  is_active: boolean;
  is_partner: boolean;
  created_at: string;
  updated_at: string;
}

export interface ClinicianAssignment {
  id: string;
  participant_id: string;
  clinician_id: string;
  assigned_by: string | null;
  assigned_at: string;
  is_primary: boolean;
  is_active: boolean;
}

export interface HealthStatusHistory {
  id: string;
  participant_id: string;
  status: HealthStatusCode;
  previous_status: HealthStatusCode | null;
  reason: string | null;
  assigned_by: string;
  assigned_at: string;
  /** Suggestions are never auto-applied; only authorised clinicians approve. */
  is_suggestion: boolean;
}

export interface Appointment {
  id: string;
  participant_id: string;
  clinician_id: string | null;
  facility_id: string | null;
  scheduled_at: string;
  duration_minutes: number;
  status: AppointmentStatus;
  reason: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface FollowUp {
  id: string;
  participant_id: string;
  assigned_to: string | null;
  due_at: string;
  completed_at: string | null;
  status: FollowUpStatus;
  method: "online" | "phone" | "in_person" | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Referral {
  id: string;
  participant_id: string;
  referring_clinician_id: string;
  facility_id: string;
  reason: string;
  status: ReferralStatus;
  referral_date: string;
  outcome_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  body: string;
  channel: "in_app" | "sms" | "email" | "whatsapp";
  is_read: boolean;
  is_essential: boolean;
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
}
