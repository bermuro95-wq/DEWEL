import { requireRole } from "@/lib/auth";
export async function GET(request: Request) {
  const { db } = await requireRole("dewel_admin", "programme_coordinator");
  const p = new URL(request.url).searchParams;
  const { data, error } = await db.rpc("period_stats", { d1: p.get("from"), d2: p.get("to") });
  if (error) return new Response("Export failed", { status: 400 });
  const csv = ["Measure,Value", ...(data as { metric: string; value: number }[]).map((r) => `${r.metric},${r.value}`)].join("\n");
  return new Response(csv, { headers: { "Content-Type": "text/csv", "Content-Disposition": 'attachment; filename="dewel-report.csv"' } });
}
