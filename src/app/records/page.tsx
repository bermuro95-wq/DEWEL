export const dynamic = "force-dynamic";
import Timeline from "@/components/timeline";
import { shareMeasurement } from "../admin-actions";
import { markError } from "../registration-actions";
import { setReferralAppointment } from "../question-actions";
import { requireRole } from "@/lib/auth";
import FacilityList from "@/components/facility-list";
import { addMeasurement, addRecord, correctRecord, addReferral, saveOutcome, updateReferral } from "../clinical-actions";
import Documents from "./documents";

const measures = [["systolic","Systolic BP"],["diastolic","Diastolic BP"],["glucose_mg_dl","Glucose (mg/dL)"],["height_cm","Height (cm)"],["weight_kg","Weight (kg)"]];
const label = (s: string) => s.replaceAll("_", " ");

export default async function Records({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const { db, roles, user } = await requireRole("participant", "clinical_coordinator", "clinician", "nurse");
  const { p = "" } = await searchParams;
  const staff = !roles.includes("participant");
  const doctor = roles.includes("clinician"), writer = doctor || roles.includes("nurse");
  const q = db.from("participants").select("id,full_name,phone,emergency_name,emergency_phone");
  const { data: person } = await (staff ? q.eq("id", p) : q.eq("user_id", user.id)).maybeSingle();
  if (!person) return <p className="wrap py-10">No record available.</p>;
  const [records, values, refs] = await Promise.all([
    db.from("clinical_records").select("id,kind,visibility,body,created_at,corrects").eq("participant_id", person.id).order("id", { ascending: false }),
    db.from("measurements").select("*").eq("participant_id", person.id).order("id", { ascending: false }),
    db.from("referrals").select("id,facility,reason,status,outcome,appointment_at").eq("participant_id", person.id).order("created_at", { ascending: false }),
  ]);
  if (records.error || values.error || refs.error) throw new Error("Could not load");
  if (staff) await db.rpc("log_view", { p: person.id });
  const hidden = <input type="hidden" name="id" value={person.id} />;
  const day = (d: string) => new Date(d).toLocaleDateString("en-GB");
  const kinds = ["history","surgery","allergy","medication","family_history","screening","wellbeing","assessment", ...(doctor ? ["note"] : [])];
  return <div className="wrap space-y-3 py-10">
    <a href={staff ? "/clinical" : "/portal"} className="underline">Back</a>
    <h1 className="text-2xl font-bold">Records: {person.full_name}</h1>
    {staff && <p>Phone: {person.phone}. Emergency contact: {person.emergency_name || "not given"} {person.emergency_phone}</p>}
    <a href={staff ? `/health-report?p=${person.id}` : "/health-report"} className="underline">Printable health report</a>
    {!records.data.length && <p>No records to show.</p>}
    {records.data.map((r) => <p key={r.id} className="border-b py-2"><b>{label(r.kind)}</b>, {day(r.created_at)}{staff && ` (${r.visibility})`}: {r.body}{r.corrects && " (correction)"}{records.data.some((x) => x.corrects === r.id) && " (replaced by a correction)"}</p>)}
    {doctor && records.data.length > 0 && <form action={correctRecord} className="max-w-md space-y-2">{hidden}
      <select name="corrects" aria-label="Entry to correct" className="field">{records.data.map((r) => <option key={r.id} value={r.id}>{label(r.kind)}: {r.body.slice(0, 40)}</option>)}</select>
      <textarea name="body" aria-label="Corrected text" placeholder="Corrected text" required minLength={3} className="field" />
      <button className="underline">Save correction</button></form>}
    {writer && <form action={addRecord} className="max-w-md space-y-2">{hidden}
      <select name="kind" aria-label="Type" className="field">{kinds.map((k) => <option key={k} value={k}>{label(k)}</option>)}</select>
      <select name="visibility" aria-label="Who can see it" className="field"><option value="team">Care team</option>{doctor && <><option value="internal">Clinicians only</option><option value="participant">Participant can see</option></>}</select>
      <textarea name="body" aria-label="Details" placeholder="Details" required minLength={3} className="field" />
      <button className="btn">Save record</button></form>}
    {(staff || values.data.length > 0) && <><h2 className="pt-4 text-xl font-bold">Measurements</h2>
      {values.data.map((m) => <p key={m.id}>{day(m.created_at)}: {[...measures, ["bmi","BMI"]].filter(([k]) => m[k] != null).map(([k,l]) => `${l} ${m[k]}`).join(", ")}{m.error_note && ` (entered in error: ${m.error_note})`}</p>)}
      {doctor && values.data.some((m) => !m.shared && !m.error_note) && <form action={shareMeasurement} className="flex gap-2"><select name="id" aria-label="Measurement to share" className="field !w-auto">{values.data.filter((m) => !m.shared && !m.error_note).map((m) => <option key={m.id} value={m.id}>{new Date(m.created_at).toLocaleString("en-GB")}</option>)}</select><button className="underline">Show to participant</button></form>}
      {doctor && values.data.some((m) => !m.error_note) && <form action={markError} className="max-w-md space-y-2"><select name="measurement" aria-label="Wrong measurement" className="field">{values.data.filter((m) => !m.error_note).map((m) => <option key={m.id} value={m.id}>{new Date(m.created_at).toLocaleString("en-GB")}</option>)}</select><input name="why" aria-label="What is wrong" placeholder="What is wrong" required minLength={3} className="field" /><button className="underline">Mark as wrong</button></form>}
      {writer && <form action={addMeasurement} className="max-w-md space-y-2">{hidden}
        {measures.map(([n,l]) => <input key={n} name={n} type="number" step="any" min="0" aria-label={l} placeholder={l} className="field" />)}
        <button className="btn">Save measurements</button></form>}</>}
    <Documents person={person.id} />
    <Timeline person={person.id} />
    <h2 className="pt-4 text-xl font-bold">Referrals</h2>
    {!refs.data.length && <p>No referrals.</p>}
    {refs.data.map((r) => <form key={r.id} action={updateReferral} className="flex flex-wrap gap-3 border-b py-2">
      <input type="hidden" name="id" value={r.id} /><span className="grow">{r.facility}: {r.reason} ({label(r.status)}){r.outcome && ` Outcome: ${r.outcome}`}{r.appointment_at && ` Appointment: ${new Date(r.appointment_at).toLocaleString("en-GB", { timeZone: "Africa/Addis_Ababa" })}`}</span>
      {(doctor || roles.includes("clinical_coordinator")) && ["attended","not_attended","completed"].map((s) => <button key={s} name="status" value={s} className="underline">{label(s)}</button>)}
    </form>)}
    {(doctor || roles.includes("clinical_coordinator")) && refs.data.length > 0 && <form action={saveOutcome} className="max-w-md space-y-2">{hidden}
      <select name="referral" aria-label="Referral" className="field">{refs.data.map((r) => <option key={r.id} value={r.id}>{r.facility}: {r.reason}</option>)}</select>
      <input name="outcome" aria-label="Outcome" placeholder="Outcome (participant can see this)" required minLength={3} className="field" />
      <button className="btn">Save outcome</button></form>}
    {(doctor || roles.includes("clinical_coordinator")) && refs.data.length > 0 && <form action={setReferralAppointment} className="max-w-md space-y-2">
      <select name="referral" aria-label="Referral" className="field">{refs.data.map((r) => <option key={r.id} value={r.id}>{r.facility}: {r.reason}</option>)}</select>
      <input type="datetime-local" name="when" aria-label="Appointment at facility" required className="field" /><button className="btn">Save referral appointment</button></form>}
    {doctor && <form action={addReferral} className="max-w-md space-y-2">{hidden}
      <FacilityList /><input list="facilities" name="facility" aria-label="Facility" placeholder="Facility" required minLength={3} className="field" />
      <input name="reason" aria-label="Reason" placeholder="Reason" required minLength={3} className="field" />
      <button className="btn">Create referral</button></form>}
  </div>;
}
