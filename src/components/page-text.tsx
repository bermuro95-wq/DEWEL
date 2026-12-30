import { createClient } from "@/lib/supabase/server";
export default async function PageText({ slug, fallback }: { slug: string; fallback: string }) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return <p className="mt-3">{fallback}</p>;
  const { data } = await (await createClient()).from("page_text").select("body").eq("slug", slug).maybeSingle();
  return <p className="mt-3 whitespace-pre-line">{data?.body ?? fallback}</p>;
}
