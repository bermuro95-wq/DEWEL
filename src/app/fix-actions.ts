"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";

function done(error: unknown, ok: unknown = true) {
  if (error || !ok) throw new Error("Not saved");
  revalidatePath("/", "layout");
}
export async function setSignup(f: FormData) {
  const { db } = await requireRole("super_admin");
  done((await db.from("app_flags").update({ registration_open: f.get("open") === "yes" }).eq("id", true)).error);
}
