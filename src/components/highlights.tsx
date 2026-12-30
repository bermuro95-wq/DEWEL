import { createClient } from "@/lib/supabase/server";
export default async function Highlights() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return null;
  const { data } = await (await createClient()).from("posts").select("id,kind,title,body").order("id", { ascending: false }).limit(3);
  if (!data?.length) return null;
  return <section className="wrap py-6"><h2 className="text-2xl font-semibold">Latest</h2><div className="mt-3 grid gap-4 md:grid-cols-3">{data.map((p) =>
    <a key={p.id} href={`/content/${p.kind}`} className="rounded-md border bg-white p-4"><b>{p.title}</b><p className="line-clamp-3">{p.body}</p></a>)}</div></section>;
}
