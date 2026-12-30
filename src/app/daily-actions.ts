"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";

export async function assignAppointment(f: FormData) {
  const { db } = await requireRole("clinical_coordinator", "clinician", "nurse");
  const { data, error } = await db.from("appointments").update({ clinician_id: z.uuid().parse(f.get("clinician")),
    facility_id: f.get("facility") ? z.coerce.number().int().parse(f.get("facility")) : null }).eq("id", z.uuid().parse(f.get("id"))).select("id");
  if (error || !data?.length) throw new Error("Not saved");
  revalidatePath("/schedule");
}
