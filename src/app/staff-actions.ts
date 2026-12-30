
"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function setStaffRole(f: FormData) {
  const { db } = await requireRole("super_admin");

  const { data, error } = await db.rpc("set_staff_role", {
    target_email: z.string().email().parse(f.get("email")),
    staff_name: z.string().trim().min(2).max(150).parse(f.get("name")),
    new_role: z.enum([
      "dewel_admin",
      "clinical_coordinator",
      "clinician",
      "nurse",
      "programme_coordinator",
    ]).parse(f.get("role")),
    active: f.get("active") === "yes",
  });

  redirect(error || !data ? "/system?m=failed" : "/system?m=saved");
}

export async function saveProfile(f: FormData) {
  const { db } = await requireRole("participant");

  const v = (key: string) =>
    z.string().trim().max(200).parse(f.get(key));

  const { data, error } = await db.rpc("update_profile", {
    p_phone: z.string().regex(/^\+?[0-9]{9,15}$/).parse(f.get("phone")),
    p_address: v("address"),
    p_city: v("city"),
    p_region: v("region"),
    p_occupation: v("occupation"),
    p_ename: v("emergency_name"),
    p_ephone: v("emergency_phone"),
  });

  redirect(error || !data ? "/profile?m=failed" : "/profile?m=saved");
}

export async function requestReset(f: FormData) {
  const email = z.string().trim().email().max(254).safeParse(f.get("email"));
  const siteUrl = process.env.SITE_URL;

  if (email.success && siteUrl) {
    try {
      const db = await createClient();

      await db.auth.resetPasswordForEmail(email.data.toLowerCase(), {
        redirectTo: `${siteUrl.replace(/\/$/, "")}/auth/callback?next=/reset-password`,
      });
    } catch {
      // Keep the same response for unknown accounts and delivery failures.
    }
  }

  // Do not reveal whether an email address has an account.
  redirect("/forgot?m=sent");
}
