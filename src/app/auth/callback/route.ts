import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code");
  const ok = code && !(await (await createClient()).auth.exchangeCodeForSession(code)).error;
  redirect(ok ? "/account" : "/forgot");
}
