export const dynamic = "force-dynamic";
import { setArchived } from "../staff-admin-actions";
import { requireRole } from "@/lib/auth";
import Stats from "@/components/stats";
import { logout, review } from "../actions";
export default async function Admin({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const { q = "", page = "1" } = await searchParams;
  const n = Math.max(1, parseInt(page) || 1);
  const { db } = await requireRole("dewel_admin");
  const { data, error } = await db.from("participants").select("id,full_name,phone,status,dewel_id,user_id,archived_at").ilike("full_name", `%${q}%`).order("created_at", { ascending: false }).range((n - 1) * 20, n * 20 - 1);
  if (error) throw error;
  return <div className="wrap py-10"><h1 className="text-2xl font-bold">Registrations</h1><a href="/admin/register" className="btn">Register a participant</a><Stats /><form className="my-3 flex gap-2"><input name="q" defaultValue={q} aria-label="Search by name" placeholder="Search by name" className="field !w-auto" /><button className="btn">Search</button></form>
    {!data.length && <p>No registrations found.</p>}
    {data.map((p) => <form key={p.id} action={review} className="flex flex-wrap items-center gap-3 border-b py-3">
      <input type="hidden" name="id" value={p.id} />
      <span className="grow">{p.full_name}, {p.phone}. {p.status} {p.dewel_id} {p.archived_at && "(archived)"}</span>
      {p.user_id && <a className="underline" href={`/admin/identity?u=${p.user_id}`}>Files</a>}
      <input name="note" aria-label="Correction note" placeholder="Correction note" maxLength={500} className="field !w-auto" />
      {[["correction_requested","Request correction"],["approved","Approve"],["rejected","Reject"],["suspended","Suspend"]].map(([v,l]) => <button key={v} name="status" value={v} className="underline">{l}</button>)}
    <input type="hidden" name="archive" value={p.archived_at ? "no" : "yes"} /><button formAction={setArchived} className="underline">{p.archived_at ? "Restore" : "Archive"}</button>
    </form>)}
    <p className="my-3 flex gap-4">{n > 1 && <a className="underline" href={`?q=${encodeURIComponent(q)}&page=${n - 1}`}>Previous</a>}{data.length === 20 && <a className="underline" href={`?q=${encodeURIComponent(q)}&page=${n + 1}`}>Next</a>}</p><a href="/account" className="mr-4 block underline">Account settings</a><a href="/admin/inbox" className="mr-4 block underline">Announcements and messages</a><a href="/report" className="mr-4 block underline">Programme report</a><a href="/messages" className="mr-4 block underline">Staff messages</a><a href="/admin/content" className="mr-4 block underline">Website content and facilities</a><form action={logout}><button className="mt-6 underline">Log out</button></form></div>;
}
