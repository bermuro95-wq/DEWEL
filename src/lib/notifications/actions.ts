"use server";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/require-role";
import { sendNotification, type Channel } from "./providers";
export async function sendQueuedNotification(notificationId: string) {
  await requireRole("super_admin", "dewel_admin", "clinical_coordinator"); const supabase = await createClient();
  const { data: row, error } = await supabase.from("notifications").select("id,channel,title,body,user_id,participant_id").eq("id", notificationId).single();
  if (error || !row || !["sms","email","whatsapp"].includes(row.channel)) return { error: "Notification not found or channel is invalid." };
  const { data: profile } = row.user_id ? await supabase.from("profiles").select("email,phone").eq("id",row.user_id).maybeSingle() : { data: null };
  const to = row.channel === "email" ? profile?.email : profile?.phone;
  if (!to) return { error: "Recipient contact details are missing." };
  const result = await sendNotification({ channel: row.channel as Channel, to, subject: row.title, body: row.body });
  await supabase.from("notification_delivery_attempts").insert({ notification_id: row.id, channel: row.channel, provider: result.provider, provider_message_id: result.accepted ? result.messageId : null, status: result.accepted ? "sent" : "failed", error_code: result.accepted ? null : result.reason });
  await supabase.from("notifications").update({ delivery_status: result.accepted ? "sent" : "failed" }).eq("id",row.id);
  return result.accepted ? { success: true, message: "Accepted by provider; delivery confirmation may arrive later." } : { error: result.reason };
}
