import { createClient } from "@/lib/supabase/server";
export default async function IdentityFiles({ folder }: { folder: string }) {
  const bucket = (await createClient()).storage.from("identity");
  const { data, error } = await bucket.list(folder);
  if (error) throw new Error("Could not load files");
  const files = await Promise.all(data.map(async (x) => ({ name: x.name, url: (await bucket.createSignedUrl(`${folder}/${x.name}`, 300)).data?.signedUrl })));
  return <>{!files.length && <p>No files.</p>}{files.map((x) => <p key={x.name}><a className="underline" href={x.url}>{x.name.startsWith("photo") ? "Photo" : "ID document"}</a></p>)}</>;
}
