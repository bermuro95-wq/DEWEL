import { createClient } from "@/lib/supabase/server";
import { addNote } from "@/app/more-actions";
export default async function Notes({ id }: { id: string }) {
  const { data } = await (await createClient()).from("followup_notes").select("id,note").eq("followup_id", id);
  return <>{data?.map((n) => <p key={n.id}>Note: {n.note}</p>)}<form action={addNote} className="flex gap-2"><input type="hidden" name="id" value={id} />
    <input name="note" aria-label="Staff note" placeholder="Staff note" required minLength={3} className="field" /><button className="underline">Add</button></form></>;
}
