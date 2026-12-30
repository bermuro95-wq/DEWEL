export const dynamic = "force-dynamic";
import PrintButton from "@/components/print-button";
import { requireRole } from "@/lib/auth";

export default async function ScreeningReport() {
  const { db } = await requireRole("clinical_coordinator", "clinician", "nurse");
  await db.rpc("log_report", { kind: "screening" });
  const [records, people] = await Promise.all([
    db.from("clinical_records").select("id,participant_id,kind,body,created_at,corrects").in("kind", ["screening"]).order("id", { ascending: false }),
    db.from("participants").select("id,full_name"),
  ]);
  if (records.error || people.error) throw new Error("Could not load report");
  const current = records.data.filter((r) => !records.data.some((x) => x.corrects === r.id));
  return <div className="wrap space-y-3 py-10"><h1 className="text-2xl font-bold">Screening report</h1>
    <p>Confidential. Entries: {current.length}. Participants screened: {new Set(current.map((r) => r.participant_id)).size}.</p>
    {!current.length && <p>No screening records to show.</p>}
    {current.map((r) => <p key={r.id} className="border-b py-2"><b>{people.data.find((p) => p.id === r.participant_id)?.full_name}</b>, {new Date(r.created_at).toLocaleDateString("en-GB")}: {r.body}</p>)}
    <PrintButton /></div>;
}
