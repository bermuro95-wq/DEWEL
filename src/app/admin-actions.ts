"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/auth";

const num = (f: FormData) => z.coerce.number().int().parse(f.get("id"));
function done(error: unknown, path: string, ok: unknown = true) {
  if (error || !ok) throw new Error("Not saved");
  revalidatePath(path);
}
export async function linkLogin(f: FormData) {
  const { db } = await requireRole("clinical_coordinator");
  const { data, error } = await db.rpc("link_login", { p: z.uuid().parse(f.get("id")), target_email: z.email().parse(f.get("email")) });
  redirect(error || !data ? "/admin/link?m=failed" : "/admin/link?m=done");
}
export async function shareMeasurement(f: FormData) {
  const { db } = await requireRole("clinician");
  const { data, error } = await db.rpc("share_measurement", { m: num(f) });
  done(error, "/records", data);
}
export async function reviewWithdrawal(f: FormData) {
  const { db } = await requireRole("dewel_admin");
  done((await db.from("withdrawal_requests").update({ reviewed_at: new Date().toISOString() }).eq("id", num(f))).error, "/admin/inbox");
}
export async function removeAnnouncement(f: FormData) {
  const { db } = await requireRole("dewel_admin");
  done((await db.from("announcements").delete().eq("id", num(f))).error, "/admin/inbox");
}
export async function removeFacility(f: FormData) {
  const { db } = await requireRole("dewel_admin");
  done((await db.from("facilities").delete().eq("id", num(f))).error, "/admin/content");
}
