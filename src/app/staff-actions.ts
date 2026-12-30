"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function setStaffRole(f: FormData) {
  const { db } = await requireRole("super_admin");
  const { data, error } = await db.rpc("set_staff_role", { target_email: z.email().parse(f.get("email")), staff_name: z.string().trim().min(2).parse(f.get("name")),
    new_role: z.enum(["dewel_admin", "clinical_coordinator", "clinician", "nurse", "programme_coordinator"]).parse(f.get("role")), active: f.get("active") === "yes" });
  redirect(error || !data ? "/system?m=failed" : "/system?m=saved");
}
export async function saveProfile(f: FormData) {
  const { db } = await requireRole("participant");
  const v = (k: string) => z.string().trim().max(200).parse(f.get(k));
  const { data, error } = await db.rpc("update_profile", { p_phone: z.string().regex(/^\+?[0-9]{9,15}$/).parse(f.get("phone")), p_address: v("address"), p_city: v("city"),
    p_region: v("region"), p_occupation: v("occupation"), p_ename: v("emergency_name"), p_ephone: v("emergency_phone") });
  redirect(error || !data ? "/profile?m=failed" : "/profile?m=saved");
}
export async function requestReset(f: FormData) {
  const email = z.email().safeParse(f.get("email"));
  if (email.success) await (await createClient()).auth.resetPasswordForEmail(email.data, { redirectTo: `${process.env.SITE_URL}/auth/callback` });
  redirect("/forgot?m=sent"); // same answer whether or not the account exists
}
