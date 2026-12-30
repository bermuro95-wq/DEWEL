export const dynamic = "force-dynamic";
import { getT } from "@/i18n";
import Upcoming from "@/components/upcoming";
import PersonFields from "@/components/person-fields";
import { resubmit } from "../registration-actions";
import { requireRole } from "@/lib/auth";
import Notices from "@/components/notices";
import { logout } from "../actions";
export default async function Portal() {
  const tr = await getT();
  const { db, user } = await requireRole("participant");
  const { data: p, error } = await db.from("participants").select("id,full_name,dewel_id,status,review_note,date_of_birth,gender").eq("user_id", user.id).single();
  if (error) throw error;
  const { data: history, error: e } = await db.from("health_status_history").select("id,status,explanation,created_at").eq("participant_id", p.id).order("id", { ascending: false });
  if (e) throw e;
  return <div className="wrap py-10 sm:py-12">
    <div className="card mb-6">
    <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">Participant portal</p>
    <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Welcome, {p.full_name}</h1>
    <p>DEWEL ID: {p.dewel_id ?? "issued after approval"}. Registration: {p.status}.</p>
    {p.status === "correction_requested" && <form action={resubmit} className="my-4 max-w-md space-y-2"><p role="alert">Correction requested: {p.review_note}</p><PersonFields name={p.full_name} dob={p.date_of_birth} gender={p.gender ?? ""} /><button className="btn">Send corrections</button></form>}
    <h2 className="mt-6 font-semibold">{tr("Health status")}</h2>
    {history.length ? <ul>{history.map((h, i) => <li key={h.id} className="mt-2">{i === 0 ? "Current: " : "Earlier: "}<b className="capitalize">{h.status}</b>, {new Date(h.created_at).toLocaleDateString("en-GB")}. {h.explanation}</li>)}</ul> : <p>Pending review.</p>}
    <Upcoming />
    <Notices /><a href="/records" className="mt-6 block underline">My records and referrals</a><a href="/schedule" className="mt-6 mr-4 block underline">Appointments and follow-ups</a><a href="/account" className="mr-4 block underline">Account settings</a><a href="/profile" className="mr-4 block underline">My profile</a><form action={logout}><button type="submit" className="btn-ghost mt-6">{tr("Log out")}</button></form>
    </div>
    </div>;
}
