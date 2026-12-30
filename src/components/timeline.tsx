import { createClient } from "@/lib/supabase/server";
export default async function Timeline({ person }: { person: string }) {
  const db = await createClient();
  const [s, r, m, f, staff] = await Promise.all([
    db.from("health_status_history").select("created_at,status,set_by").eq("participant_id", person),
    db.from("clinical_records").select("created_at,kind,author").eq("participant_id", person),
    db.from("measurements").select("created_at,author").eq("participant_id", person),
    db.from("referrals").select("created_at,facility,referred_by").eq("participant_id", person),
    db.from("staff").select("user_id,full_name"),
  ]);
  const by = (id: string) => staff.data?.find((x) => x.user_id === id)?.full_name ?? "Care team";
  const events: string[][] = [...(s.data ?? []).map((x) => [x.created_at, `Status: ${x.status}`, by(x.set_by)]), ...(r.data ?? []).map((x) => [x.created_at, `Record: ${x.kind.replace("_", " ")}`, by(x.author)]),
    ...(m.data ?? []).map((x) => [x.created_at, "Measurements", by(x.author)]), ...(f.data ?? []).map((x) => [x.created_at, `Referral: ${x.facility}`, by(x.referred_by)])].sort((a, b) => b[0].localeCompare(a[0]));
  return <details><summary className="font-semibold">Medical history timeline</summary>{events.map(([d, t, who], i) => <p key={i}>{new Date(d).toLocaleString("en-GB", { timeZone: "Africa/Addis_Ababa" })}: {t} ({who})</p>)}</details>;
}
