import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
const titles: Record<string, string> = { education: "Health education", news: "News and events", ambassadors: "Health ambassadors", partners: "Partner organizations" };
export default async function Content({ params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  if (!titles[kind]) notFound();
  let posts: { id: number; title: string; body: string }[] = [];
  if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
    const { data, error } = await (await createClient()).from("posts").select("id,title,body").eq("kind", kind).order("id", { ascending: false });
    if (error) throw new Error("Could not load");
    posts = data;
  }
  return <div className="wrap py-12"><h1 className="text-2xl font-bold">{titles[kind]}</h1>{!posts.length && <p>Nothing published yet.</p>}
    {posts.map((p) => <article key={p.id} className="border-b py-4"><h2 className="font-semibold">{p.title}</h2><p className="whitespace-pre-line">{p.body}</p></article>)}</div>;
}
