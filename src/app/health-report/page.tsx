export const dynamic = "force-dynamic";
import PrintButton from "@/components/print-button";
import { requireRole } from "@/lib/auth";

export default async function HealthReport({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const { db, roles, user } = await requireRole("participant", "clinical_coordinator", "clinician");
  await db.rpc("log_report", { kind: "participant-health" });
  const { p = "" } = await searchParams;
  const q = db.from("participants").select("id,full_name,dewel_id,date_of_birth");
  const { data: person } = await (roles.includes("participant") ? q.eq("user_id", user.id) : q.eq("id", p)).maybeSingle();
  if (!person) return <p className="wrap py-10">No report available.</p>;
  const [status, records, refs] = await Promise.all([
    db.from("health_status_history").select("status,explanation,created_at").eq("participant_id", person.id).order("id", { ascending: false }).limit(1),
    // only entries approved for the participant, even when staff print the report
    db.from("clinical_records").select("id,kind,body,created_at,corrects").eq("participant_id", person.id).eq("visibility", "participant").order("id"),
    db.from("referrals").select("id,facility,reason,status").eq("participant_id", person.id),
  ]);
  if (status.error || records.error || refs.error) throw new Error("Could not load report");
  const day = (d: string) => new Date(d).toLocaleDateString("en-GB", { timeZone: "Africa/Addis_Ababa" });
  const current = records.data.filter((r) => !records.data.some((x) => x.corrects === r.id));
  const s = status.data[0];
  return <div className="wrap space-y-3 py-10"><h1 className="text-2xl font-bold">DEWEL health report</h1>
    <p>{person.full_name}, DEWEL ID {person.dewel_id ?? "not yet issued"}, born {day(person.date_of_birth)}. Generated {day(new Date().toISOString())}. Confidential.</p>
    <h2 className="font-semibold">Health status</h2><p>{s ? `${s.status.toUpperCase()} (${day(s.created_at)}): ${s.explanation}` : "Pending review."}</p>
    <h2 className="font-semibold">Approved records</h2>{!current.length && <p>None.</p>}{current.map((r) => <p key={r.id}>{day(r.created_at)}, {r.kind.replace("_", " ")}: {r.body}</p>)}
    <h2 className="font-semibold">Referrals</h2>{!refs.data.length && <p>None.</p>}{refs.data.map((r) => <p key={r.id}>{r.facility}: {r.reason} ({r.status.replace("_", " ")})</p>)}
    <PrintButton /></div>;
}
