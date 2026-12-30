export const dynamic = "force-dynamic";
import { requireRole } from "@/lib/auth";
import { deactivateStaff } from "../../staff-admin-actions";
export default async function Staff() {
  const { db } = await requireRole("dewel_admin");
  const { data, error } = await db.rpc("staff_list");
  if (error) throw new Error("Could not load staff");
  return <div className="wrap space-y-2 py-10"><h1 className="text-2xl font-bold">Staff accounts</h1>
    {(data as { user_id: string; full_name: string; roles: string }[]).map((s) => <form key={s.user_id} action={deactivateStaff} className="flex gap-3 border-b py-2"><input type="hidden" name="id" value={s.user_id} />
      <span className="grow">{s.full_name}: {s.roles}</span>{s.roles !== "inactive" && !s.roles.includes("admin") && <button className="underline">Deactivate</button>}</form>)}</div>;
}
