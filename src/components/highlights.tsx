import { createClient } from "@/lib/supabase/server";

export default async function Highlights() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return null;
  const { data } = await (await createClient())
    .from("posts")
    .select("id,kind,title,body")
    .order("id", { ascending: false })
    .limit(3);
  if (!data?.length) return null;
  return (
    <section className="wrap py-12">
      <h2 className="section-title">Latest</h2>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {data.map((p) => (
          <a key={p.id} href={`/content/${p.kind}`} className="card-hover block">
            <span className="badge-teal capitalize">{p.kind}</span>
            <b className="mt-3 block text-base text-slate-900">{p.title}</b>
            <p className="mt-2 line-clamp-3 text-sm text-slate-600">{p.body}</p>
          </a>
        ))}
      </div>
    </section>
  );
}
