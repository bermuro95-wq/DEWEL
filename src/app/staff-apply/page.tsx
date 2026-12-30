import { applyStaff } from "../more-actions";
const messages: Record<string, string> = { done: "Application sent. Wait for approval.", invalid: "Check each field. The password needs 10 characters.", failed: "Application failed." };
export default async function Apply({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { m = "" } = await searchParams;
  const ready = !!process.env.NEXT_PUBLIC_SUPABASE_URL;
  return <div className="wrap max-w-md space-y-3 py-12"><h1 className="text-2xl font-bold">Staff application</h1><p role="status">{ready ? messages[m] : "Applications are not open yet."}</p>
    {ready && <form action={applyStaff} className="space-y-3"><input name="full_name" aria-label="Full name" placeholder="Full name" required className="field" />
      <input name="email" type="email" aria-label="Email" placeholder="Email" required className="field" />
      <input name="password" type="password" aria-label="Password" placeholder="Password" required minLength={10} className="field" />
      <select name="staff_role" aria-label="Role" className="field">{["clinician","nurse","clinical_coordinator","dewel_admin","programme_coordinator"].map((r) => <option key={r} value={r}>{r.replace("_", " ")}</option>)}</select>
      <button className="btn">Apply</button></form>}</div>;
}
