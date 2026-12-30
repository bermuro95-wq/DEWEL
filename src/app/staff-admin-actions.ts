"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";

export async function deactivateStaff(f: FormData) {
  const { db } = await requireRole("dewel_admin");
  const { data, error } = await db.rpc("deactivate_staff", { target: z.uuid().parse(f.get("id")) });
  if (error || !data) throw new Error("Not saved");
  revalidatePath("/admin/staff");
}
export async function setArchived(f: FormData) {
  const { db } = await requireRole("dewel_admin");
  const { error } = await db.from("participants").update({ archived_at: f.get("archive") === "yes" ? new Date().toISOString() : null }).eq("id", z.uuid().parse(f.get("id")));
  if (error) throw new Error("Not saved");
  revalidatePath("/admin");
}
