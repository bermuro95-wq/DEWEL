export const dynamic = "force-dynamic";
import { requireRole } from "@/lib/auth";
import { editAnnouncement, editFacility } from "../../review-actions";
export default async function Edit() {
  const { db } = await requireRole("dewel_admin");
  const [news, places] = await Promise.all([db.from("announcements").select("id,title,body").order("id", { ascending: false }), db.from("facilities").select("id,name").order("name")]);
  if (news.error || places.error) throw new Error("Could not load");
  return <div className="wrap max-w-md space-y-3 py-10"><h1 className="text-2xl font-bold">Edit announcements</h1>
    {news.data.map((a) => <form key={a.id} action={editAnnouncement} className="space-y-2 border-b pb-3"><input type="hidden" name="id" value={a.id} /><input name="title" aria-label="Title" defaultValue={a.title} required minLength={3} className="field" /><textarea name="body" aria-label="Text" defaultValue={a.body} required minLength={3} className="field" /><button className="underline">Save</button></form>)}
    <h2 className="text-xl font-bold">Edit facilities</h2>
    {places.data.map((x) => <form key={x.id} action={editFacility} className="flex gap-2"><input type="hidden" name="id" value={x.id} /><input name="name" aria-label="Facility name" defaultValue={x.name} required minLength={3} className="field" /><button className="underline">Save</button></form>)}</div>;
}
