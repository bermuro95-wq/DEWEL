import Questionnaire from "@/components/questionnaire";
export const dynamic = "force-dynamic";
import Notes from "@/components/followup-notes";
import Calendar from "@/components/calendar";
import Responsible from "@/components/responsible";
import { requireRole } from "@/lib/auth";
import { book, completeFollowup, planFollowup, reschedule, setAppointment, setDue } from "../scheduling";

export default async function Schedule() {
  const { db, roles } = await requireRole("participant", "clinical_coordinator", "clinician", "nurse");
  const staff = !roles.includes("participant");
  const [people, appts, ups] = await Promise.all([
    db.from("participants").select("id,full_name").eq("status", "approved"),
    db.from("appointments").select("id,participant_id,requested_for,reason,status").order("requested_for"),
    db.from("followups").select("id,participant_id,due_on,method,response,submitted_at,completed_at,responsible").order("due_on"),
  ]);
  if (people.error || appts.error || ups.error) throw new Error("Could not load");
  const names = new Map(people.data.map((p) => [p.id, p.full_name]));
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Addis_Ababa" });
  const who = <select name="participant" aria-label="Participant" required className="field">{people.data.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}</select>;
  const choices = staff ? ["confirmed", "completed", "cancelled"] : ["cancelled"];
  return <div className="wrap py-10">
    <a href={staff ? "/clinical" : "/portal"} className="underline">Back</a>
    <h1 className="mt-4 text-2xl font-bold">Appointments</h1>
    {!appts.data.length && <p>No appointments yet.</p>}
    {appts.data.map((a) => <form key={a.id} action={setAppointment} className="flex flex-wrap gap-3 border-b py-2">
      <input type="hidden" name="id" value={a.id} />
      <span className="grow">{names.get(a.participant_id)}: {new Date(a.requested_for).toLocaleString("en-GB", { timeZone: "Africa/Addis_Ababa" })}, {a.reason} ({a.status})</span>
      {["requested", "confirmed"].includes(a.status) && choices.map((s) => <button key={s} name="status" value={s} className="underline">Mark {s}</button>)}
    </form>)}
    {staff && <form action={reschedule} className="mt-3 max-w-md space-y-2">
      <select name="id" aria-label="Appointment to move" required className="field">{appts.data.filter((a) => ["requested", "confirmed"].includes(a.status)).map((a) => <option key={a.id} value={a.id}>{names.get(a.participant_id)}: {a.reason}</option>)}</select>
      <input type="datetime-local" name="when" aria-label="New date and time" required className="field" />
      <button className="btn">Reschedule</button></form>}
    <form action={book} className="mt-4 max-w-md space-y-2">{who}
      <input type="datetime-local" name="when" aria-label="Date and time" required className="field" />
      <input name="reason" aria-label="Reason" placeholder="Reason" required minLength={3} className="field" />
      <button className="btn">Request appointment</button></form>

    <Calendar staff={staff} />
    <h2 className="mt-8 text-xl font-bold">Follow-ups</h2>
    {!ups.data.length && <p>No follow-ups yet.</p>}
    {ups.data.map((u) => <div key={u.id} className="border-b py-2">
      <p>{names.get(u.participant_id)}: {u.method}, due {u.due_on ?? "date not set"} {u.completed_at ? "(completed)" : u.submitted_at ? "(answered, waiting for review)" : u.due_on && u.due_on < today ? "(overdue)" : ""}</p>
      {u.response && <p className="whitespace-pre-line">Answer: {u.response}</p>}
      {staff && <><Responsible id={u.id} current={u.responsible} /><Notes id={u.id} /></>}
      {!u.completed_at && staff && <form action={completeFollowup}><input type="hidden" name="id" value={u.id} /><button className="underline">Mark completed</button></form>}
      {!u.completed_at && !u.submitted_at && !staff && <Questionnaire id={u.id} />}
    </div>)}
    {staff && ups.data.some((u) => !u.due_on && !u.completed_at) && <form action={setDue} className="mt-3 max-w-md space-y-2">
      <select name="id" aria-label="Task without a date" className="field">{ups.data.filter((u) => !u.due_on && !u.completed_at).map((u) => <option key={u.id} value={u.id}>{names.get(u.participant_id)}</option>)}</select>
      <input type="date" name="due" aria-label="Due date" required className="field" />
      <select name="method" aria-label="Method" className="field"><option value="phone">Phone call</option><option value="visit">In person</option><option value="online">Online</option></select>
      <button className="btn">Set date</button></form>}
    {staff && <form action={planFollowup} className="mt-4 max-w-md space-y-2">{who}
      <input type="date" name="due" aria-label="Due date" required className="field" />
      <select name="method" aria-label="Method" className="field"><option value="online">Online</option><option value="phone">Phone call</option><option value="visit">In person</option></select>
      <button className="btn">Add follow-up</button></form>}
  </div>;
}
