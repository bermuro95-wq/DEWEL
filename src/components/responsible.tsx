import { cache } from "react";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const staffList = cache(async () => (await (await createClient()).from("staff").select("user_id,full_name").order("full_name")).data ?? []);
async function save(f: FormData) {
  "use server";
  const { db } = await requireRole("clinical_coordinator", "clinician", "nurse");
  const { data, error } = await db.from("followups").update({ responsible: z.uuid().parse(f.get("staff")) }).eq("id", z.uuid().parse(f.get("id"))).select("id");
  if (error || !data?.length) throw new Error("Not saved");
  revalidatePath("/schedule");
}
export default async function Responsible({ id, current }: { id: string; current: string | null }) {
  return <form action={save} className="flex gap-2"><input type="hidden" name="id" value={id} />
    <select name="staff" aria-label="Responsible staff" required defaultValue={current ?? ""} className="field !w-auto"><option value="">Responsible staff</option>{(await staffList()).map((s) => <option key={s.user_id} value={s.user_id}>{s.full_name}</option>)}</select>
    <button className="underline">Save</button></form>;
}
