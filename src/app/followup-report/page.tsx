export const dynamic = "force-dynamic";
import PrintButton from "@/components/print-button";
import { requireRole } from "@/lib/auth";

const states = ["overdue", "waiting for review", "date not set", "scheduled", "completed"];
export default async function FollowupReport({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const { db } = await requireRole("clinical_coordinator", "clinician", "nurse");
  await db.rpc("log_report", { kind: "follow-up" });
  const { s = "" } = await searchParams;
  const [ups, people, staff] = await Promise.all([
    db.from("followups").select("id,participant_id,due_on,method,submitted_at,completed_at,responsible").order("due_on"),
    db.from("participants").select("id,full_name"),
    db.from("staff").select("user_id,full_name"),
  ]);
  if (ups.error || people.error || staff.error) throw new Error("Could not load report");
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Addis_Ababa" });
  const rows = ups.data.map((u) => ({ ...u, state: u.completed_at ? "completed" : u.submitted_at ? "waiting for review" : !u.due_on ? "date not set" : u.due_on < today ? "overdue" : "scheduled" }));
  const shown = rows.filter((r) => !s || r.state === s);
  return <div className="wrap space-y-3 py-10"><h1 className="text-2xl font-bold">Follow-up report</h1>
    <p>Confidential. Generated {today}. Completed: {rows.filter((r) => r.state === "completed").length} of {rows.length}.</p>
    <p className="flex flex-wrap gap-3 print:hidden"><a href="/followup-report" className="underline">All: {rows.length}</a>{states.map((k) => <a key={k} href={`?s=${encodeURIComponent(k)}`} className="underline">{k}: {rows.filter((r) => r.state === k).length}</a>)}</p>
    <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr>{["Participant", "Due", "Method", "Responsible", "State", "Answered"].map((h) => <th key={h} className="border-b p-2">{h}</th>)}</tr></thead>
      <tbody>{shown.map((r) => <tr key={r.id} className="border-b">{[people.data.find((p) => p.id === r.participant_id)?.full_name, r.due_on ?? "not set", r.method ?? "not set", staff.data.find((x) => x.user_id === r.responsible)?.full_name ?? "not assigned", r.state, r.submitted_at ? new Date(r.submitted_at).toLocaleDateString("en-GB") : ""].map((v, i) => <td key={i} className="p-2">{v}</td>)}</tr>)}</tbody></table></div>
    {!shown.length && <p>No follow-ups to show.</p>}<PrintButton /></div>;
}
