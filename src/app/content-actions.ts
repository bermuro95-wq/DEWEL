"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";

const text = (f: FormData, k: string) => z.string().trim().min(2).max(3000).parse(f.get(k));
function done(error: unknown, path: string) {
  if (error) throw new Error("Not saved");
  revalidatePath(path);
}
export async function addPost(f: FormData) {
  const { db } = await requireRole("dewel_admin");
  done((await db.from("posts").insert({ kind: text(f, "kind"), title: text(f, "title"), body: text(f, "body") })).error, "/admin/content");
}
export async function removePost(f: FormData) {
  const { db } = await requireRole("dewel_admin");
  done((await db.from("posts").delete().eq("id", z.coerce.number().int().parse(f.get("id")))).error, "/admin/content");
}
export async function addFacility(f: FormData) {
  const { db } = await requireRole("dewel_admin");
  done((await db.from("facilities").insert({ name: text(f, "name") })).error, "/admin/content");
}
export async function sendMessage(f: FormData) {
  const { db } = await requireRole("dewel_admin", "clinical_coordinator", "clinician", "nurse", "programme_coordinator");
  done((await db.from("staff_messages").insert({ recipient: z.uuid().parse(f.get("recipient")), body: text(f, "body") })).error, "/messages");
}
