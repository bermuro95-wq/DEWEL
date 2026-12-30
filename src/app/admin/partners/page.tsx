
export const dynamic = "force-dynamic";

import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { reviewPartnerApplication } from "../../partner-admin-actions";

export default async function PartnerApplications({
  searchParams,
}: {
  searchParams: Promise<{ m?: string }>;
}) {
  const { db } = await requireRole("dewel_admin");
  const { m = "" } = await searchParams;

  const [applications, facilities] = await Promise.all([
    db.from("partner_applications")
      .select("id,user_id,organization_name,contact_name,status,created_at,facility_id")
      .order("created_at", { ascending: false }),
    db.from("facilities")
      .select("id,name")
      .order("name"),
  ]);

  if (applications.error || facilities.error) {
    throw new Error("Could not load partner applications.");
  }

  return (
    <main className="wrap space-y-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">
            DEWEL administration
          </p>
          <h1 className="text-3xl font-bold">Healthcare partners</h1>
          <p className="mt-2 text-sm text-slate-600">
            Review applications and connect approved partners to registered facilities.
          </p>
        </div>
        <Link href="/admin" className="btn-outline">Back to administration</Link>
      </div>

      {m === "saved" && (
        <p role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
          Application decision saved successfully.
        </p>
      )}

      {m === "failed" && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          Could not save the decision. Check that the application is still pending and the facility is valid.
        </p>
      )}

      <section className="space-y-3">
        <h2 className="text-xl font-bold">Applications</h2>

        {!applications.data.length && (
          <div className="card text-sm text-slate-600">
            No partner applications have been submitted.
          </div>
        )}

        {applications.data.map((application) => (
          <article key={application.id} className="card space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="font-bold">{application.organization_name}</h3>
                <p className="text-sm text-slate-600">
                  Contact: {application.contact_name}
                </p>
                <p className="text-xs text-slate-500">
                  Submitted: {new Date(application.created_at).toLocaleDateString("en-GB", {
                    timeZone: "Africa/Addis_Ababa",
                  })}
                </p>
              </div>
              <span className="rounded-full border px-3 py-1 text-xs capitalize">
                {application.status}
              </span>
            </div>

            {application.status === "pending" && (
              <form action={reviewPartnerApplication} className="space-y-3 border-t pt-3">
                <input
                  type="hidden"
                  name="application_id"
                  value={application.id}
                />

                <label className="block space-y-1">
                  <span className="text-sm font-medium">Assign healthcare facility</span>
                  <select name="facility_id" required className="field">
                    <option value="">Select a facility</option>
                    {facilities.data.map((facility) => (
                      <option key={facility.id} value={facility.id}>
                        {facility.name}
                      </option>
                    ))}
                  </select>
                </label>

                {!facilities.data.length && (
                  <p className="text-sm text-red-700">
                    Add a facility under Website content and facilities before approving.
                  </p>
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="submit"
                    name="decision"
                    value="approve"
                    disabled={!facilities.data.length}
                    className="btn"
                  >
                    Approve and assign facility
                  </button>
                  <button
                    type="submit"
                    name="decision"
                    value="reject"
                    className="btn-outline"
                  >
                    Reject application
                  </button>
                </div>
              </form>
            )}

            {application.status === "approved" && (
              <p className="text-sm text-green-700">
                Approved and linked to facility ID: {application.facility_id}
              </p>
            )}
          </article>
        ))}
      </section>
    </main>
  );
}
