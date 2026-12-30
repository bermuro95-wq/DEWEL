export const dynamic = "force-dynamic";
import { removeFacility } from "../../admin-actions";
import { savePage } from "../../more-actions";
import { requireRole } from "@/lib/auth";
import { addFacility, addPost, removePost } from "../../content-actions";
export default async function ManageContent() {
  const { db } = await requireRole("dewel_admin");
  const [posts, facilities] = await Promise.all([db.from("posts").select("id,kind,title").order("id", { ascending: false }), db.from("facilities").select("id,name").order("name")]);
  if (posts.error || facilities.error) throw new Error("Could not load");
  return <div className="wrap max-w-md space-y-3 py-10"><a href="/admin" className="underline">Back</a><h1 className="text-2xl font-bold">Website content</h1>
    <form action={addPost} className="space-y-2"><select name="kind" aria-label="Section" className="field">{["education","news","ambassadors","partners"].map((k) => <option key={k}>{k}</option>)}</select>
      <input name="title" aria-label="Title" placeholder="Title" required minLength={3} className="field" /><textarea name="body" aria-label="Text" placeholder="Text" required minLength={3} className="field" /><button className="btn">Publish</button></form>
    {posts.data.map((p) => <form key={p.id} action={removePost} className="flex gap-3"><input type="hidden" name="id" value={p.id} /><span className="grow">{p.kind}: {p.title}</span><button className="underline">Delete</button></form>)}
    <h2 className="text-xl font-bold">Page text</h2><form action={savePage} className="space-y-2"><select name="slug" aria-label="Page" className="field"><option>about</option><option>services</option><option>privacy</option><option>contact</option></select><textarea name="body" aria-label="Page text" required minLength={3} className="field" /><button className="btn">Replace page text</button></form>
    <h2 className="text-xl font-bold">Facilities</h2>{facilities.data.map((x) => <form key={x.id} action={removeFacility} className="flex gap-3"><input type="hidden" name="id" value={x.id} /><span className="grow">{x.name}</span><button className="underline">Remove</button></form>)}
    <form action={addFacility} className="space-y-2"><input name="name" aria-label="Facility name" placeholder="Facility name" required minLength={3} className="field" /><button className="btn">Add facility</button></form></div>;
}
