
"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Registration } from "@/lib/validation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function login(f: FormData) {
  const email = z.string().trim().email().max(254).safeParse(f.get("email"));
  const password = z.string().min(1).max(128).safeParse(f.get("password"));

  if (!email.success || !password.success) redirect("/login?m=failed");

  const db = await createClient();
  const { data, error } = await db.auth.signInWithPassword({
    email: email.data.toLowerCase(),
    password: password.data,
  });

  if (error || !data.user) redirect("/login?m=failed");

  const { data: rows, error: roleError } = await db
    .from("user_roles")
    .select("role")
    .eq("user_id", data.user.id);

  if (roleError || !rows?.length) {
    await db.auth.signOut();
    redirect("/login?m=nodash");
  }

  const roles = rows.map((row) => row.role as string);

  if (roles.includes("super_admin")) redirect("/system");
  if (roles.includes("dewel_admin")) redirect("/admin");

  if (
    roles.includes("clinical_coordinator") ||
    roles.includes("clinician") ||
    roles.includes("nurse")
  ) redirect("/clinical");

  if (roles.includes("programme_coordinator")) redirect("/coordinator");
  if (roles.includes("partner")) redirect("/partner");
  if (roles.includes("participant")) redirect("/portal");

  await db.auth.signOut();
  redirect("/login?m=nodash");
}

export async function logout() {
  const db = await createClient();
  await db.auth.signOut();
  redirect("/login");
}

export async function register(f: FormData) {
  if (process.env.ALLOW_DEV_REGISTRATION !== "true") {
    redirect("/register");
  }

  const parsed = Registration.safeParse(Object.fromEntries(f));

  if (!parsed.success) redirect("/register?m=invalid");

  const {
    email,
    password,
    confirm_password: _confirmation,
    consent: _consent,
    ...details
  } = parsed.data;

  const byPhone = !email;

  if (
    byPhone &&
    (process.env.PHONE_OTP_ENABLED !== "true" ||
      !details.phone.startsWith("+"))
  ) {
    redirect("/register?m=invalid");
  }

  const db = await createClient();

  const options = {
    data: {
      ...details,
      consent_version: "dev-draft",
    },
  };

  const { error } = await db.auth.signUp(
    byPhone
      ? { phone: details.phone, password, options }
      : { email: email.toLowerCase(), password, options }
  );

  if (error) {
    console.error("[DEWEL REGISTRATION]", {
      code: error.code,
      status: error.status,
    });
    redirect("/register?m=failed");
  }

  if (byPhone) {
    (await cookies()).set("otp_phone", details.phone, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 600,
    });

    redirect("/phone?m=sent");
  }

  redirect("/register?m=done");
}

export async function review(f: FormData) {
  const { db } = await requireRole("dewel_admin");

  const status = z.enum([
    "approved",
    "rejected",
    "suspended",
    "correction_requested",
  ]).parse(f.get("status"));

  const { error } = await db
    .from("participants")
    .update({
      status,
      review_note: z.string().max(500).parse(f.get("note") ?? ""),
    })
    .eq("id", z.uuid().parse(f.get("id")));

  if (error) throw new Error("Could not update participant status.");

  revalidatePath("/admin");
}

export async function assign(f: FormData) {
  const { db } = await requireRole("clinical_coordinator");

  const { error } = await db.from("clinician_assignments").insert({
    participant_id: z.uuid().parse(f.get("id")),
    clinician_id: z.uuid().parse(f.get("clinician")),
  });

  if (error && error.code !== "23505") {
    throw new Error("Could not assign the care team member.");
  }

  revalidatePath("/clinical");
}

export async function setHealthStatus(f: FormData) {
  const { db } = await requireRole("clinical_coordinator", "clinician");

  const { error } = await db.from("health_status_history").insert({
    participant_id: z.uuid().parse(f.get("id")),
    status: z.enum(["green", "yellow", "red"]).parse(f.get("status")),
    explanation: z.string().trim().min(5).max(2000).parse(f.get("explanation")),
  });

  if (error) throw new Error("Could not save the health status.");

  revalidatePath("/clinical");
}
