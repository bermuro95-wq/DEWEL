import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
export async function requireRole(...allowed: string[]) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) redirect("/login");
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/login");
  const { data, error } = await db.from("user_roles").select("role").eq("user_id", user.id);
  if (error) throw error;
  const roles: string[] = data.map((r) => r.role);
  if (!allowed.some((r) => roles.includes(r))) redirect("/login?m=denied");
  if (roles.includes("participant")) {
    const { data: me } = await db.from("participants").select("status").eq("user_id", user.id).maybeSingle();
    if (me && ["suspended", "rejected"].includes(me.status)) redirect("/login?m=blocked");
  }
  return { db, user, roles };
}
