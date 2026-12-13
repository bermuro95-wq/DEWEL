import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export const metadata = { title: "My Records" };

export default async function ParticipantRecordsPage() {
  const user = await requireRole("participant");
  const supabase = await createClient();
  const { data: participant } = await supabase
    .from("participants")
    .select("id, dewel_id, full_legal_name")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!participant) {
    return (
      <div className="space-y-4">
        <Link href="/participant" className="text-sm text-dewel-primary hover:underline">← Dashboard</Link>
        <p className="text-dewel-neutral-600">No participant profile linked to this account yet.</p>
      </div>
    );
  }

  const [{ data: status }, { data: notes }, { data: docs }] = await Promise.all([
    supabase
      .from("health_status_history")
      .select("status, reason, assigned_at")
      .eq("participant_id", participant.id)
      .eq("is_current", true)
      .maybeSingle(),
    supabase
      .from("clinical_notes")
      .select("note_text, created_at")
      .eq("participant_id", participant.id)
      .eq("visibility", "participant_visible")
      .order("created_at", { ascending: false }),
    supabase.from("medical_documents").select("id,title,file_name,storage_path,created_at").eq("participant_id",participant.id).eq("visibility","participant_visible").order("created_at",{ascending:false}),
  ]);
  const signedDocs = await Promise.all((docs ?? []).map(async (doc) => { const { data } = await supabase.storage.from("dewel-medical-documents").createSignedUrl(doc.storage_path, 60); return { ...doc, url: data?.signedUrl ?? null }; }));

  return (
    <div className="space-y-6">
      <div>
        <Link href="/participant" className="text-sm text-dewel-primary hover:underline">← Dashboard</Link>
        <h1 className="mt-2 text-2xl font-bold">My records</h1>
        <p className="text-sm text-dewel-neutral-600">
          Only information approved for participant access is shown here.
        </p>
      </div>
      <div className="rounded-xl border bg-white p-5 shadow-sm">
        <h2 className="font-semibold">Health status</h2>
        <p className="mt-2 text-lg capitalize">{status?.status ?? "Pending review"}</p>
        {status?.reason && (
          <p className="mt-1 text-sm text-dewel-neutral-600">{status.reason}</p>
        )}
      </div>
      <div className="rounded-xl border bg-white p-5 shadow-sm">
        <h2 className="font-semibold">Approved medical documents</h2>
        <ul className="mt-3 space-y-2 text-sm">{signedDocs.map(doc=><li key={doc.id} className="flex items-center justify-between gap-3 border-t pt-2"><span>{doc.title} <span className="text-xs text-dewel-neutral-500">{doc.file_name}</span></span>{doc.url?<a href={doc.url} target="_blank" rel="noreferrer" className="text-dewel-primary underline">Download</a>:<span className="text-xs text-red-600">Unavailable</span>}</li>)}{!signedDocs.length&&<li className="text-dewel-neutral-500">No approved documents available.</li>}</ul>
      </div>
      <div className="rounded-xl border bg-white p-5 shadow-sm">
        <h2 className="font-semibold">Shared clinical notes</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {(notes ?? []).map((n, i) => (
            <li key={i} className="border-t pt-2">
              <span className="text-xs text-dewel-neutral-500">
                {new Date(n.created_at).toLocaleDateString()}
              </span>
              <p>{n.note_text}</p>
            </li>
          ))}
          {(notes ?? []).length === 0 && (
            <li className="text-dewel-neutral-500">No shared notes yet.</li>
          )}
        </ul>
      </div>
    </div>
  );
}
