export const dynamic = "force-dynamic";
import { requireRole } from "@/lib/auth";
import { linkLogin } from "../../admin-actions";
export default async function Link({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { db } = await requireRole("clinical_coordinator");
  const { m } = await searchParams;
  const { data, error } = await db.from("participants").select("id,full_name,phone").is("user_id", null);
  if (error) throw error;
  return <div className="wrap max-w-md space-y-3 py-10"><a href="/clinical" className="underline">Back</a><h1 className="text-2xl font-bold">Give a participant a login</h1>
    <p>First check the person’s identity. Then add the user in Supabase Authentication and enter the same email here.</p>
    <p role="status">{m === "done" ? "Login linked." : m === "failed" ? "Not linked. Use an account that has no other role." : ""}</p>
    {data.length ? <form action={linkLogin} className="space-y-2"><select name="id" aria-label="Participant" className="field">{data.map((p) => <option key={p.id} value={p.id}>{p.full_name}, {p.phone}</option>)}</select>
      <input name="email" type="email" aria-label="Account email" placeholder="Account email" required className="field" /><button className="btn">Link login</button></form> : <p>Everyone has a login.</p>}</div>;
}
