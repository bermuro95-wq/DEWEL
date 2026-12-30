
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";

const id = (f: FormData, k = "id") =>
  z.uuid().parse(f.get(k));

const text = (f: FormData, k: string) =>
  z.string().trim().min(3).max(2000).parse(f.get(k));

async function session() {
  return (
    await requireRole(
      "participant",
      "clinical_coordinator",
      "clinician",
      "nurse"
    )
  ).db;
}

function done(error: unknown, ok: unknown = true) {
  if (error || !ok) {
    throw new Error("Operation failed. Please check your permissions and try again.");
  }

  revalidatePath("/schedule");
  revalidatePath("/followup-report");
}

export async function book(f: FormData) {
  // Ethiopia uses UTC+3.
  const when = z
    .iso.datetime({ offset: true })
    .parse(`${f.get("when")}:00+03:00`);

  const { error } = await (
    await session()
  )
    .from("appointments")
    .insert({
      participant_id: id(f, "participant"),
      requested_for: when,
      reason: text(f, "reason"),
    });

  done(error);
}

export async function setAppointment(f: FormData) {
  const status = z
    .enum(["confirmed", "cancelled", "completed"])
    .parse(f.get("status"));

  const { data, error } = await (
    await session()
  )
    .from("appointments")
    .update({ status })
    .eq("id", id(f))
    .select("id");

  done(error, data?.length);
}

export async function planFollowup(f: FormData) {
  const { error } = await (
    await session()
  )
    .from("followups")
    .insert({
      participant_id: id(f, "participant"),
      due_on: z.iso.date().parse(f.get("due")),
      method: z
        .enum(["online", "phone", "visit"])
        .parse(f.get("method")),
    });

  done(error);
}

export async function submitFollowup(f: FormData) {
  const { data, error } = await (
    await session()
  ).rpc("submit_followup", {
    f: id(f),
    answer: text(f, "answer"),
  });

  done(error, data);
}

/**
 * Clinical review of a submitted routine follow-up.
 * Only the database-authorized care team can complete this action.
 */
export async function reviewFollowup(f: FormData) {
  const review = z
    .string()
    .trim()
    .min(5, "Review must contain at least 5 characters.")
    .max(2000, "Review cannot exceed 2000 characters.")
    .parse(f.get("review"));

  const { data, error } = await (
    await session()
  ).rpc("review_followup", {
    f: id(f),
    review,
  });

  done(error, data);
}

/**
 * Completes a safety task or a clinically reviewed routine follow-up.
 */
export async function completeFollowup(f: FormData) {
  const { data, error } = await (
    await session()
  ).rpc("complete_followup", {
    f: id(f),
  });

  done(error, data);
}

export async function reschedule(f: FormData) {
  const when = z
    .iso.datetime({ offset: true })
    .parse(`${f.get("when")}:00+03:00`);

  const { data, error } = await (
    await session()
  )
    .from("appointments")
    .update({ requested_for: when })
    .eq("id", id(f))
    .select("id");

  done(error, data?.length);
}

export async function setDue(f: FormData) {
  const { data, error } = await (
    await session()
  )
    .from("followups")
    .update({
      due_on: z.iso.date().parse(f.get("due")),
      method: z
        .enum(["online", "phone", "visit"])
        .parse(f.get("method")),
    })
    .eq("id", id(f))
    .select("id");

  done(error, data?.length);
}


/**
 * Updates a DEWEL emergency alert.
 * Database permissions independently verify care-team authorization.
 */
export async function updateEmergencyAlert(f: FormData) {
  const db = (
    await requireRole(
      "clinical_coordinator",
      "clinician",
      "nurse"
    )
  ).db;

  const alertId = z.uuid().parse(f.get("id"));

  const status = z
    .enum(["acknowledged", "in_progress", "resolved"])
    .parse(f.get("status"));

  const note = z
    .string()
    .trim()
    .min(5, "Please enter at least 5 characters.")
    .max(2000, "Note cannot exceed 2000 characters.")
    .parse(f.get("note"));

  const { data, error } = await db.rpc("update_emergency_alert", {
    a: alertId,
    next_status: status,
    note,
  });

  if (error || !data) {
    throw new Error(
      "Emergency alert update failed. Please check permissions and try again."
    );
  }

  revalidatePath("/clinical");
  revalidatePath("/emergency");
}