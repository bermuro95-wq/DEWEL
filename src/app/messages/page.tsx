export const dynamic = "force-dynamic";
import { requireRole } from "@/lib/auth";
import { sendMessage } from "../content-actions";
export default async function Messages() {
  const { db, user } = await requireRole("dewel_admin", "clinical_coordinator", "clinician", "nurse", "programme_coordinator");
  const [staff, mail] = await Promise.all([db.from("staff").select("user_id,full_name").order("full_name"), db.from("staff_messages").select("id,sender,recipient,body,created_at").order("id", { ascending: false }).limit(50)]);
  if (staff.error || mail.error) throw new Error("Could not load");
  const name = (id: string) => staff.data.find((s) => s.user_id === id)?.full_name ?? "Staff member";
  return <div className="wrap max-w-md space-y-3 py-10"><h1 className="text-2xl font-bold">Staff messages</h1>
    <form action={sendMessage} className="space-y-2"><select name="recipient" aria-label="To" required className="field">{staff.data.filter((s) => s.user_id !== user.id).map((s) => <option key={s.user_id} value={s.user_id}>{s.full_name}</option>)}</select>
      <textarea name="body" aria-label="Message" required minLength={2} maxLength={2000} className="field" /><button className="btn">Send</button></form>
    {!mail.data.length && <p>No messages yet.</p>}
    {mail.data.map((m) => <p key={m.id} className="border-b py-2"><b>{name(m.sender)} to {name(m.recipient)}</b>, {new Date(m.created_at).toLocaleDateString("en-GB")}: {m.body}</p>)}</div>;
}
