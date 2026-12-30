
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";

const uuid = z.string().uuid();

const optionalNumber = (min: number, max: number) =>
  z.preprocess(
    (value) => value === "" || value === null ? null : value,
    z.coerce.number().min(min).max(max).nullable()
  );

export async function createPerformanceAssessment(f: FormData) {
  const { db, user } = await requireRole("clinician", "nurse");

  const participantId = uuid.parse(f.get("participant_id"));

  const eventName = z.string().trim().min(3).max(200).parse(
    f.get("event_name")
  );

 const eventDateInput = z.string().min(1).parse(
  f.get("event_date")
);

const eventDate = new Date(
  eventDateInput.length === 16
    ? `${eventDateInput}:00+03:00`
    : eventDateInput
);

if (Number.isNaN(eventDate.getTime())) {
  throw new Error("Invalid performance date.");
}

  const symptoms = z.string().trim().max(2000).parse(
    f.get("symptoms") ?? ""
  );

  const wellbeing = z.string().trim().max(2000).parse(
    f.get("wellbeing") ?? ""
  );

  const history = z.string().trim().max(2000).parse(
    f.get("relevant_history") ?? ""
  );

  const observations = z.string().trim().max(2000).parse(
    f.get("clinical_observations") ?? ""
  );

  const systolic = optionalNumber(50, 300).parse(f.get("systolic"));
  const diastolic = optionalNumber(30, 200).parse(f.get("diastolic"));
  const pulse = optionalNumber(20, 250).parse(f.get("pulse"));
  const temperature = optionalNumber(30, 45).parse(f.get("temperature"));

  if ((systolic === null) !== (diastolic === null)) {
    throw new Error("Enter both systolic and diastolic blood pressure.");
  }

  const { error } = await db
    .from("pre_performance_assessments")
    .insert({
      participant_id: participantId,
      event_name: eventName,
      event_date: eventDate,
      symptoms,
      wellbeing,
      relevant_history: history,
      clinical_observations: observations,
      systolic,
      diastolic,
      pulse,
      temperature,
      created_by: user.id,
    });

  if (error) throw new Error("Could not save assessment. Check participant assignment and permissions.");

  revalidatePath("/performance");
  revalidatePath("/clinical");
}

export async function reviewPerformanceAssessment(f: FormData) {
  const { db, user } = await requireRole(
    "clinical_coordinator",
    "clinician"
  );

  const id = uuid.parse(f.get("id"));

  const status = z.enum([
    "under_review",
    "cleared",
    "cleared_with_recommendations",
    "further_assessment_required",
  ]).parse(f.get("status"));

  const recommendations = z.string().trim().max(3000).parse(
    f.get("recommendations") ?? ""
  );

  if (
    status !== "under_review" &&
    recommendations.length < 5
  ) {
    throw new Error("Please document clinical recommendations or reasoning.");
  }

  const { error } = await db
    .from("pre_performance_assessments")
    .update({
      status,
      recommendations,
      reviewer_id: user.id,
      reviewed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) throw new Error("Could not save clinical review. Check permissions.");

  revalidatePath("/performance");
  revalidatePath("/clinical");
}
