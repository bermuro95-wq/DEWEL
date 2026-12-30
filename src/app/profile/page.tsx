export const dynamic = "force-dynamic";
import IdentityFiles from "@/components/identity-files";
import { uploadIdentity } from "../registration-actions";
import { requireRole } from "@/lib/auth";
import { saveProfile } from "../staff-actions";
const fields = [["phone","Phone"],["address","Address"],["city","City"],["region","Region"],["occupation","Occupation"],["emergency_name","Emergency contact name"],["emergency_phone","Emergency contact phone"]];
export default async function Profile({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { db, user } = await requireRole("participant");
  const { m } = await searchParams;
  const { data, error } = await db.from("participants").select("*").eq("user_id", user.id).single();
  if (error) throw error;
  return <div className="wrap max-w-md py-10"><a href="/portal" className="underline">Back</a><h1 className="text-2xl font-bold">My profile</h1>
    <p role="status">{m === "saved" ? "Saved." : m === "failed" ? "Not saved." : ""}</p>
    <form action={saveProfile} className="space-y-3">{fields.map(([n,l]) => <label key={n} className="block">{l}<input name={n} defaultValue={data[n] ?? ""} required={n === "phone"} maxLength={200} className="field" /></label>)}
      <button className="btn">Save profile</button></form>
    <h2 className="mt-6 text-xl font-bold">Photo and ID (optional)</h2><IdentityFiles folder={user.id} />
    <form action={uploadIdentity} className="space-y-2"><select name="kind" aria-label="File type" className="field"><option value="photo">Photo</option><option value="id-document">ID document</option></select><input name="file" type="file" aria-label="File" accept=".pdf,.jpg,.jpeg,.png" required className="field" /><button className="btn">Upload</button></form></div>;
}
