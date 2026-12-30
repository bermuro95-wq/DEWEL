export const dynamic = "force-dynamic";
import PrintButton from "@/components/print-button";
import Stats from "@/components/stats";
import Insights from "@/components/report-insights";
import { requireRole } from "@/lib/auth";

export default async function Report({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const { db } = await requireRole("dewel_admin", "programme_coordinator");
  await db.rpc("log_report", { kind: "programme" });
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Addis_Ababa" });
  const year = today.slice(0, 4), month = today.slice(0, 7);
  const quarter = String(Math.floor((Number(today.slice(5, 7)) - 1) / 3) * 3 + 1).padStart(2, "0");
  const sp = await searchParams;
  const valid = (v?: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);
  const from = valid(sp.from) ?? `${month}-01`, to = valid(sp.to) ?? today;
  const [period, trend] = await Promise.all([db.rpc("period_stats", { d1: from, d2: to }), db.rpc("enrolment_trend")]);
  if (period.error || trend.error) throw new Error("Could not load report");
  return <div className="wrap space-y-3 py-10"><h1 className="text-2xl font-bold">DEWEL programme report</h1>
    <p>Period {from} to {to}. Generated {today}. Aggregated figures only.</p>
    <p className="flex gap-4 print:hidden">{[["This month", `${month}-01`], ["This quarter", `${year}-${quarter}-01`], ["This year", `${year}-01-01`]].map(([l, d]) => <a key={l} className="underline" href={`?from=${d}&to=${today}`}>{l}</a>)}</p>
    <form className="flex flex-wrap gap-2 print:hidden"><input type="date" name="from" aria-label="From" defaultValue={from} className="field !w-auto" /><input type="date" name="to" aria-label="To" defaultValue={to} className="field !w-auto" /><button className="btn">Show</button></form>
    <table className="w-full max-w-md text-left"><tbody>{(period.data as { metric: string; value: number }[]).map((r) => <tr key={r.metric} className="border-b"><th className="py-1 font-normal">{r.metric}</th><td>{r.value}</td></tr>)}</tbody></table>
    <Insights rows={period.data as { metric: string; value: number }[]} />
    <h2 className="font-semibold">Enrolment by month</h2>{(trend.data as { month: string; value: number }[]).map((r) => <p key={r.month}>{r.month}: {r.value}</p>)}
    <PrintButton /> <a className="ml-3 underline print:hidden" href={`/report/export?from=${from}&to=${to}`}>Download CSV</a>
    <h2 className="font-semibold">All records to date</h2><Stats /></div>;
}
