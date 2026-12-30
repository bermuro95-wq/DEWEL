export const dynamic = "force-dynamic";
import PrintButton from "@/components/print-button";
import { requireRole } from "@/lib/auth";
export default async function Performance() {
  const { db } = await requireRole("dewel_admin", "programme_coordinator");
  await db.rpc("log_report", { kind: "referral-performance" });
  const { data, error } = await db.rpc("referral_performance");
  if (error) throw new Error("Could not load report");
  const rows = data as { facility: string; total: number; attended: number; not_attended: number; completed: number }[];
  return <div className="wrap space-y-3 py-10"><h1 className="text-2xl font-bold">Referral performance by facility</h1><p>All records to date. Small numbers may identify people, so share with care.</p>
    {!rows.length ? <p>No referrals yet.</p> : <div className="overflow-x-auto"><table className="w-full text-left"><thead><tr>{["Facility", "Total", "Attended", "Not attended", "Completed"].map((h) => <th key={h} className="border-b p-2">{h}</th>)}</tr></thead>
      <tbody>{rows.map((r) => <tr key={r.facility} className="border-b">{[r.facility, r.total, r.attended, r.not_attended, r.completed].map((v, i) => <td key={i} className="p-2">{v}</td>)}</tr>)}</tbody></table></div>}
    <PrintButton /></div>;
}
