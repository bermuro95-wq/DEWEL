"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/require-role";

export async function approveParticipant(participantId: string) {
  await requireRole("super_admin", "dewel_admin");
  const supabase = await createClient();
  const user = await supabase.auth.getUser();

  // Generate DEWEL ID
  const { data: dewelIdResult } = await supabase.rpc("generate_dewel_id");
  const dewelId = dewelIdResult as string | null;

  const { error } = await supabase
    .from("participants")
    .update({
      registration_status: "approved",
      dewel_id: dewelId,
      approved_at: new Date().toISOString(),
      approved_by: user.data.user?.id ?? null,
    })
    .eq("id", participantId)
    .eq("registration_status", "pending");

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/registrations");
  revalidatePath("/admin");
  return { success: true, dewelId };
}

export async function rejectParticipant(
  participantId: string,
  reason: string
) {
  await requireRole("super_admin", "dewel_admin");
  const supabase = await createClient();

  const { error } = await supabase
    .from("participants")
    .update({
      registration_status: "rejected",
      rejection_reason: reason || null,
    })
    .eq("id", participantId)
    .eq("registration_status", "pending");

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/registrations");
  revalidatePath("/admin");
  return { success: true };
}
