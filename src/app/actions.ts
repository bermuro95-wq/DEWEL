"use server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Registration } from "@/lib/validation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function login(f: FormData) {
  const db = await createClient();
  const { data, error } = await db.auth.signInWithPassword({ email: String(f.get("email")), password: String(f.get("password")) });
  if (error) redirect("/login?m=failed");
  const { data: rows } = await db.from("user_roles").select("role").eq("user_id", data.user.id);
  const r: string[] = (rows ?? []).map((x) => x.role);
  redirect(
  r.includes("dewel_admin") ? "/admin"
  : r.includes("participant") ? "/portal"
  : r.includes("partner") ? "/partner"
  : r.some((x) => ["clinical_coordinator", "clinician", "nurse"].includes(x)) ? "/clinical"
  : r.includes("programme_coordinator") ? "/coordinator"
  : r.includes("super_admin") ? "/system"
  : "/login?m=nodash"
);
}
export async function logout() {
  await (await createClient()).auth.signOut();
  redirect("/login");
}
export async function register(f: FormData) {
  if (process.env.ALLOW_DEV_REGISTRATION !== "true") redirect("/register");
  const p = Registration.safeParse(Object.fromEntries(f));
  if (!p.success) redirect("/register?m=invalid");
  const { email, password, consent: _, ...details } = p.data;
  const db = await createClient();
  const byPhone = !email;
  if (byPhone && (process.env.PHONE_OTP_ENABLED !== "true" || !details.phone.startsWith("+"))) redirect("/register?m=invalid");
  const options = { data: { ...details, consent_version: "dev-draft" } };
  const { error } = await db.auth.signUp(
  byPhone
    ? { phone: details.phone, password, options }
    : { email, password, options }
);

if (error) {
  console.error("[DEWEL REGISTRATION ERROR]", {
    code: error.code,
    message: error.message,
    status: error.status,
  });
}
  if (byPhone && !error) {
    (await cookies()).set("otp_phone", details.phone, { httpOnly: true, sameSite: "lax", maxAge: 600 });
    redirect("/phone?m=sent");
  }
  redirect(error ? "/register?m=failed" : "/register?m=done");
}
export async function review(f: FormData) {
  const { db } = await requireRole("dewel_admin");
  const status = z.enum(["approved", "rejected", "suspended", "correction_requested"]).parse(f.get("status"));
  const { error } = await db.from("participants").update({ status, review_note: z.string().max(500).parse(f.get("note") ?? "") }).eq("id", z.uuid().parse(f.get("id")));
  if (error) throw error;
  revalidatePath("/admin");
}
export async function assign(f: FormData) {
  const { db } = await requireRole("clinical_coordinator");
  const { error } = await db.from("clinician_assignments").insert({ participant_id: z.uuid().parse(f.get("id")), clinician_id: z.uuid().parse(f.get("clinician")) });
  if (error && error.code !== "23505") throw error;
  revalidatePath("/clinical");
}
export async function setHealthStatus(f: FormData) {
  const { db } = await requireRole("clinical_coordinator", "clinician");
  const { error } = await db.from("health_status_history").insert({ participant_id: z.uuid().parse(f.get("id")),
    status: z.enum(["green", "yellow", "red"]).parse(f.get("status")), explanation: z.string().trim().min(5).parse(f.get("explanation")) });
  if (error) throw error;
  revalidatePath("/clinical");
}
