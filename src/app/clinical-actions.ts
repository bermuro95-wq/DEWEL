"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";

const id = (f: FormData, k = "id") => z.uuid().parse(f.get(k));
const text = (f: FormData, k: string) => z.string().trim().min(3).max(5000).parse(f.get(k));
const num = (f: FormData, k: string) => (f.get(k) ? z.coerce.number().positive().parse(f.get(k)) : null);
function done(error: unknown) {
  if (error) throw new Error("Not saved");
  revalidatePath("/records");
}
export async function addRecord(f: FormData) {
  const { db } = await requireRole("clinician", "nurse");
  done((await db.from("clinical_records").insert({ participant_id: id(f), kind: text(f, "kind"), visibility: text(f, "visibility"), body: text(f, "body") })).error);
}
export async function addMeasurement(f: FormData) {
  const { db } = await requireRole("clinician", "nurse");
  done((await db.from("measurements").insert({ participant_id: id(f), systolic: num(f, "systolic"), diastolic: num(f, "diastolic"),
    glucose_mg_dl: num(f, "glucose_mg_dl"), height_cm: num(f, "height_cm"), weight_kg: num(f, "weight_kg") })).error);
}
export async function addReferral(f: FormData) {
  const { db } = await requireRole("clinician");
  done((await db.from("referrals").insert({ participant_id: id(f), facility: text(f, "facility"), reason: text(f, "reason") })).error);
}
export async function updateReferral(f: FormData) {
  const { db } = await requireRole("clinician", "clinical_coordinator");
  const status = z.enum(["attended", "not_attended", "completed"]).parse(f.get("status"));
  done((await db.from("referrals").update({ status }).eq("id", id(f))).error);
}
export async function uploadDocument(f: FormData) {
  const { db, roles } = await requireRole("clinician", "nurse");
  const participant = id(f), title = text(f, "title"), file = f.get("file");
  const types: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png" };
  if (!(file instanceof File) || !types[file.type] || !file.size || file.size > 5 * 1024 * 1024) throw new Error("Use PDF, JPG or PNG up to 5 MB");
  const path = `${participant}/${crypto.randomUUID()}.${types[file.type]}`;
  const upload = await db.storage.from("medical").upload(path, file, { contentType: file.type });
  if (upload.error) throw new Error("Upload failed");
  done((await db.from("medical_documents").insert({ participant_id: participant, path, title, shared: f.get("shared") === "on" && roles.includes("clinician") })).error);
}
export async function saveOutcome(f: FormData) {
  const { db } = await requireRole("clinician", "clinical_coordinator");
  done((await db.from("referrals").update({ outcome: text(f, "outcome") }).eq("id", id(f, "referral"))).error);
}
export async function correctRecord(f: FormData) {
  const { db } = await requireRole("clinician");
  done((await db.from("clinical_records").insert({ participant_id: id(f), corrects: z.coerce.number().int().parse(f.get("corrects")), body: text(f, "body") })).error);
}
