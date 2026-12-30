
export const dynamic = "force-dynamic";

import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { updatePartnerReferral } from "../partner-dashboard-actions";

const statusLabel = (status: string) => status.replaceAll("_", " ");

export default async function PartnerDashboard() {
  const { db } = await requireRole("partner");

  const { data: referrals, error } = await db.rpc("partner_referrals");

  if (error) {
    throw new Error("Could not load your facility referrals.");
  }

  return (
    <main className="wrap space-y-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">
            DEWEL Healthcare Network
          </p>
          <h1 className="mt-2 text-3xl font-bold">Partner facility dashboard</h1>
          <p className="mt-2 text-sm text-slate-600">
            View referrals assigned to your approved healthcare facility and update attendance.
          </p>
        </div>
        <Link href="/account" className="btn-outline">Account</Link>
      </div>

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="card">
          <p className="text-sm text-slate-500">Total referrals</p>
          <p className="mt-1 text-3xl font-bold">{referrals?.length ?? 0}</p>
        </div>
        <div className="card">
          <p className="text-sm text-slate-500">Awaiting attendance update</p>
          <p className="mt-1 text-3xl font-bold">
            {referrals?.filter((r: { referral_status: string }) => r.referral_status === "created").length ?? 0}
          </p>
        </div>
        <div className="card">
          <p className="text-sm text-slate-500">Completed</p>
          <p className="mt-1 text-3xl font-bold">
            {referrals?.filter((r: { referral_status: string }) => r.referral_status === "completed").length ?? 0}
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">Facility referrals</h2>

        {!referrals?.length && (
          <div className="card text-sm text-slate-600">
            No referrals are currently linked to your facility.
          </div>
        )}

        {referrals?.map((referral: {
          referral_id: string;
          facility_name: string;
          referral_reason: string;
          referral_status: string;
          appointment_at: string | null;
          referred_at: string;
        }) => (
          <article key={referral.referral_id} className="card space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="font-semibold">{referral.facility_name}</h3>
                <p className="text-xs text-slate-500">
                  Referral reference: {referral.referral_id}
                </p>
              </div>
              <span className="rounded-full border px-3 py-1 text-xs capitalize">
                {statusLabel(referral.referral_status)}
              </span>
            </div>

            <div>
              <p className="text-sm font-medium">Referral reason</p>
              <p className="text-sm text-slate-600">{referral.referral_reason}</p>
            </div>

            <p className="text-xs text-slate-500">
              Referred: {new Date(referral.referred_at).toLocaleDateString("en-GB", {
                timeZone: "Africa/Addis_Ababa",
              })}
            </p>

            {referral.appointment_at && (
              <p className="text-sm">
                Appointment: {new Date(referral.appointment_at).toLocaleString("en-GB", {
                  timeZone: "Africa/Addis_Ababa",
                })}
              </p>
            )}

            {referral.referral_status !== "completed" && (
              <form action={updatePartnerReferral} className="flex flex-wrap items-end gap-2 border-t pt-3">
                <input type="hidden" name="referral_id" value={referral.referral_id} />

                <label className="min-w-[12rem] flex-1 space-y-1">
                  <span className="text-sm font-medium">Update referral status</span>
                  <select name="status" className="field" defaultValue="attended">
                    <option value="attended">Attended</option>
                    <option value="not_attended">Not attended</option>
                    <option value="completed">Completed</option>
                  </select>
                </label>

                <button type="submit" className="btn">Save update</button>
              </form>
            )}
          </article>
        ))}
      </section>

      <p className="text-xs text-slate-500">
        Access is restricted to referrals linked to your approved facility. Participant medical records are not available in this portal.
      </p>
    </main>
  );
}
