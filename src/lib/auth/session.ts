import { createClient } from "@/lib/supabase/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import type { AppUser, RoleCode } from "@/types/database";

export async function getCurrentUser(): Promise<AppUser | null> {
  try {
    if (!getSupabasePublicConfig()) return null;
    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    if (userError || !user) return null;

    let profile = null;
    try {
      const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
      profile = data ?? null;
    } catch {}

    const roles: RoleCode[] = [];
    try {
      const { data: roleRows } = await supabase.from("user_roles").select("role_id").eq("user_id", user.id);
      if (roleRows?.length) {
        const { data: roleCodes } = await supabase.from("roles").select("code").in("id", roleRows.map((r) => r.role_id));
        for (const r of roleCodes ?? []) {
          if (r.code) roles.push(r.code as RoleCode);
        }
      }
    } catch {}

    return {
      id: user.id,
      email: user.email ?? null,
      phone: user.phone ?? null,
      profile: profile ?? null,
      roles,
    };
  } catch (e) {
    console.error("getCurrentUser unexpected error", e);
    return null;
  }
}

export async function userHasRole(...required: RoleCode[]): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user) return false;
  return required.some((r) => user.roles.includes(r));
}

export async function requireAuth(): Promise<AppUser | null> {
  return getCurrentUser();
}
