import { createClient } from "@/lib/supabase/server";
import { decideStaff } from "@/app/more-actions";
export default async function StaffRequests() {
  const { data, error } = await (await createClient()).from("staff_requests").select("user_id,full_name,role").eq("status", "pending");
  if (error) throw new Error("Could not load");
  return <><h2 className="text-xl font-bold">Applications</h2>{!data.length && <p>None waiting.</p>}
    {data.map((r) => <form key={r.user_id} action={decideStaff} className="flex gap-3"><input type="hidden" name="id" value={r.user_id} /><span className="grow">{r.full_name}: {r.role}</span>
      <button name="approve" value="yes" className="underline">Approve</button><button name="approve" value="no" className="underline">Reject</button></form>)}</>;
}
