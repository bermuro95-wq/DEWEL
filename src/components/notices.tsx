import { getT } from "@/i18n";
import { createClient } from "@/lib/supabase/server";
export default async function Notices() {
  const tr = await getT();
  const db = await createClient();
  const [mine, all] = await Promise.all([
    db.from("notifications").select("id,message,created_at").order("id", { ascending: false }).limit(10),
    db.from("announcements").select("id,title,body").order("id", { ascending: false }).limit(5),
  ]);
  if (mine.error || all.error) throw new Error("Could not load notifications");
  return <><h2 className="mt-6 font-semibold">{tr("Notifications")}</h2>{!mine.data.length && <p>None yet.</p>}
    {mine.data.map((n) => <p key={n.id}>{new Date(n.created_at).toLocaleDateString("en-GB")}: {n.message}</p>)}
    <h2 className="mt-6 font-semibold">{tr("Announcements")}</h2>{!all.data.length && <p>None yet.</p>}
    {all.data.map((a) => <p key={a.id}><b>{a.title}</b>: {a.body}</p>)}</>;
}
