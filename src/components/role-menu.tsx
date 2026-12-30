import { getT } from "@/i18n";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
const care = [["/reviews","Reviews"],["/clinical","Participants"],["/schedule","Appointments"],["/referrals","Referrals"],["/followup-report","Follow-up report"],["/screening-report","Screening report"],["/messages","Messages"]];
const menus: Record<string, string[][]> = {
  participant: [["/portal","Dashboard"],["/reviews","Status review"],["/records","Records"],["/health-report","Health report"],["/schedule","Appointments"],["/profile","Profile"]],
  dewel_admin: [["/admin","Registrations"],["/admin/edit","Edit"],["/admin/staff","Staff"],["/performance","Referral performance"],["/enrolment-report","Enrolment"],["/admin/content","Content"],["/admin/inbox","Inbox"],["/report","Report"],["/messages","Messages"]],
  clinical_coordinator: [...care, ["/questions","Questions"], ["/admin/link","Logins"]], clinician: care, nurse: care,
  programme_coordinator: [["/coordinator","Overview"],["/performance","Referral performance"],["/enrolment-report","Enrolment"],["/report","Report"],["/messages","Messages"]],
  super_admin: [["/system","Staff"]],
};
export default async function RoleMenu() {
  const tr = await getT();
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return null;
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return null;
  const { data } = await db.from("user_roles").select("role").eq("user_id", user.id);
  const links = new Map((data ?? []).flatMap((r) => menus[r.role] ?? []).map(([h, t]) => [h, t]));
  if (!links.size) return null;
  return <nav aria-label="Your menu" className="border-b bg-white print:hidden"><div className="wrap flex flex-wrap gap-4 py-2">{[...links, ["/account", "Account"]].map(([h, t]) => <Link key={h} href={h} className="underline">{tr(t)}</Link>)}</div></nav>;
}
