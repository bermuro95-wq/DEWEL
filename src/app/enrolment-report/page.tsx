export const dynamic = "force-dynamic";
import PrintButton from "@/components/print-button";
import { requireRole } from "@/lib/auth";
export default async function Enrolment() {
  const { db } = await requireRole("dewel_admin", "programme_coordinator");
  await db.rpc("log_report", { kind: "enrolment" });
  const { data, error } = await db.rpc("enrolment_breakdown");
  if (error) throw new Error("Could not load report");
  const rows = data as { grp: string; name: string; value: number }[];
  const max = Math.max(1, ...rows.map((r) => r.value));
  return <div className="wrap max-w-md space-y-3 py-10"><h1 className="text-2xl font-bold">Enrolment report</h1>
    <p>Generated {new Date().toLocaleDateString("en-GB")}. Small groups may identify people, so share with care.</p>
    {[...new Set(rows.map((r) => r.grp))].map((g) => <section key={g}><h2 className="font-semibold">{g}</h2>{rows.filter((r) => r.grp === g).map((r) =>
      <div key={r.name}><p>{r.name}: {r.value}</p><div className="h-2 bg-accent" style={{ width: `${(100 * r.value) / max}%`, printColorAdjust: "exact" }} /></div>)}</section>)}
    <PrintButton /></div>;
}
