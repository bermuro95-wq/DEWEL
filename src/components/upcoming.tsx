import { getT } from "@/i18n";
import { createClient } from "@/lib/supabase/server";
export default async function Upcoming() {
  const tr = await getT();
  const db = await createClient();
  const [a, f] = await Promise.all([
    db.from("appointments").select("requested_for,reason,status").in("status", ["requested", "confirmed"]).gte("requested_for", new Date().toISOString()).order("requested_for").limit(1),
    db.from("followups").select("due_on,method").is("completed_at", null).order("due_on").limit(1),
  ]);
  if (a.error || f.error) throw new Error("Could not load your dates");
  const next = a.data[0], follow = f.data[0];
  return <><h2 className="mt-6 font-semibold">{tr("Coming up")}</h2>
    <p>Appointment: {next ? `${new Date(next.requested_for).toLocaleString("en-GB", { timeZone: "Africa/Addis_Ababa" })}, ${next.reason} (${next.status})` : "none booked"}</p>
    <p>Follow-up: {follow ? follow.due_on ?? "date not set yet" : "none planned"}</p></>;
}
