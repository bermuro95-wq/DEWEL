
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";

export async function updatePartnerReferral(f: FormData) {
  const { db } = await requireRole("partner");

  const referralId = z.string().uuid().parse(f.get("referral_id"));
  const status = z.enum(["attended", "not_attended", "completed"]).parse(f.get("status"));

  const { data, error } = await db.rpc("update_partner_referral", {
    p_referral: referralId,
    p_status: status,
  });

  if (error || !data) {
    throw new Error("Could not update this referral. Check that it belongs to your facility.");
  }

  revalidatePath("/partner");
}
