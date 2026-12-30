export const dynamic = "force-dynamic";
import { Signup } from "@/components/admin-controls";
import Retention from "@/components/retention";
import StaffRequests from "@/components/staff-requests";
import { requireRole } from "@/lib/auth";
import { logout } from "../actions";
import { setStaffRole } from "../staff-actions";
export default async function System({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { db } = await requireRole("super_admin");
  const { m } = await searchParams;
  const [staff, roles, logs] = await Promise.all([db.from("staff").select("user_id,full_name").order("full_name"), db.from("user_roles").select("user_id,role"),
    db.from("audit_logs").select("id,action,created_at").order("id", { ascending: false }).limit(20)]);
  if (staff.error || roles.error || logs.error) throw new Error("Could not load");
  return <div className="wrap space-y-3 py-10"><h1 className="text-2xl font-bold">Staff accounts</h1>
    <p role="status">{m === "saved" ? "Saved." : m === "failed" ? "Not saved. The user must already exist, and cannot be you or a participant." : ""}</p>
    {staff.data.map((s) => <p key={s.user_id}>{s.full_name}: {roles.data.filter((r) => r.user_id === s.user_id).map((r) => r.role).join(", ") || "no role"}</p>)}
    <form action={setStaffRole} className="max-w-md space-y-2"><input name="email" type="email" aria-label="Email" placeholder="Email" required className="field" />
      <input name="name" aria-label="Full name" placeholder="Full name" required className="field" />
      <select name="role" aria-label="Role" className="field">{["dewel_admin","clinical_coordinator","clinician","nurse","programme_coordinator"].map((r) => <option key={r}>{r}</option>)}</select>
      <select name="active" aria-label="Action" className="field"><option value="yes">Give role</option><option value="no">Remove role</option></select>
      <button className="btn">Save</button></form>
    <StaffRequests />
    <h2 className="text-xl font-bold">Recent activity</h2>{logs.data.map((l) => <p key={l.id}>{new Date(l.created_at).toLocaleString("en-GB")}: {l.action}</p>)}
    <Signup />
    <Retention />
    <a href="/account" className="block underline">Account settings</a><form action={logout}><button className="underline">Log out</button></form></div>;
}
