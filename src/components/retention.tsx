import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

async function save(f: FormData) {
  "use server";
  const { db } = await requireRole("super_admin");
  const years = f.get("years") ? z.coerce.number().int().min(1).max(100).parse(f.get("years")) : null;
  const { error } = await db.from("retention_settings").upsert({ id: true, years, note: z.string().max(1000).parse(f.get("note")), updated_at: new Date().toISOString() });
  if (error) throw new Error("Not saved");
  revalidatePath("/system");
}
export default async function Retention() {
  const { data } = await (await createClient()).from("retention_settings").select("years,note").maybeSingle();
  return <form action={save} className="max-w-md space-y-2"><h2 className="text-xl font-bold">Record retention</h2><p>Recorded for planning only. Nothing is deleted automatically.</p>
    <input name="years" type="number" min={1} max={100} defaultValue={data?.years ?? ""} aria-label="Years to keep records" placeholder="Years (leave blank until decided)" className="field" />
    <textarea name="note" defaultValue={data?.note ?? ""} aria-label="Note" placeholder="Note" className="field" /><button className="btn">Save</button></form>;
}
