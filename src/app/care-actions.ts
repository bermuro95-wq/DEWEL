
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";

const uuid = z.string().uuid();

function parseEthiopianDate(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  const date = new Date(
    value.length === 16 ? `${value}:00+03:00` : value
  );

  if (Number.isNaN(date.getTime())) {
    throw new Error("Please enter a valid date and time.");
  }

  return date.toISOString();
}

export async function createCareRequest(f: FormData): Promise<void> {
  const { db, user } = await requireRole("participant");

  const serviceType = z.enum([
    "home_visit",
    "remote_consultation",
  ]).parse(f.get("service_type"));

  const method =
    serviceType === "remote_consultation"
      ? z.enum(["phone", "online"]).parse(
          f.get("consultation_method")
        )
      : null;

  const preferredDate = parseEthiopianDate(
    f.get("preferred_date")
  );

  const message = z.string()
    .trim()
    .max(2000)
    .parse(f.get("participant_message") ?? "");

  const { data: participant, error: participantError } =
    await db
      .from("participants")
      .select("id")
      .eq("user_id", user.id)
      .single();

  if (participantError || !participant) {
    throw new Error("Your participant profile could not be found.");
  }

  const { error } = await db
    .from("care_requests")
    .insert({
      participant_id: participant.id,
      service_type: serviceType,
      consultation_method: method,
      preferred_date: preferredDate,
      participant_message: message,
    });

  if (error) {
    throw new Error(
      "Could not submit your care request. Please try again."
    );
  }

  revalidatePath("/care");
  revalidatePath("/clinical");
}

export async function manageCareRequest(f: FormData): Promise<void> {
  const { db } = await requireRole(
    "clinical_coordinator",
    "clinician",
    "nurse"
  );

  const requestId = uuid.parse(f.get("id"));

  const status = z.enum([
    "assigned",
    "scheduled",
    "in_progress",
    "completed",
    "cancelled",
  ]).parse(f.get("status"));

  const staffValue = f.get("staff_id");

  const staffId = staffValue
    ? uuid.parse(staffValue)
    : null;

  const scheduledTime = parseEthiopianDate(
    f.get("scheduled_for")
  );

  const serviceNotes = z.string()
    .trim()
    .max(5000)
    .parse(f.get("service_notes") ?? "");

  const recommendations = z.string()
    .trim()
    .max(5000)
    .parse(f.get("recommendations") ?? "");

  if (
    status === "assigned" ||
    status === "scheduled"
  ) {
    if (!staffId) {
      throw new Error("Please select a staff member.");
    }
  }

  if (status === "scheduled" && !scheduledTime) {
    throw new Error(
      "Please select the appointment date and time."
    );
  }

  if (status === "completed" && serviceNotes.length < 5) {
    throw new Error("Please enter the service report.");
  }

  const { data, error } = await db.rpc(
    "manage_care_request",
    {
      r: requestId,
      next_status: status,
      staff_id: staffId,
      scheduled_time: scheduledTime,
      service_notes: serviceNotes || null,
      recommendations,
    }
  );

  if (error || !data) {
    throw new Error(
      "The care request could not be updated. Check the assignment, role and request status."
    );
  }

  revalidatePath("/care");
  revalidatePath("/clinical");
}
