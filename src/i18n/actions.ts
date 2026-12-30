"use server";
import { cookies } from "next/headers";
export async function setLanguage(f: FormData) {
  const v = String(f.get("lang"));
  if (["en", "am", "om"].includes(v)) (await cookies()).set("lang", v, { maxAge: 31536000 });
}
