
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/auth";

const reviewSchema = z.object({
  assessment_id: z.string().uuid(),
  participant_id: z.string().uuid(),
  clinical_plan: z.string().trim().min(5).max(5000),
});

export async function reviewBaselineAssessment(formData: FormData) {
  const { db, user } = await requireRole(
    "clinical_coordinator",
    "clinician"
  );

  const parsed = reviewSchema.safeParse({
    assessment_id: formData.get("assessment_id"),
    participant_id: formData.get("participant_id"),
    clinical_plan: formData.get("clinical_plan"),
  });

  if (!parsed.success) {
    redirect(
      `/clinical/baseline-assessment?p=${String(formData.get("participant_id") ?? "")}&m=invalid`
    );
  }

  const { assessment_id, participant_id, clinical_plan } = parsed.data;

  const { data: assessment, error: readError } = await db
    .from("baseline_assessments")
    .select("id,participant_id")
    .eq("id", assessment_id)
    .eq("participant_id", participant_id)
    .maybeSingle();

  if (readError || !assessment) {
    redirect(
      `/clinical/baseline-assessment?p=${participant_id}&m=unavailable`
    );
  }

  const { error } = await db
    .from("baseline_assessments")
    .update({
      clinical_plan,
      reviewed_at: new Date().toISOString(),
      reviewed_by: user.id,
    })
    .eq("id", assessment_id)
    .eq("participant_id", participant_id);

  if (error) {
    console.error("[DEWEL BASELINE REVIEW]", {
      code: error.code,
      message: error.message,
    });

    redirect(
      `/clinical/baseline-assessment?p=${participant_id}&m=failed`
    );
  }

  revalidatePath("/clinical");
  revalidatePath("/clinical/baseline-assessment");
  revalidatePath("/baseline-assessment");
  revalidatePath("/portal");

  redirect(
    `/clinical/baseline-assessment?p=${participant_id}&m=saved`
  );
}
