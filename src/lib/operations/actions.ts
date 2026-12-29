"use server";

import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/require-role";
import { getCurrentUser } from "@/lib/auth/session";
import { revalidatePath } from "next/cache";

export async function createAppointment(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) return;
  const participantId = String(formData.get("participant_id") || "");
  const scheduledAt = String(formData.get("scheduled_at") || "") || null;
  const reason = String(formData.get("reason") || "") || null;
  if (!participantId) return;
  const isStaff = user.roles.some((r) =>
    ["super_admin", "dewel_admin", "clinical_coordinator", "doctor", "nurse"].includes(r)
  );
  await supabase.from("appointments").insert({
    participant_id: participantId,
    scheduled_at: scheduledAt,
    reason,
    status: isStaff && scheduledAt ? "scheduled" : "requested",
    clinician_user_id: isStaff ? user.id : null,
    created_by: user.id,
  });
  revalidatePath("/clinical/appointments");
  revalidatePath("/participant/appointments");
}

export async function updateAppointmentStatus(formData: FormData): Promise<void> {
  await requireRole("clinical_coordinator", "doctor", "nurse", "dewel_admin");
  const supabase = await createClient();
  const id = String(formData.get("id") || "");
  const status = String(formData.get("status") || "");
  if (!id || !status) return;
  await supabase
    .from("appointments")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id);
  revalidatePath("/clinical/appointments");
}

export async function createFollowup(formData: FormData): Promise<void> {
  await requireRole("clinical_coordinator", "doctor", "nurse", "dewel_admin");
  const supabase = await createClient();
  const user = await getCurrentUser();
  const participantId = String(formData.get("participant_id") || "");
  const dueDate = String(formData.get("due_date") || "");
  if (!participantId || !dueDate) return;
  await supabase.from("followups").insert({
    participant_id: participantId,
    due_date: dueDate,
    followup_type: String(formData.get("followup_type") || "biweekly"),
    assigned_to: String(formData.get("assigned_to") || "") || user?.id,
    created_by: user?.id,
    notes: String(formData.get("notes") || "") || null,
  });
  revalidatePath("/clinical");
}

export async function createReferral(formData: FormData): Promise<void> {
  await requireRole("clinical_coordinator", "doctor");
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) return;
  const participantId = String(formData.get("participant_id") || "");
  const reason = String(formData.get("reason") || "").trim();
  if (!participantId || !reason) return;
  const token = crypto.randomUUID().replace(/-/g, "");
  await supabase.from("referrals").insert({
    participant_id: participantId,
    referring_clinician_id: user.id,
    reason,
    facility_name: String(formData.get("facility_name") || "") || null,
    facility_id: String(formData.get("facility_id") || "") || null,
    status: "created",
    secure_token: token,
  });
  revalidatePath("/clinical");
}

export async function requestWithdrawal(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) return;
  const { data: participant } = await supabase
    .from("participants")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!participant) return;
  await supabase.from("withdrawal_requests").insert({
    participant_id: participant.id,
    requested_by: user.id,
    reason: String(formData.get("reason") || "") || null,
    status: "pending",
  });
  revalidatePath("/participant");
}

export async function createAnnouncement(formData: FormData): Promise<void> {
  await requireRole("super_admin", "dewel_admin");
  const supabase = await createClient();
  const user = await getCurrentUser();
  const title = String(formData.get("title") || "").trim();
  const body = String(formData.get("body") || "").trim();
  if (!title || !body) return;
  const publish = formData.get("publish") === "on";
  await supabase.from("announcements").insert({
    title,
    body,
    audience: String(formData.get("audience") || "all"),
    published_by: user?.id,
    is_published: publish,
    published_at: publish ? new Date().toISOString() : null,
  });
  revalidatePath("/admin/announcements");
}

export async function saveFacility(formData: FormData): Promise<void> {
  await requireRole("super_admin", "dewel_admin", "clinical_coordinator");
  const supabase = await createClient();
  const name = String(formData.get("name") || "").trim();
  if (!name) return;
  await supabase.from("healthcare_facilities").insert({
    name,
    facility_type: String(formData.get("facility_type") || "") || null,
    address: String(formData.get("address") || "") || null,
    city: String(formData.get("city") || "") || null,
    region: String(formData.get("region") || "") || null,
    phone: String(formData.get("phone") || "") || null,
    email: String(formData.get("email") || "") || null,
  });
  revalidatePath("/admin/facilities");
}

export async function updateNotificationPreferences(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) return;
  await supabase.from("notification_preferences").upsert(
    {
      user_id: user.id,
      sms_enabled: formData.get("sms_enabled") === "on",
      email_enabled: formData.get("email_enabled") === "on",
      whatsapp_enabled: formData.get("whatsapp_enabled") === "on",
      in_app_enabled: formData.get("in_app_enabled") === "on",
      language: String(formData.get("language") || "en"),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );
  revalidatePath("/participant/notifications");
}

export async function updateFollowupStatus(formData: FormData): Promise<void> {
  await requireRole("clinical_coordinator", "doctor", "nurse"); const supabase = await createClient();
  const id = String(formData.get("id") || ""); const status = String(formData.get("status") || "");
  if (!id || !["scheduled", "in_progress", "completed", "overdue", "cancelled"].includes(status)) return;
  await supabase.from("followups").update({ status, completed_at: status === "completed" ? new Date().toISOString() : null }).eq("id", id);
  revalidatePath("/clinical/followups"); revalidatePath("/coordinator/reports");
}

export async function updateReferralStatus(formData: FormData): Promise<void> {
  await requireRole("clinical_coordinator", "doctor"); const supabase = await createClient();
  const id = String(formData.get("id") || ""); const status = String(formData.get("status") || "");
  if (!id || !["created", "sent", "acknowledged", "scheduled", "attended", "completed", "declined", "cancelled"].includes(status)) return;
  await supabase.from("referrals").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
  revalidatePath("/clinical/referrals"); revalidatePath("/coordinator/reports");
}

export async function submitParticipantFollowup(formData: FormData): Promise<void> {
  const supabase = await createClient(); const user = await getCurrentUser(); if (!user) return;
  const followupId = String(formData.get("followup_id") || "");
  const { data: participant } = await supabase.from("participants").select("id").eq("user_id", user.id).maybeSingle();
  if (!participant || !followupId) return;
  const responses = { general_wellbeing: String(formData.get("general_wellbeing") || "").slice(0,1000), concerns: String(formData.get("concerns") || "").slice(0,2000), contact_preference: String(formData.get("contact_preference") || "") };
  await supabase.from("followup_submissions").insert({ followup_id: followupId, participant_id: participant.id, responses });
  revalidatePath("/participant/followups");
}
