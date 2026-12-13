import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";
import { StaffApprovalActions } from "./staff-actions";
export const metadata = { title: "Staff approvals" };
export default async function StaffApprovalsPage() {
  await requireRole("super_admin", "dewel_admin"); const supabase = await createClient();
  const { data, error } = await supabase.from("staff_approvals").select("id,user_id,requested_role_code,status,created_at,notes").eq("status", "pending").order("created_at", { ascending: true });
  const ids = (data ?? []).map((item) => item.user_id);
  const profiles = ids.length ? (await supabase.from("profiles").select("id,full_name,email").in("id", ids)).data : [];
  const profileMap = new Map((profiles ?? []).map((p) => [p.id,p]));
  return <section className="space-y-6"><header><h1 className="text-2xl font-bold">Staff account approvals</h1><p className="mt-1 text-sm text-dewel-neutral-600">Review staff access requests. Approval assigns only the role requested.</p></header>{error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error.message}</p>}{!data?.length && !error && <div className="rounded-xl border bg-white p-8 text-sm text-dewel-neutral-500">No pending staff requests.</div>}<div className="space-y-3">{data?.map((item) => { const p = profileMap.get(item.user_id); return <article key={item.id} className="rounded-xl border bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="font-semibold">{p?.full_name || "Staff member"}</h2><p className="text-sm text-dewel-neutral-600">{p?.email || item.user_id}</p><p className="mt-2 text-sm">Requested role: <strong>{item.requested_role_code}</strong></p><p className="text-xs text-dewel-neutral-500">Submitted {new Date(item.created_at).toLocaleString()}</p></div><StaffApprovalActions id={item.id}/></div></article>; })}</div></section>;
}
