/**
 * Browser-side Supabase client. Uses only a public anon/publishable key.
 * Never expose SUPABASE_SERVICE_ROLE_KEY in browser code.
 */
import { createBrowserClient } from "@supabase/ssr";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

export function createClient() {
  const { url, key } = getSupabasePublicConfig();
  return createBrowserClient(url, key);
}
