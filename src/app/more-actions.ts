
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Application } from "@/lib/validation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function applyStaff(f: FormData) {
  const parsed = Application.safeParse(Object.fromEntries(f));

  if (!parsed.success) redirect("/staff-apply?m=invalid");

  const { email, password, full_name, staff_role } = parsed.data;
  const db = await createClient();

  const { data: current } = await db.auth.getUser();

  if (current.user) redirect("/account");

  const { error } = await db.auth.signUp({
    email: email.toLowerCase(),
    password,
    options: {
      data: { full_name, staff_role },
    },
  });

  if (error) redirect("/staff-apply?m=failed");

  redirect("/staff-apply?m=done");
}

export async function decideStaff(f: FormData) {
  const { db } = await requireRole("super_admin");

  const applicant = z.uuid().parse(f.get("id"));
  const decision = z.enum(["yes", "no"]).parse(f.get("approve"));

  const { data, error } = await db.rpc("decide_staff", {
    applicant,
    approve: decision === "yes",
  });

  if (error || !data) {
    throw new Error("The staff application could not be processed.");
  }

  revalidatePath("/system");
}

export async function addNote(f: FormData) {
  const { db } = await requireRole(
    "clinical_coordinator",
    "clinician",
    "nurse"
  );

  const { error } = await db.from("followup_notes").insert({
    followup_id: z.uuid().parse(f.get("id")),
    note: z.string().trim().min(3).max(2000).parse(f.get("note")),
  });

  if (error) throw new Error("Could not save the follow-up note.");

  revalidatePath("/schedule");
}

export async function savePage(f: FormData) {
  const { db } = await requireRole("dewel_admin");

  const { error } = await db.from("page_text").upsert({
    slug: z.enum(["about", "services", "privacy"]).parse(f.get("slug")),
    body: z.string().trim().min(3).max(10000).parse(f.get("body")),
  });

  if (error) throw new Error("Could not save the page.");

  revalidatePath("/admin/content");
}
