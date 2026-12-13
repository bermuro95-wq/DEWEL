import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { saveFacility } from "@/lib/operations/actions";

export const metadata = { title: "Facilities" };

export default async function FacilitiesPage() {
  await requireRole("super_admin", "dewel_admin", "clinical_coordinator");
  const supabase = await createClient();
  const { data: facilities } = await supabase
    .from("healthcare_facilities")
    .select("*")
    .order("name");

  return (
    <div className="space-y-8">
      <div>
        <Link href="/admin" className="text-sm text-dewel-primary hover:underline">← Admin</Link>
        <h1 className="mt-2 text-2xl font-bold">Healthcare facilities</h1>
      </div>
      <form action={saveFacility} className="rounded-xl border bg-white p-6 shadow-sm grid gap-3 sm:grid-cols-2">
        <input name="name" required placeholder="Facility name *" className="rounded-lg border px-3 py-2 text-sm" />
        <input name="facility_type" placeholder="Type (clinic, hospital…)" className="rounded-lg border px-3 py-2 text-sm" />
        <input name="city" placeholder="City" className="rounded-lg border px-3 py-2 text-sm" />
        <input name="region" placeholder="Region" className="rounded-lg border px-3 py-2 text-sm" />
        <input name="phone" placeholder="Phone" className="rounded-lg border px-3 py-2 text-sm" />
        <input name="email" placeholder="Email" className="rounded-lg border px-3 py-2 text-sm" />
        <input name="address" placeholder="Address" className="sm:col-span-2 rounded-lg border px-3 py-2 text-sm" />
        <button type="submit" className="rounded-lg bg-dewel-primary px-4 py-2 text-sm text-white w-fit">Add facility</button>
      </form>
      <ul className="divide-y rounded-xl border bg-white shadow-sm">
        {(facilities ?? []).map((f) => (
          <li key={f.id} className="px-4 py-3 text-sm">
            <span className="font-medium">{f.name}</span>
            {f.city && <span className="text-dewel-neutral-500"> · {f.city}</span>}
            {f.phone && <span className="text-dewel-neutral-500"> · {f.phone}</span>}
          </li>
        ))}
        {(facilities ?? []).length === 0 && (
          <li className="px-4 py-6 text-center text-dewel-neutral-500 text-sm">No facilities yet.</li>
        )}
      </ul>
    </div>
  );
}
