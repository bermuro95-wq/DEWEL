
export const dynamic = "force-dynamic";

import { getT } from "@/i18n";
import Upcoming from "@/components/upcoming";
import PersonFields from "@/components/person-fields";
import { resubmit } from "../registration-actions";
import { requireRole } from "@/lib/auth";
import Notices from "@/components/notices";
import { logout } from "../actions";

export default async function Portal() {
  const tr = await getT();
  const { db, user } = await requireRole("participant");

  const { data: p, error } = await db
    .from("participants")
    .select(
      "id,full_name,dewel_id,status,review_note,date_of_birth,gender"
    )
    .eq("user_id", user.id)
    .single();

  if (error) throw error;

  const { data: history, error: historyError } = await db
    .from("health_status_history")
    .select("id,status,explanation,created_at")
    .eq("participant_id", p.id)
    .order("id", { ascending: false });

  if (historyError) throw historyError;

  return (
    <main className="wrap py-8 sm:py-12">
      <div className="card mb-6 space-y-6 p-5 sm:p-8">

        {/* Dashboard heading */}
        <section>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            Participant portal
          </p>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Welcome, {p.full_name}
          </h1>

          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            DEWEL ID: {p.dewel_id ?? "Issued after approval"}.
            {" "}Registration: {p.status}.
          </p>
        </section>

        {/* Registration corrections */}
        {p.status === "correction_requested" && (
          <section className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <form action={resubmit} className="my-2 max-w-md space-y-3">
              <p role="alert" className="font-medium text-amber-900">
                Correction requested: {p.review_note}
              </p>

              <PersonFields
                name={p.full_name}
                dob={p.date_of_birth}
                gender={p.gender ?? ""}
              />

              <button type="submit" className="btn">
                Send corrections
              </button>
            </form>
          </section>
        )}

        {/* Health status */}
        <section>
          <h2 className="text-lg font-semibold text-slate-900">
            {tr("Health status")}
          </h2>

          {history.length > 0 ? (
            <ul className="mt-3 space-y-3">
              {history.map((h, i) => (
                <li
                  key={h.id}
                  className="rounded-xl border border-slate-200 p-4"
                >
                  <p className="font-medium capitalize text-slate-900">
                    {i === 0 ? "Current: " : "Earlier: "}
                    {h.status}
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    {new Date(h.created_at).toLocaleDateString("en-GB")}
                  </p>

                  {h.explanation && (
                    <p className="mt-2 text-sm text-slate-600">
                      {h.explanation}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-slate-500">
              Your health status is pending review.
            </p>
          )}
        </section>

        {/* Existing dashboard components */}
        <section className="space-y-4">
          <Upcoming />
          <Notices />
        </section>

        {/* Participant services */}
        <section>
          <h2 className="mb-4 text-lg font-semibold text-slate-900">
            My DEWEL Services
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

            {p.status === "approved" && (
              <a
                href="/baseline-assessment"
                className="group rounded-xl border border-teal-200 bg-teal-50 p-4 transition hover:border-teal-400 hover:bg-teal-100"
              >
                <span className="block font-semibold text-teal-900">
                  Baseline Health Assessment
                </span>

                <span className="mt-1 block text-sm text-teal-800">
                  Submit your medical history, current symptoms, lifestyle,
                  and wellbeing information.
                </span>

                <span className="mt-3 block text-sm font-semibold text-teal-900">
                  Open assessment →
                </span>
              </a>
            )}

            <a
              href="/records"
              className="rounded-xl border border-slate-200 p-4 transition hover:bg-slate-50"
            >
              <span className="block font-semibold text-slate-900">
                My Medical Records
              </span>
              <span className="mt-1 block text-sm text-slate-500">
                View your records and referrals.
              </span>
            </a>

            <a
              href="/schedule"
              className="rounded-xl border border-slate-200 p-4 transition hover:bg-slate-50"
            >
              <span className="block font-semibold text-slate-900">
                Appointments and Follow-ups
              </span>
              <span className="mt-1 block text-sm text-slate-500">
                Manage your appointments and follow-up information.
              </span>
            </a>

            <a
              href="/account"
              className="rounded-xl border border-slate-200 p-4 transition hover:bg-slate-50"
            >
              <span className="block font-semibold text-slate-900">
                Account Settings
              </span>
              <span className="mt-1 block text-sm text-slate-500">
                Manage your account settings.
              </span>
            </a>

            <a
              href="/profile"
              className="rounded-xl border border-slate-200 p-4 transition hover:bg-slate-50"
            >
              <span className="block font-semibold text-slate-900">
                My Profile
              </span>
              <span className="mt-1 block text-sm text-slate-500">
                View your personal profile.
              </span>
            </a>

          </div>
        </section>

        {/* Logout */}
        <section className="border-t border-slate-200 pt-5">
          <form action={logout}>
            <button type="submit" className="btn-ghost">
              {tr("Log out")}
            </button>
          </form>
        </section>

      </div>
    </main>
  );
}
