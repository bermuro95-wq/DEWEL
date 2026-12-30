
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/auth";

const assessmentSchema = z.object({
  medical_history: z.string().trim().max(5000),
  family_history: z.string().trim().max(5000),
  current_symptoms: z.string().trim().max(5000),
  lifestyle: z.string().trim().max(5000),
  mental_wellbeing: z.string().trim().max(5000),
});

export async function submitBaselineAssessment(formData: FormData) {
  const { db, user } = await requireRole("participant");

  const parsed = assessmentSchema.safeParse({
    medical_history: formData.get("medical_history"),
    family_history: formData.get("family_history"),
    current_symptoms: formData.get("current_symptoms"),
    lifestyle: formData.get("lifestyle"),
    mental_wellbeing: formData.get("mental_wellbeing"),
  });

  if (!parsed.success) {
    redirect("/baseline-assessment?m=invalid");
  }

  const { data: participant, error: participantError } = await db
    .from("participants")
    .select("id,status")
    .eq("user_id", user.id)
    .single();

  if (participantError || !participant || participant.status !== "approved") {
    redirect("/baseline-assessment?m=unavailable");
  }

  const { data: existing, error: existingError } = await db
    .from("baseline_assessments")
    .select("id")
    .eq("participant_id", participant.id)
    .limit(1);

  if (existingError) {
    redirect("/baseline-assessment?m=failed");
  }

  if (existing && existing.length > 0) {
    redirect("/baseline-assessment?m=exists");
  }

  const { error } = await db
    .from("baseline_assessments")
    .insert({
      participant_id: participant.id,
      ...parsed.data,
    });

  if (error) {
    redirect("/baseline-assessment?m=failed");
  }

  revalidatePath("/portal");
  revalidatePath("/clinical");

  redirect("/baseline-assessment?m=saved");
}
