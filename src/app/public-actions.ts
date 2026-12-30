"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Contact } from "@/lib/validation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function sendContact(f: FormData) {
  if (f.get("website")) redirect("/contact?m=done"); // spam trap
  const p = Contact.safeParse(Object.fromEntries(f));
  if (!p.success) redirect("/contact?m=invalid");
  const { error } = await (await createClient()).from("contact_messages").insert(p.data);
  redirect(error ? "/contact?m=failed" : "/contact?m=done");
}
export async function publish(f: FormData) {
  const { db } = await requireRole("dewel_admin");
  const { error } = await db.from("announcements").insert({ title: z.string().trim().min(3).parse(f.get("title")), body: z.string().trim().min(3).parse(f.get("body")),
    audience: z.enum(["all", "participants", "staff"]).parse(f.get("audience")), recipient: f.get("recipient") ? z.uuid().parse(f.get("recipient")) : null });
  if (error) throw error;
  revalidatePath("/admin/inbox");
}
export async function changePassword(f: FormData) {
  const db = await createClient();
  const p = z.string().min(10).safeParse(f.get("password"));
  const failed = !p.success || (await db.auth.updateUser({ password: p.data })).error;
  redirect(failed ? "/account?m=failed" : "/account?m=password");
}
export async function withdraw(f: FormData) {
  const { db, user } = await requireRole("participant");
  const { data, error } = await db.from("participants").select("id").eq("user_id", user.id).single();
  if (error) throw error;
  const result = await db.from("withdrawal_requests").insert({ participant_id: data.id, reason: z.string().max(2000).parse(f.get("reason")) });
  if (result.error && result.error.code !== "23505") throw result.error;
  redirect("/account?m=withdrawal");
}
