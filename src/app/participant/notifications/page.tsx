import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { updateNotificationPreferences } from "@/lib/operations/actions";

export const metadata = { title: "Notifications" };

export default async function ParticipantNotificationsPage() {
  const user = await requireRole("participant");
  const supabase = await createClient();

  const [{ data: notifs }, { data: prefs }] = await Promise.all([
    supabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("notification_preferences")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/participant" className="text-sm text-dewel-primary hover:underline">← Dashboard</Link>
        <h1 className="mt-2 text-2xl font-bold">Notifications</h1>
      </div>

      <form action={updateNotificationPreferences} className="rounded-xl border bg-white p-5 shadow-sm space-y-3">
        <h2 className="font-semibold text-sm">Preferences</h2>
        <p className="text-xs text-dewel-neutral-500">
          Essential clinical notifications cannot be fully disabled by preference alone.
        </p>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="in_app_enabled" defaultChecked={prefs?.in_app_enabled ?? true} /> In-app
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="sms_enabled" defaultChecked={prefs?.sms_enabled ?? true} /> SMS
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="email_enabled" defaultChecked={prefs?.email_enabled ?? true} /> Email
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="whatsapp_enabled" defaultChecked={prefs?.whatsapp_enabled ?? false} /> WhatsApp
        </label>
        <select name="language" defaultValue={prefs?.language ?? "en"} className="rounded-lg border px-3 py-2 text-sm">
          <option value="en">English</option>
          <option value="am">Amharic</option>
          <option value="om">Afaan Oromo</option>
        </select>
        <button type="submit" className="block rounded-lg bg-dewel-primary px-4 py-2 text-sm text-white">
          Save preferences
        </button>
      </form>

      <ul className="divide-y rounded-xl border bg-white shadow-sm">
        {(notifs ?? []).map((n) => (
          <li key={n.id} className="px-4 py-3 text-sm">
            <p className="font-medium">{n.title}</p>
            <p className="text-dewel-neutral-600">{n.body}</p>
            <p className="text-xs text-dewel-neutral-400 mt-1">
              {new Date(n.created_at).toLocaleString()} · {n.channel}
            </p>
          </li>
        ))}
        {(notifs ?? []).length === 0 && (
          <li className="px-4 py-6 text-center text-dewel-neutral-500 text-sm">No notifications yet.</li>
        )}
      </ul>
    </div>
  );
}
