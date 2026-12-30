"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";

function done(error: unknown, path: string, ok: unknown = true) {
  if (error || !ok) throw new Error("Not saved");
  revalidatePath(path);
}
export async function addQuestion(f: FormData) {
  const { db } = await requireRole("clinical_coordinator");
  done((await db.from("questions").insert({ prompt: z.string().trim().min(5).max(300).parse(f.get("prompt")) })).error, "/questions");
}
export async function retireQuestion(f: FormData) {
  const { db } = await requireRole("clinical_coordinator");
  done((await db.from("questions").update({ active: false }).eq("id", z.coerce.number().int().parse(f.get("id")))).error, "/questions");
}
export async function submitQuestionnaire(f: FormData) {
  const { db } = await requireRole("participant");
  const { data: qs, error: failed } = await db.from("questions").select("id,prompt").eq("active", true).order("id");
  if (failed || !qs.length) throw new Error("Could not load questions");
  // the question text is saved with each answer, so later edits do not change history
  const answer = qs.map((q) => `${q.prompt}: ${z.string().trim().min(1).max(500).parse(f.get(`q${q.id}`))}`).join("\n");
  const { data, error } = await db.rpc("submit_followup", { f: z.uuid().parse(f.get("id")), answer });
  done(error, "/schedule", data);
}
export async function setReferralAppointment(f: FormData) {
  const { db } = await requireRole("clinician", "clinical_coordinator");
  const when = z.iso.datetime({ offset: true }).parse(`${f.get("when")}:00+03:00`);
  done((await db.from("referrals").update({ appointment_at: when }).eq("id", z.uuid().parse(f.get("referral")))).error, "/records");
}
