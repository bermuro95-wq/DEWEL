import { createClient } from "@/lib/supabase/server";
import { assignAppointment } from "@/app/daily-actions";
const zone = { timeZone: "Africa/Addis_Ababa" };
const day = (d: string) => new Date(d).toLocaleDateString("en-GB", { ...zone, weekday: "long", day: "numeric", month: "long" });
const time = (d: string) => new Date(d).toLocaleTimeString("en-GB", { ...zone, hour: "2-digit", minute: "2-digit" });

export default async function Calendar({ staff }: { staff: boolean }) {
  const db = await createClient();
  const [a, s, f, care] = await Promise.all([
    db.from("appointments").select("id,requested_for,reason,status,clinician_id,facility_id").in("status", ["requested", "confirmed"]).gte("requested_for", new Date(Date.now() - 86400000).toISOString()).order("requested_for"),
    db.from("staff").select("user_id,full_name"),
    db.from("facilities").select("id,name"),
    db.rpc("care_staff"),
  ]);
  if (a.error || s.error || f.error) throw new Error("Could not load calendar");
  return <><h2 className="mt-8 text-xl font-bold">Calendar</h2>{!a.data.length && <p>Nothing upcoming.</p>}
    {[...new Set(a.data.map((x) => day(x.requested_for)))].map((d) => <div key={d}><h3 className="mt-2 font-semibold">{d}</h3>
      {a.data.filter((x) => day(x.requested_for) === d).map((x) => <p key={x.id}>{time(x.requested_for)} {x.reason} ({x.status}). {s.data.find((y) => y.user_id === x.clinician_id)?.full_name ?? "No clinician yet"}, {f.data.find((y) => y.id === x.facility_id)?.name ?? "no facility yet"}</p>)}</div>)}
    {staff && a.data.length > 0 && <form action={assignAppointment} className="mt-3 max-w-md space-y-2">
      <select name="id" aria-label="Appointment" className="field">{a.data.map((x) => <option key={x.id} value={x.id}>{day(x.requested_for)} {time(x.requested_for)}: {x.reason}</option>)}</select>
      <select name="clinician" aria-label="Clinician" className="field">{((care.data ?? []) as { user_id: string; full_name: string }[]).map((y) => <option key={y.user_id} value={y.user_id}>{y.full_name}</option>)}</select>
      <select name="facility" aria-label="Facility" className="field"><option value="">No facility</option>{f.data.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}</select>
      <button className="btn">Assign</button></form>}</>;
}
