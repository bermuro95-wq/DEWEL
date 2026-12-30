
export const dynamic = "force-dynamic";

import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { updateEmergencyAlert } from "../scheduling";

const statusLabels: Record<string, string> = {
  open: "Open",
  acknowledged: "Acknowledged",
  in_progress: "In progress",
  resolved: "Resolved",
};

const statusStyles: Record<string, string> = {
  open: "border-red-300 bg-red-50 text-red-800",
  acknowledged: "border-amber-300 bg-amber-50 text-amber-800",
  in_progress: "border-blue-300 bg-blue-50 text-blue-800",
  resolved: "border-green-300 bg-green-50 text-green-800",
};

function dateTime(value: string) {
  return new Date(value).toLocaleString("en-GB", {
    timeZone: "Africa/Addis_Ababa",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default async function EmergencyPage() {
  const { db } = await requireRole(
    "clinical_coordinator",
    "clinician",
    "nurse"
  );

  const { data: alerts, error } = await db
    .from("emergency_alerts")
    .select(
      "id,participant_id,severity,status,response_note,acknowledged_at,resolved_at,created_at"
    )
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) throw error;

  const participantIds = [
    ...new Set((alerts ?? []).map((alert) => alert.participant_id)),
  ];

  const { data: participants, error: participantError } =
    participantIds.length > 0
      ? await db
          .from("participants")
          .select(
            "id,full_name,dewel_id,phone,emergency_name,emergency_phone"
          )
          .in("id", participantIds)
      : { data: [], error: null };

  if (participantError) throw participantError;

  const people = new Map(
    (participants ?? []).map((person) => [person.id, person] as const)
  );

  const all = alerts ?? [];
  const open = all.filter((a) => a.status === "open").length;
  const acknowledged = all.filter(
    (a) => a.status === "acknowledged"
  ).length;
  const progress = all.filter(
    (a) => a.status === "in_progress"
  ).length;
  const resolved = all.filter(
    (a) => a.status === "resolved"
  ).length;

  return (
    <main className="wrap space-y-6 py-8 sm:py-10">
      <header className="space-y-3">
        <Link href="/clinical" className="text-sm underline">
          ← Back to clinical dashboard
        </Link>

        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-red-700">
            DEWEL Clinical Safety
          </p>
          <h1 className="text-3xl font-bold">
            Emergency Response Centre
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            Review Red-risk alerts, acknowledge them, document
            clinical-team actions, and record resolution.
          </p>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Open", open, "border-red-200"],
          ["Acknowledged", acknowledged, "border-amber-200"],
          ["In progress", progress, "border-blue-200"],
          ["Resolved", resolved, "border-green-200"],
        ].map(([label, count, border]) => (
          <div
            key={String(label)}
            className={`rounded-xl border ${border} bg-white p-4`}
          >
            <p className="text-sm text-gray-600">{label}</p>
            <p className="mt-1 text-3xl font-bold tabular-nums">
              {count}
            </p>
          </div>
        ))}
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold">Emergency alerts</h2>
          <span className="text-sm text-gray-500">
            Showing the latest {all.length} alerts
          </span>
        </div>

        {all.length === 0 && (
          <div className="rounded-xl border bg-white p-6">
            <h3 className="font-semibold">No emergency alerts</h3>
            <p className="mt-1 text-sm text-gray-600">
              No Red-risk emergency alerts are currently available
              to your care team.
            </p>
          </div>
        )}

        {all.map((alert) => {
          const person = people.get(alert.participant_id);

          return (
            <article
              key={alert.id}
              className="space-y-4 rounded-xl border bg-white p-4 shadow-sm sm:p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-red-700">
                    Red-risk alert
                  </p>
                  <h3 className="mt-1 text-lg font-bold">
                    {person?.full_name ?? "Participant unavailable"}
                  </h3>
                  <p className="text-sm text-gray-600">
                    DEWEL ID: {person?.dewel_id ?? "Unavailable"}
                  </p>
                </div>

                <span
                  className={`rounded-full border px-3 py-1 text-sm font-semibold ${
                    statusStyles[alert.status] ??
                    "border-gray-300 bg-gray-50 text-gray-700"
                  }`}
                >
                  {statusLabels[alert.status] ?? alert.status}
                </span>
              </div>

              <div className="grid gap-2 text-sm sm:grid-cols-2">
                <p>
                  <strong>Alert created:</strong>{" "}
                  {dateTime(alert.created_at)}
                </p>
                <p>
                  <strong>Phone:</strong>{" "}
                  {person?.phone || "Not provided"}
                </p>
                <p>
                  <strong>Emergency contact:</strong>{" "}
                  {person?.emergency_name || "Not provided"}
                </p>
                <p>
                  <strong>Emergency phone:</strong>{" "}
                  {person?.emergency_phone || "Not provided"}
                </p>
                {alert.acknowledged_at && (
                  <p>
                    <strong>Acknowledged:</strong>{" "}
                    {dateTime(alert.acknowledged_at)}
                  </p>
                )}
                {alert.resolved_at && (
                  <p>
                    <strong>Resolved:</strong>{" "}
                    {dateTime(alert.resolved_at)}
                  </p>
                )}
              </div>

              <Link
                href={`/records?p=${alert.participant_id}`}
                className="inline-block text-sm font-semibold underline"
              >
                Open participant clinical records →
              </Link>

              {alert.response_note && (
                <div className="rounded-lg bg-gray-50 p-3">
                  <p className="text-sm font-semibold">
                    Response history
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700">
                    {alert.response_note}
                  </p>
                </div>
              )}

              {alert.status !== "resolved" && (
                <form
                  action={updateEmergencyAlert}
                  className="space-y-3 border-t pt-4"
                >
                  <input
                    type="hidden"
                    name="id"
                    value={alert.id}
                  />

                  <label
                    htmlFor={`note-${alert.id}`}
                    className="block text-sm font-semibold"
                  >
                    Clinical response note
                  </label>

                  <textarea
                    id={`note-${alert.id}`}
                    name="note"
                    required
                    minLength={5}
                    maxLength={2000}
                    rows={3}
                    className="field w-full"
                    placeholder="Document the action taken, communication, clinical review, or referral..."
                  />

                  <div className="flex flex-wrap gap-2">
                    {alert.status === "open" && (
                      <button
                        type="submit"
                        name="status"
                        value="acknowledged"
                        className="btn"
                      >
                        Acknowledge alert
                      </button>
                    )}

                    {alert.status === "acknowledged" && (
                      <>
                        <button
                          type="submit"
                          name="status"
                          value="in_progress"
                          className="btn"
                        >
                          Start response
                        </button>
                        <button
                          type="submit"
                          name="status"
                          value="resolved"
                          className="btn"
                        >
                          Resolve alert
                        </button>
                      </>
                    )}

                    {alert.status === "in_progress" && (
                      <button
                        type="submit"
                        name="status"
                        value="resolved"
                        className="btn"
                      >
                        Resolve alert
                      </button>
                    )}
                  </div>
                </form>
              )}

              {alert.status === "resolved" && (
                <p className="rounded-lg bg-green-50 p-3 text-sm font-medium text-green-800">
                  This alert has been marked as resolved.
                </p>
              )}
            </article>
          );
        })}
      </section>
    </main>
  );
}
