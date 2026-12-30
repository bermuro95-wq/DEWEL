export const dynamic = "force-dynamic";
import PrintButton from "@/components/print-button";
import { requireRole } from "@/lib/auth";

const statuses = ["created", "attended", "not_attended", "completed"];
const label = (s: string) => s.replace("_", " ");
export default async function Referrals({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const { db } = await requireRole("clinical_coordinator", "clinician", "nurse");
  await db.rpc("log_report", { kind: "referral" });
  const { s = "" } = await searchParams;
  const [refs, people, staff] = await Promise.all([
    db.from("referrals").select("id,participant_id,facility,reason,status,outcome,created_at,referred_by").order("created_at", { ascending: false }),
    db.from("participants").select("id,full_name"),
    db.from("staff").select("user_id,full_name"),
  ]);
  if (refs.error || people.error) throw new Error("Could not load referrals");
  const names = new Map(people.data.map((p) => [p.id, p.full_name]));
  const shown = refs.data.filter((r) => !s || r.status === s);
  return <div className="wrap space-y-3 py-10"><h1 className="text-2xl font-bold">Referral report</h1>
    <p>Confidential. Generated {new Date().toLocaleDateString("en-GB", { timeZone: "Africa/Addis_Ababa" })}.</p>
    <p className="flex flex-wrap gap-3"><a href="/referrals" className="underline">All: {refs.data.length}</a>{statuses.map((k) => <a key={k} href={`?s=${k}`} className="underline">{label(k)}: {refs.data.filter((r) => r.status === k).length}</a>)}</p>
    <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr>{["Date", "Participant", "Facility", "Reason", "Status", "Outcome", "Referred by"].map((h) => <th key={h} className="border-b p-2">{h}</th>)}</tr></thead>
      <tbody>{shown.map((r) => <tr key={r.id} className="border-b">{[new Date(r.created_at).toLocaleDateString("en-GB"), names.get(r.participant_id), r.facility, r.reason, label(r.status), r.outcome ?? "", staff.data?.find((x) => x.user_id === r.referred_by)?.full_name ?? ""].map((v, i) => <td key={i} className="p-2">{v}</td>)}</tr>)}</tbody></table></div>
    {!shown.length && <p>No referrals to show.</p>}<PrintButton /></div>;
}
