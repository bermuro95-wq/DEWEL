"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/require-role";

const participantProfile = z.object({ full_legal_name: z.string().trim().min(2).max(160), phone: z.string().trim().min(7).max(32), email: z.string().trim().email().max(254).or(z.literal("")), residential_address: z.string().trim().max(300), city: z.string().trim().max(100), region: z.string().trim().max(100), occupation: z.string().trim().max(100) });
export async function updateOwnParticipantProfile(formData: FormData): Promise<void> {
  const user = await requireRole("participant"); const supabase = await createClient();
  const parsed = participantProfile.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect("/participant/settings?error=validation");
  const { error } = await supabase.from("participants").update(parsed.data).eq("user_id", user.id);
  if (error) redirect("/participant/settings?error=save");
  const { error: profileError } = await supabase.from("profiles").update({ full_name: parsed.data.full_legal_name, phone: parsed.data.phone, email: parsed.data.email || null }).eq("id", user.id);
  if (profileError) redirect("/participant/settings?error=profile");
  revalidatePath("/participant/settings"); revalidatePath("/participant"); redirect("/participant/settings?updated=1");
}

export async function reviewStaffApproval(id: string, decision: "approved" | "rejected", notes = "") {
  await requireRole("super_admin", "dewel_admin"); const supabase = await createClient();
  const { error } = await supabase.rpc("review_staff_approval", { p_approval_id: id, p_decision: decision, p_notes: notes.slice(0, 1000) });
  if (error) return { error: error.message };
  revalidatePath("/admin/staff"); revalidatePath("/admin"); return { success: true };
}
