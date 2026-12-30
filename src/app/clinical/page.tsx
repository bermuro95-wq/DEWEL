export const dynamic = "force-dynamic";
import Notices from "@/components/notices";
import { requireRole } from "@/lib/auth";
import { assign, logout, setHealthStatus } from "../actions";
export default async function Clinical({ searchParams }: { searchParams: Promise<{ q?: string; s?: string }> }) {
  const { q = "", s = "" } = await searchParams;
  const { db, roles } = await requireRole("clinical_coordinator", "clinician", "nurse");
  const boss = roles.includes("clinical_coordinator");
  const { data, error } = await db.from("participants").select("id,full_name,dewel_id,health_status_history(id,status)").eq("status", "approved").is("archived_at", null).order("full_name").limit(100);
  if (error) throw error;
  const latest = (p: (typeof data)[number]) => [...p.health_status_history].sort((a, b) => b.id - a.id)[0]?.status ?? "pending";
  const shown = data.filter((p) => p.full_name.toLowerCase().includes(q.toLowerCase()) && (!s || latest(p) === s));
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Addis_Ababa" });
  const [upcoming, overdue, review, recent] = await Promise.all([
    db.from("appointments").select("id", { count: "exact", head: true }).gte("requested_for", new Date().toISOString()).in("status", ["requested", "confirmed"]),
    db.from("followups").select("id", { count: "exact", head: true }).lt("due_on", today).is("completed_at", null),
    db.from("followups").select("id", { count: "exact", head: true }).not("submitted_at", "is", null).is("completed_at", null),
    db.from("clinical_records").select("id,participant_id,body").eq("kind", "assessment").order("id", { ascending: false }).limit(5),
  ]);
  const { data: care } = boss ? await db.from("user_roles").select("user_id").in("role", ["clinician", "nurse"]) : { data: [] };
  const { data: staff } = boss ? await db.from("staff").select("user_id,full_name").in("user_id", (care ?? []).map((r) => r.user_id)) : { data: [] };
  return <div className="wrap py-10"><h1 className="text-2xl font-bold">{boss ? "Participants" : "Assigned participants"}</h1>
    <p className="my-3">Red: {data.filter((p) => latest(p) === "red").length}. Yellow: {data.filter((p) => latest(p) === "yellow").length}. Pending review: {data.filter((p) => latest(p) === "pending").length}. Upcoming appointments: {upcoming.count ?? "unavailable"}. Overdue follow-ups: {overdue.count ?? "unavailable"}.</p>
    <form className="my-3 flex flex-wrap gap-2"><input name="q" defaultValue={q} aria-label="Search by name" placeholder="Search by name" className="field !w-auto" />
      <select name="s" defaultValue={s} aria-label="Status filter" className="field !w-auto"><option value="">All statuses</option><option value="red">Red</option><option value="yellow">Yellow</option><option value="green">Green</option><option value="pending">Pending review</option></select><button className="btn">Filter</button></form>
    <p>Waiting for review: {review.count ?? "unavailable"}. <a href="/schedule" className="underline">Open follow-ups</a></p>
    <h2 className="mt-4 font-semibold">Recent assessments</h2>{!recent.data?.length && <p>None yet.</p>}
    {recent.data?.map((r) => <p key={r.id}><a className="underline" href={`/records?p=${r.participant_id}`}>{data.find((p) => p.id === r.participant_id)?.full_name ?? "Participant"}</a>: {r.body.slice(0, 80)}</p>)}
    <Notices />
    {!data.length && <p>No participants to show.</p>}
    {shown.map((p) => <section key={p.id} className="space-y-2 border-b py-4">
      <h2 className="font-semibold">{p.full_name} ({p.dewel_id}): {[...p.health_status_history].sort((a, b) => b.id - a.id)[0]?.status ?? "pending review"}</h2><a href={`/records?p=${p.id}`} className="underline">Records and referrals</a>
      {(boss || roles.includes("clinician")) && <form action={setHealthStatus} className="flex flex-wrap gap-2">
        <input type="hidden" name="id" value={p.id} />
        <select name="status" aria-label="Status" required defaultValue="" className="field !w-auto"><option value="" disabled>Status</option><option value="green">Green</option><option value="yellow">Yellow</option><option value="red">Red</option></select>
        <input name="explanation" aria-label="Explanation shown to participant" placeholder="Explanation shown to participant" required minLength={5} className="field !w-auto grow" />
        <button className="btn">Save status</button></form>}
      {boss && <form action={assign} className="flex gap-2"><input type="hidden" name="id" value={p.id} />
        <select name="clinician" aria-label="Staff member" required className="field !w-auto">{staff?.map((s) => <option key={s.user_id} value={s.user_id}>{s.full_name}</option>)}</select>
        <button className="underline">Assign</button></form>}
    </section>)}
    <a href="/schedule" className="mt-6 mr-4 block underline">Appointments and follow-ups</a><a href="/account" className="mr-4 block underline">Account settings</a><a href="/messages" className="mr-4 block underline">Staff messages</a><form action={logout}><button className="mt-6 underline">Log out</button></form></div>;
}
