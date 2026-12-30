import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Supabase is not configured. See .env.example.");
  const store = await cookies();
  return createServerClient(url, key, { cookies: {
    getAll: () => store.getAll(),
    setAll: (list) => {
      // Server Components cannot write cookies; session refresh middleware arrives with authentication.
      try { list.forEach(({ name, value, options }) => store.set(name, value, options)); } catch {}
    },
  } });
}
