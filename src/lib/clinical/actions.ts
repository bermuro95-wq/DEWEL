"use server";

import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/require-role";
import { revalidatePath } from "next/cache";

export async function assignClinician(formData: FormData): Promise<void> {
  await requireRole("clinical_coordinator", "super_admin", "dewel_admin", "doctor");
  const supabase = await createClient();
  const participantId = String(formData.get("participant_id") || "");
  const clinicianUserId = String(formData.get("clinician_user_id") || "");
  if (!participantId || !clinicianUserId) return;
  const { data: user } = await supabase.auth.getUser();
  await supabase.from("clinician_assignments").upsert(
    {
      participant_id: participantId,
      clinician_user_id: clinicianUserId,
      assigned_by: user.user?.id,
      is_active: true,
    },
    { onConflict: "participant_id,clinician_user_id" }
  );
  revalidatePath("/clinical");
}

export async function assignHealthStatus(formData: FormData): Promise<void> {
  await requireRole("clinical_coordinator", "doctor", "super_admin");
  const supabase = await createClient();
  const participantId = String(formData.get("participant_id") || "");
  const status = String(formData.get("status") || "");
  const reason = String(formData.get("reason") || "").trim();
  if (!participantId || !["green", "yellow", "red", "pending"].includes(status) || !reason) {
    return;
  }
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) return;

  await supabase
    .from("health_status_history")
    .update({ is_current: false })
    .eq("participant_id", participantId)
    .eq("is_current", true);

  await supabase.from("health_status_history").insert({
    participant_id: participantId,
    status,
    reason,
    assigned_by: user.user.id,
    is_current: true,
  });
  revalidatePath("/clinical");
  revalidatePath("/participant");
}

export async function addClinicalNote(formData: FormData): Promise<void> {
  await requireRole("clinical_coordinator", "doctor", "nurse");
  const supabase = await createClient();
  const participantId = String(formData.get("participant_id") || "");
  const noteText = String(formData.get("note_text") || "").trim();
  const visibility = String(formData.get("visibility") || "clinical_team");
  if (!participantId || !noteText) return;
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) return;
  await supabase.from("clinical_notes").insert({
    participant_id: participantId,
    author_user_id: user.user.id,
    note_text: noteText,
    visibility,
  });
  revalidatePath("/clinical");
}

export async function addMeasurement(formData: FormData): Promise<void> {
  await requireRole("clinical_coordinator", "doctor", "nurse");
  const supabase = await createClient();
  const participantId = String(formData.get("participant_id") || "");
  if (!participantId) return;
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) return;

  const height = formData.get("height_cm") ? Number(formData.get("height_cm")) : null;
  const weight = formData.get("weight_kg") ? Number(formData.get("weight_kg")) : null;
  let bmi: number | null = null;
  if (height && weight && height > 0) {
    const hM = height / 100;
    bmi = Math.round((weight / (hM * hM)) * 10) / 10;
  }

  await supabase.from("clinical_measurements").insert({
    participant_id: participantId,
    recorded_by: user.user.id,
    blood_pressure_systolic: formData.get("bp_sys") ? Number(formData.get("bp_sys")) : null,
    blood_pressure_diastolic: formData.get("bp_dia") ? Number(formData.get("bp_dia")) : null,
    blood_glucose: formData.get("glucose") ? Number(formData.get("glucose")) : null,
    height_cm: height,
    weight_kg: weight,
    bmi,
    notes: String(formData.get("notes") || "") || null,
  });
  revalidatePath("/clinical");
}

export async function saveMedicalHistory(formData: FormData): Promise<void> {
  await requireRole("clinical_coordinator", "doctor", "nurse");
  const supabase = await createClient();
  const participantId = String(formData.get("participant_id") || "");
  if (!participantId) return;
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) return;

  const payload = {
    participant_id: participantId,
    recorded_by: user.user.id,
    previous_illnesses: String(formData.get("previous_illnesses") || "") || null,
    previous_surgeries: String(formData.get("previous_surgeries") || "") || null,
    allergies: String(formData.get("allergies") || "") || null,
    current_medications: String(formData.get("current_medications") || "") || null,
    family_history: String(formData.get("family_history") || "") || null,
    updated_at: new Date().toISOString(),
  };

  const { data: existing } = await supabase
    .from("medical_histories")
    .select("id")
    .eq("participant_id", participantId)
    .maybeSingle();

  if (existing) {
    await supabase.from("medical_histories").update(payload).eq("id", existing.id);
  } else {
    await supabase.from("medical_histories").insert(payload);
  }
  revalidatePath("/clinical");
}
