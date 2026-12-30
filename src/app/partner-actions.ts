
"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export async function applyPartner(f: FormData) {
  const parsed = z.object({
    organization_name: z.string().trim().min(2).max(200),
    contact_name: z.string().trim().min(2).max(150),
    email: z.email(),
    password: z.string().min(10),
  }).safeParse(Object.fromEntries(f));

  if (!parsed.success) redirect("/partner/apply?m=invalid");

  const { organization_name, contact_name, email, password } = parsed.data;
  const db = await createClient();

  const { data, error } = await db.auth.signUp({
    email,
    password,
    options: {
      data: {
        account_type: "partner_applicant",
        organization_name,
        contact_name,
      },
    },
  });

  if (error || !data.user) {
    redirect("/partner/apply?m=failed");
  }

  // When email confirmation is disabled, create the application immediately.
  // When confirmation is required, the authentication callback will create it.
  if (data.session) {
    const { error: applicationError } = await db
      .from("partner_applications")
      .insert({
        user_id: data.user.id,
        organization_name,
        contact_name,
      });

    if (applicationError && applicationError.code !== "23505") {
      redirect("/partner/apply?m=application_failed");
    }
  }

  redirect(data.session
    ? "/partner/apply?m=done"
    : "/partner/apply?m=check-email");
}
