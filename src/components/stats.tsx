import { createClient } from "@/lib/supabase/server";
export default async function Stats() {
  const { data, error } = await (await createClient()).rpc("programme_stats");
  if (error) throw new Error("Could not load statistics");
  const rows = data as { metric: string; value: number }[];
  const bars = rows.filter((r) => ["Green", "Yellow", "Red"].includes(r.metric));
  const max = Math.max(1, ...bars.map((r) => r.value));
  const colors: Record<string, string> = { Green: "#15803d", Yellow: "#ca8a04", Red: "#b91c1c" };
  return <><h2 className="mt-4 font-semibold">Current health status</h2>{bars.map((r) => <div key={r.metric} className="flex items-center gap-2"><span className="w-28">{r.metric}: {r.value}</span><div className="grow"><div className="h-3" style={{ width: `${(100 * r.value) / max}%`, background: colors[r.metric], printColorAdjust: "exact" }} /></div></div>)}<dl className="my-4 grid grid-cols-2 gap-3 md:grid-cols-5">{(data as { metric: string; value: number }[]).map((s) =>
    <div key={s.metric} className="rounded-md border bg-white p-3"><dt className="text-sm">{s.metric}</dt><dd className="text-2xl font-bold">{s.value}</dd></div>)}</dl></>;
}
