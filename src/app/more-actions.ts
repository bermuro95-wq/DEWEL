"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Application } from "@/lib/validation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function applyStaff(f: FormData) {
  const p = Application.safeParse(Object.fromEntries(f));
  if (!p.success) redirect("/staff-apply?m=invalid");
  const { email, password, ...data } = p.data;
  const { error } = await (await createClient()).auth.signUp({ email, password, options: { data } });
  redirect(error ? "/staff-apply?m=failed" : "/staff-apply?m=done");
}
export async function decideStaff(f: FormData) {
  const { db } = await requireRole("super_admin");
  const { data, error } = await db.rpc("decide_staff", { applicant: z.uuid().parse(f.get("id")), approve: f.get("approve") === "yes" });
  if (error || !data) throw new Error("Not saved");
  revalidatePath("/system");
}
export async function addNote(f: FormData) {
  const { db } = await requireRole("clinical_coordinator", "clinician", "nurse");
  const { error } = await db.from("followup_notes").insert({ followup_id: z.uuid().parse(f.get("id")), note: z.string().trim().min(3).max(2000).parse(f.get("note")) });
  if (error) throw error;
  revalidatePath("/schedule");
}
export async function savePage(f: FormData) {
  const { db } = await requireRole("dewel_admin");
  const { error } = await db.from("page_text").upsert({ slug: z.enum(["about", "services", "privacy", "contact"]).parse(f.get("slug")), body: z.string().trim().min(3).max(10000).parse(f.get("body")) });
  if (error) throw error;
  revalidatePath("/admin/content");
}
