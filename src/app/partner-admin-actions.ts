
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/auth";

export async function reviewPartnerApplication(f: FormData) {
  const { db } = await requireRole("dewel_admin");

  const applicationId = z.string().uuid().parse(f.get("application_id"));
  const decision = z.enum(["approve", "reject"]).parse(f.get("decision"));
  const facilityId = decision === "approve"
    ? z.coerce.number().int().positive().parse(f.get("facility_id"))
    : null;

  const { data, error } = await db.rpc("review_partner_application", {
    p_application: applicationId,
    p_approve: decision === "approve",
    p_facility_id: facilityId,
  });

  if (error || !data) {
    redirect("/admin/partners?m=failed");
  }

  revalidatePath("/admin/partners");
  revalidatePath("/partner");
  revalidatePath("/admin");

  redirect("/admin/partners?m=saved");
}
