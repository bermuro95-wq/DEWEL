import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function save(f: FormData) {
  "use server";
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/login");
  const language = String(f.get("language"));
  const { error } = await db.from("notification_preferences").upsert({ user_id: user.id, sms: f.has("sms"), email: f.has("email"), whatsapp: f.has("whatsapp"), language });
  if (error) throw new Error("Not saved");
  redirect("/account?m=preferences");
}
export default async function Preferences({ userId }: { userId: string }) {
  const { data } = await (await createClient()).from("notification_preferences").select("*").eq("user_id", userId).maybeSingle();
  return <form action={save} className="space-y-2"><h2 className="font-semibold">Notification preferences</h2>
    <p className="text-sm">External messages are not being sent yet. Important health notices always appear in the app.</p>
    {[["sms","SMS"],["email","Email"],["whatsapp","WhatsApp"]].map(([n,l]) => <label key={n} className="flex gap-2"><input type="checkbox" name={n} defaultChecked={data?.[n]} />{l}</label>)}
    <select name="language" aria-label="Message language" defaultValue={data?.language ?? "en"} className="field"><option value="en">English</option><option value="am">አማርኛ</option><option value="om">Afaan Oromoo</option></select>
    <button className="btn">Save preferences</button></form>;
}
