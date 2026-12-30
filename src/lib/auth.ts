
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";

export async function requireRole(...allowed: string[]) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    redirect("/login");
  }

  const db = await createClient();

  const {
    data: { user },
    error: authError,
  } = await db.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data, error } = await db
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id);

  if (error) {
    throw new Error("Could not verify account permissions.");
  }

  const roles: string[] = (data ?? []).map((r) => r.role);

  if (!roles.length || !allowed.some((role) => roles.includes(role))) {
    redirect("/login?m=denied");
  }

  // Participant accounts must have an existing, approved profile.
  if (roles.includes("participant")) {
    const { data: participant, error: participantError } = await db
      .from("participants")
      .select("status")
      .eq("user_id", user.id)
      .maybeSingle();

    if (
      participantError ||
      !participant ||
      participant.status !== "approved"
    ) {
      redirect("/login?m=blocked");
    }
  }

  return { db, user, roles };
}
