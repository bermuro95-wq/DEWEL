"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";

const id = (f: FormData, k = "id") => z.uuid().parse(f.get(k));
const text = (f: FormData, k: string) => z.string().trim().min(3).max(2000).parse(f.get(k));
async function session() {
  return (await requireRole("participant", "clinical_coordinator", "clinician", "nurse")).db;
}
function done(error: unknown, ok: unknown = true) {
  if (error || !ok) throw new Error("Not saved");
  revalidatePath("/schedule");
}
export async function book(f: FormData) {
  // datetime-local has no zone: Ethiopia is UTC+3
  const when = z.iso.datetime({ offset: true }).parse(`${f.get("when")}:00+03:00`);
  const { error } = await (await session()).from("appointments").insert({ participant_id: id(f, "participant"), requested_for: when, reason: text(f, "reason") });
  done(error);
}
export async function setAppointment(f: FormData) {
  const status = z.enum(["confirmed", "cancelled", "completed"]).parse(f.get("status"));
  const { data, error } = await (await session()).from("appointments").update({ status }).eq("id", id(f)).select("id");
  done(error, data?.length);
}
export async function planFollowup(f: FormData) {
  const { error } = await (await session()).from("followups").insert({ participant_id: id(f, "participant"), due_on: z.iso.date().parse(f.get("due")), method: z.enum(["online", "phone", "visit"]).parse(f.get("method")) });
  done(error);
}
export async function submitFollowup(f: FormData) {
  const { data, error } = await (await session()).rpc("submit_followup", { f: id(f), answer: text(f, "answer") });
  done(error, data);
}
export async function completeFollowup(f: FormData) {
  const { data, error } = await (await session()).rpc("complete_followup", { f: id(f) });
  done(error, data);
}
export async function reschedule(f: FormData) {
  const when = z.iso.datetime({ offset: true }).parse(`${f.get("when")}:00+03:00`);
  const { data, error } = await (await session()).from("appointments").update({ requested_for: when }).eq("id", id(f)).select("id");
  done(error, data?.length);
}
export async function setDue(f: FormData) {
  const { data, error } = await (await session()).from("followups").update({ due_on: z.iso.date().parse(f.get("due")), method: z.enum(["online", "phone", "visit"]).parse(f.get("method")) }).eq("id", id(f)).select("id");
  done(error, data?.length);
}
