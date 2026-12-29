"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

/**
 * Assign the 'participant' role to a newly registered user.
 * Called after successful signup once the profile exists.
 */
export async function assignParticipantRole(userId: string) {
  const supabase = await createClient();

  // Get the participant role id
  const { data: role, error: roleError } = await supabase
    .from("roles")
    .select("id")
    .eq("code", "participant")
    .single();

  if (roleError || !role) {
    console.error("Could not find participant role:", roleError);
    return { error: "Role configuration missing" };
  }

  // Check if already assigned
  const { data: existing } = await supabase
    .from("user_roles")
    .select("id")
    .eq("user_id", userId)
    .eq("role_id", role.id)
    .maybeSingle();

  if (existing) {
    return { success: true, alreadyAssigned: true };
  }

  const { error: insertError } = await supabase.from("user_roles").insert({
    user_id: userId,
    role_id: role.id,
  });

  if (insertError) {
    console.error("Failed to assign participant role:", insertError);
    return { error: insertError.message };
  }

  return { success: true };
}

/**
 * Sign out the current user.
 */
export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
}
