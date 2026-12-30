"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/auth";

const person = z.object({ name: z.string().trim().min(2).max(150), dob: z.iso.date(), gender: z.enum(["", "female", "male"]) });
function check(error: unknown, ok: unknown = true) { if (error || !ok) throw new Error("Not saved"); }
export async function registerFor(f: FormData) {
  const { db } = await requireRole("dewel_admin");
  const p = person.parse(Object.fromEntries(f));
  z.literal("on").parse(f.get("consent"));
  const { data, error } = await db.rpc("register_for", { p_name: p.name, p_phone: z.string().regex(/^\+?[0-9]{9,15}$/).parse(f.get("phone")), p_dob: p.dob, p_gender: p.gender });
  check(error, data);
  redirect("/admin");
}
export async function resubmit(f: FormData) {
  const { db } = await requireRole("participant");
  const p = person.parse(Object.fromEntries(f));
  const { data, error } = await db.rpc("resubmit", { p_name: p.name, p_dob: p.dob, p_gender: p.gender });
  check(error, data);
  revalidatePath("/portal");
}
export async function uploadIdentity(f: FormData) {
  const { db, user } = await requireRole("participant");
  const kind = z.enum(["photo", "id-document"]).parse(f.get("kind")), file = f.get("file");
  const types: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png" };
  if (!(file instanceof File) || !types[file.type] || !file.size || file.size > 5 * 1024 * 1024) throw new Error("Use PDF, JPG or PNG up to 5 MB");
  check((await db.storage.from("identity").upload(`${user.id}/${kind}-${Date.now()}.${types[file.type]}`, file, { contentType: file.type })).error);
  revalidatePath("/profile");
}
export async function markError(f: FormData) {
  const { db } = await requireRole("clinician");
  const { data, error } = await db.rpc("mark_measurement_error", { m: z.coerce.number().int().parse(f.get("measurement")), why: z.string().trim().min(3).max(300).parse(f.get("why")) });
  check(error, data);
  revalidatePath("/records");
}
