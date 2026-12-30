"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";

const text = (f: FormData, k: string, min = 3) => z.string().trim().min(min).max(1000).parse(f.get(k));
const num = (f: FormData) => z.coerce.number().int().parse(f.get("id"));
function done(error: unknown, path: string, ok: unknown = true) {
  if (error || !ok) throw new Error("Not saved");
  revalidatePath(path);
}
export async function requestReview(f: FormData) {
  const { db } = await requireRole("participant", "clinical_coordinator", "clinician", "nurse");
  const { error } = await db.from("status_review_requests").insert({ participant_id: z.uuid().parse(f.get("participant")), reason: text(f, "reason", 5) });
  done(error?.code === "23505" ? null : error, "/reviews");
}
export async function resolveReview(f: FormData) {
  const { db } = await requireRole("clinical_coordinator", "clinician");
  const { data, error } = await db.from("status_review_requests").update({ response: text(f, "response"), resolved_at: new Date().toISOString() }).eq("id", num(f)).select("id");
  done(error, "/reviews", data?.length);
}
export async function editAnnouncement(f: FormData) {
  const { db } = await requireRole("dewel_admin");
  done((await db.from("announcements").update({ title: text(f, "title"), body: text(f, "body") }).eq("id", num(f))).error, "/admin/edit");
}
export async function editFacility(f: FormData) {
  const { db } = await requireRole("dewel_admin");
  done((await db.from("facilities").update({ name: text(f, "name") }).eq("id", num(f))).error, "/admin/edit");
}
