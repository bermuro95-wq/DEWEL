import { createClient } from "@/lib/supabase/server";
export default async function Insights({ rows }: { rows: { metric: string; value: number }[] }) {
  const v = (m: string) => rows.find((r) => r.metric === m)?.value ?? 0;
  const rate = (a: string, b: string) => (v(b) ? `${Math.round((100 * v(a)) / v(b))}%` : "no data");
  const { data, error } = await (await createClient()).rpc("status_trend");
  if (error) throw new Error("Could not load trend");
  return <><h2 className="font-semibold">Completion rates for this period</h2>
    <p>Follow-ups: {rate("Follow-ups due and completed", "Follow-ups due")}. Appointments: {rate("Appointments completed", "Appointments")}. Referrals: {rate("Referrals made and completed", "Referrals made")}.</p>
    <h2 className="font-semibold">Status assignments by month</h2>{!data?.length && <p>None yet.</p>}
    {(data as { month: string; status: string; value: number }[] | null)?.map((r) => <p key={r.month + r.status}>{r.month}, {r.status}: {r.value}</p>)}</>;
}
