import { requireRole } from "@/lib/auth";
import { uploadDocument } from "../clinical-actions";

export default async function Documents({ person }: { person: string }) {
  const { db, roles } = await requireRole("participant", "clinical_coordinator", "clinician", "nurse");
  const { data, error } = await db.from("medical_documents").select("id,title,path").eq("participant_id", person).order("created_at", { ascending: false });
  if (error) throw new Error("Could not load documents");
  const docs = await Promise.all(data.map(async (d) => ({ ...d, url: (await db.storage.from("medical").createSignedUrl(d.path, 300)).data?.signedUrl })));
  const doctor = roles.includes("clinician");
  return <><h2 className="pt-4 text-xl font-bold">Documents</h2>
    {!docs.length && <p>No documents.</p>}
    {docs.map((d) => <p key={d.id}>{d.url ? <a className="underline" href={d.url}>{d.title}</a> : `${d.title} (unavailable)`}</p>)}
    {(doctor || roles.includes("nurse")) && <form action={uploadDocument} className="max-w-md space-y-2">
      <input type="hidden" name="id" value={person} />
      <input name="title" aria-label="Title" placeholder="Title" required minLength={3} className="field" />
      <input name="file" type="file" aria-label="File" accept=".pdf,.jpg,.jpeg,.png" required className="field" />
      {doctor && <label className="flex gap-2"><input type="checkbox" name="shared" />Participant can see</label>}
      <button className="btn">Upload</button></form>}</>;
}
