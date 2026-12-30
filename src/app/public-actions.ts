
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Contact } from "@/lib/validation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const Password = z.string().min(10).max(128);

const PasswordChange = z.object({
  password: Password,
  confirm_password: Password,
}).refine((data) => data.password === data.confirm_password);

export async function sendContact(f: FormData) {
  if (f.get("website")) redirect("/contact?m=done");

  const parsed = Contact.safeParse(Object.fromEntries(f));
  if (!parsed.success) redirect("/contact?m=invalid");

  const { error } = await (await createClient())
    .from("contact_messages")
    .insert(parsed.data);

  redirect(error ? "/contact?m=failed" : "/contact?m=done");
}

export async function publish(f: FormData) {
  const { db } = await requireRole("dewel_admin");

  const { error } = await db.from("announcements").insert({
    title: z.string().trim().min(3).max(200).parse(f.get("title")),
    body: z.string().trim().min(3).max(10000).parse(f.get("body")),
    audience: z.enum(["all", "participants", "staff"]).parse(f.get("audience")),
    recipient: f.get("recipient")
      ? z.uuid().parse(f.get("recipient"))
      : null,
  });

  if (error) throw new Error("Could not publish the announcement.");

  revalidatePath("/admin/inbox");
}

export async function changePassword(f: FormData) {
  const parsed = PasswordChange.safeParse(Object.fromEntries(f));

  if (!parsed.success) redirect("/account?m=failed");

  const db = await createClient();
  const {
    data: { user },
    error: userError,
  } = await db.auth.getUser();

  if (userError || !user) redirect("/login");

  const { error } = await db.auth.updateUser({
    password: parsed.data.password,
  });

  redirect(error ? "/account?m=failed" : "/account?m=password");
}

export async function updateRecoveryPassword(f: FormData) {
  const parsed = PasswordChange.safeParse(Object.fromEntries(f));

  if (!parsed.success) redirect("/reset-password?m=invalid");

  const db = await createClient();
  const {
    data: { user },
    error: userError,
  } = await db.auth.getUser();

  if (userError || !user) redirect("/forgot?m=failed");

  const { error } = await db.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) redirect("/reset-password?m=failed");

  redirect("/account?m=password");
}

export async function withdraw(f: FormData) {
  const { db, user } = await requireRole("participant");

  const { data, error } = await db
    .from("participants")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (error || !data) {
    throw new Error("Participant profile could not be found.");
  }

  const result = await db.from("withdrawal_requests").insert({
    participant_id: data.id,
    reason: z.string().max(2000).parse(f.get("reason")),
  });

  if (result.error && result.error.code !== "23505") {
    throw new Error("Could not record the withdrawal request.");
  }

  redirect("/account?m=withdrawal");
}
