import { removeAnnouncement } from "@/app/admin-actions";
import { createClient } from "@/lib/supabase/server";
export default async function AnnouncementList() {
  const { data } = await (await createClient()).from("announcements").select("id,title").order("id", { ascending: false });
  return <>{data?.map((a) => <form key={a.id} action={removeAnnouncement} className="flex gap-3"><input type="hidden" name="id" value={a.id} /><span className="grow">{a.title}</span><button className="underline">Delete</button></form>)}</>;
}
