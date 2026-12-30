export const dynamic = "force-dynamic";
import AnnouncementList from "@/components/announcement-list";
import { reviewWithdrawal } from "../../admin-actions";
import { requireRole } from "@/lib/auth";
import { publish } from "../../public-actions";
export default async function Inbox() {
  const { db } = await requireRole("dewel_admin");
  const [mail, out] = await Promise.all([
    db.from("contact_messages").select("*").order("id", { ascending: false }).limit(50),
    db.from("withdrawal_requests").select("id,reason,reviewed_at,participants(full_name)").order("id", { ascending: false }),
  ]);
  const people = await db.from("participants").select("user_id,full_name").not("user_id", "is", null).eq("status", "approved").order("full_name");
  if (mail.error || out.error) throw new Error("Could not load");
  return <div className="wrap space-y-3 py-10"><a href="/admin" className="underline">Back</a>
    <h1 className="text-2xl font-bold">New announcement</h1>
    <form action={publish} className="max-w-md space-y-2"><input name="title" aria-label="Title" placeholder="Title" required minLength={3} className="field" /><textarea name="body" aria-label="Text" placeholder="Text" required minLength={3} className="field" /><select name="audience" aria-label="Audience" className="field"><option value="all">Everyone</option><option value="participants">Participants</option><option value="staff">Staff</option></select><select name="recipient" aria-label="One person" className="field"><option value="">No single person</option>{people.data?.map((p) => <option key={p.user_id} value={p.user_id}>{p.full_name}</option>)}</select><button className="btn">Publish</button></form>
    <AnnouncementList />
    <h2 className="text-xl font-bold">Withdrawal requests</h2>{!out.data.length && <p>None.</p>}
    {out.data.map((w) => <div key={w.id}>{[w.participants].flat()[0]?.full_name}: {w.reason || "no reason given"} {w.reviewed_at ? "(reviewed)" : <form action={reviewWithdrawal} className="inline"><input type="hidden" name="id" value={w.id} /><button className="underline">Mark reviewed</button></form>}</div>)}
    <h2 className="text-xl font-bold">Contact messages</h2>{!mail.data.length && <p>None.</p>}
    {mail.data.map((c) => <p key={c.id} className="border-b py-2"><b>{c.subject}</b>, {c.name} ({c.email} {c.phone}): {c.message}</p>)}</div>;
}
