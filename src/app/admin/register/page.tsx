export const dynamic = "force-dynamic";
import PersonFields from "@/components/person-fields";
import { requireRole } from "@/lib/auth";
import { registerFor } from "../../registration-actions";
export default async function RegisterFor() {
  await requireRole("dewel_admin");
  return <div className="wrap max-w-md space-y-3 py-10"><a href="/admin" className="underline">Back</a><h1 className="text-2xl font-bold">Register a participant</h1><p>Test mode: made-up details only.</p>
    <form action={registerFor} className="space-y-3"><PersonFields />
      <input name="phone" type="tel" aria-label="Phone number" placeholder="Phone number" required className="field" />
      <label className="flex gap-2"><input type="checkbox" name="consent" required />The person signed the draft test consent on paper.</label>
      <button className="btn">Register</button></form></div>;
}
