
export const dynamic = "force-dynamic";

import Link from "next/link";
import { requireRole } from "@/lib/auth";
import {
  createPerformanceAssessment,
  reviewPerformanceAssessment,
} from "../performance-actions";

const labels: Record<string, string> = {
  pending: "Pending review",
  under_review: "Under review",
  cleared: "Cleared",
  cleared_with_recommendations: "Cleared with recommendations",
  further_assessment_required: "Further assessment required",
};

const styles: Record<string, string> = {
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  under_review: "bg-blue-50 text-blue-800 border-blue-200",
  cleared: "bg-green-50 text-green-800 border-green-200",
  cleared_with_recommendations: "bg-teal-50 text-teal-800 border-teal-200",
  further_assessment_required: "bg-red-50 text-red-800 border-red-200",
};

function dateTime(value: string) {
  return new Date(value).toLocaleString("en-GB", {
    timeZone: "Africa/Addis_Ababa",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default async function PerformancePage() {
  const { db, roles, user } = await requireRole(
    "clinical_coordinator",
    "clinician",
    "nurse"
  );

  const canCreate =
    roles.includes("clinician") || roles.includes("nurse");

  const canReview =
    roles.includes("clinical_coordinator") ||
    roles.includes("clinician");

  const { data: assessments, error } = await db
    .from("pre_performance_assessments")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) throw error;

  const participantIds = [
    ...new Set((assessments ?? []).map((a) => a.participant_id)),
  ];

  const { data: people, error: peopleError } =
    participantIds.length > 0
      ? await db
          .from("participants")
          .select("id,full_name,dewel_id")
          .in("id", participantIds)
      : { data: [], error: null };

  if (peopleError) throw peopleError;

  const peopleMap = new Map(
    (people ?? []).map((p) => [p.id, p])
  );

  const { data: assignedPeople, error: assignedError } =
    canCreate
      ? await db
          .from("participants")
          .select("id,full_name,dewel_id")
          .eq("status", "approved")
          .is("archived_at", null)
          .order("full_name")
      : { data: [], error: null };

  if (assignedError) throw assignedError;

  const counts = {
    pending: (assessments ?? []).filter(
      (a) => a.status === "pending"
    ).length,
    underReview: (assessments ?? []).filter(
      (a) => a.status === "under_review"
    ).length,
    cleared: (assessments ?? []).filter(
      (a) => a.status === "cleared" ||
        a.status === "cleared_with_recommendations"
    ).length,
    further: (assessments ?? []).filter(
      (a) => a.status === "further_assessment_required"
    ).length,
  };

  return (
    <main className="wrap space-y-6 py-8 sm:py-10">
      <header className="space-y-2">
        <Link href="/clinical" className="text-sm underline">
          ← Back to clinical dashboard
        </Link>

        <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">
          DEWEL Clinical Services
        </p>

        <h1 className="text-3xl font-bold">
          Pre-Performance Health Assessment
        </h1>

        <p className="text-sm text-gray-600">
          Record health information before performances, rehearsals,
          public appearances, and other major activities.
        </p>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Pending review", counts.pending],
          ["Under review", counts.underReview],
          ["Cleared outcomes", counts.cleared],
          ["Further assessment", counts.further],
        ].map(([label, count]) => (
          <div key={String(label)} className="rounded-xl border bg-white p-4">
            <p className="text-sm text-gray-600">{label}</p>
            <p className="mt-1 text-3xl font-bold">{count}</p>
          </div>
        ))}
      </section>

      {canCreate && (
        <section className="space-y-4 rounded-xl border bg-white p-5">
          <h2 className="text-xl font-bold">
            Create a performance assessment
          </h2>

          <form action={createPerformanceAssessment} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">
                Participant
              </label>
              <select
                name="participant_id"
                required
                className="field w-full"
                defaultValue=""
              >
                <option value="" disabled>Select an assigned participant</option>
                {(assignedPeople ?? []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name} — {p.dewel_id}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-gray-500">
                Only participants visible under your account permissions
                should appear here.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium">
                Performance or event name
                <input
                  name="event_name"
                  required
                  minLength={3}
                  maxLength={200}
                  placeholder="e.g. Music performance"
                  className="field mt-1 w-full"
                />
              </label>

              <label className="text-sm font-medium">
                Event date and time
                <input
                  name="event_date"
                  type="datetime-local"
                  required
                  className="field mt-1 w-full"
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium">
                Current symptoms
                <textarea
                  name="symptoms"
                  maxLength={2000}
                  rows={3}
                  className="field mt-1 w-full"
                  placeholder="Record symptoms reported by the participant..."
                />
              </label>

              <label className="text-sm font-medium">
                General wellbeing
                <textarea
                  name="wellbeing"
                  maxLength={2000}
                  rows={3}
                  className="field mt-1 w-full"
                  placeholder="Record the participant's reported wellbeing..."
                />
              </label>

              <label className="text-sm font-medium">
                Relevant health history
                <textarea
                  name="relevant_history"
                  maxLength={2000}
                  rows={3}
                  className="field mt-1 w-full"
                  placeholder="Relevant known history..."
                />
              </label>

              <label className="text-sm font-medium">
                Clinical observations
                <textarea
                  name="clinical_observations"
                  maxLength={2000}
                  rows={3}
                  className="field mt-1 w-full"
                  placeholder="Clinical observations..."
                />
              </label>
            </div>

            <div>
              <h3 className="font-semibold">Optional clinical measurements</h3>
              <p className="mb-3 text-xs text-gray-500">
                Enter measurements only when actually measured and recorded
                by authorized staff.
              </p>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ["systolic", "Systolic BP", "50", "300"],
                  ["diastolic", "Diastolic BP", "30", "200"],
                  ["pulse", "Pulse", "20", "250"],
                  ["temperature", "Temperature °C", "30", "45"],
                ].map(([name, label, min, max]) => (
                  <label key={name} className="text-sm font-medium">
                    {label}
                    <input
                      name={name}
                      type="number"
                      step={name === "temperature" ? "0.1" : "1"}
                      min={min}
                      max={max}
                      className="field mt-1 w-full"
                    />
                  </label>
                ))}
              </div>
            </div>

            <button className="btn" type="submit">
              Save assessment
            </button>
          </form>
        </section>
      )}

      <section className="space-y-4">
        <h2 className="text-xl font-bold">Assessment history</h2>

        {!assessments?.length && (
          <div className="rounded-xl border bg-white p-6">
            No performance assessments have been recorded yet.
          </div>
        )}

        {assessments?.map((a) => {
          const person = peopleMap.get(a.participant_id);

          return (
            <article key={a.id} className="space-y-4 rounded-xl border bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold">{a.event_name}</h3>
                  <p className="text-sm text-gray-600">
                    Participant: {person?.full_name ?? "Unavailable"}
                    {person?.dewel_id ? ` · ${person.dewel_id}` : ""}
                  </p>
                  <p className="mt-1 text-sm text-gray-600">
                    Event: {dateTime(a.event_date)}
                  </p>
                  <p className="text-xs text-gray-500">
                    Recorded: {dateTime(a.created_at)}
                  </p>
                </div>

                <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                  styles[a.status] ?? "border-gray-200 bg-gray-50"
                }`}>
                  {labels[a.status] ?? a.status}
                </span>
              </div>

              <div className="grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <strong>Symptoms</strong>
                  <p className="whitespace-pre-wrap">{a.symptoms || "Not recorded"}</p>
                </div>
                <div>
                  <strong>Wellbeing</strong>
                  <p className="whitespace-pre-wrap">{a.wellbeing || "Not recorded"}</p>
                </div>
                <div>
                  <strong>Relevant history</strong>
                  <p className="whitespace-pre-wrap">{a.relevant_history || "Not recorded"}</p>
                </div>
                <div>
                  <strong>Clinical observations</strong>
                  <p className="whitespace-pre-wrap">{a.clinical_observations || "Not recorded"}</p>
                </div>
              </div>

              <div className="text-sm">
                <strong>Measurements:</strong>{" "}
                BP {a.systolic ?? "—"}/{a.diastolic ?? "—"} mmHg
                {" · "}Pulse {a.pulse ?? "—"}
                {" · "}Temperature {a.temperature ?? "—"} °C
              </div>

              {a.recommendations && (
                <div className="rounded-lg bg-gray-50 p-3">
                  <strong className="text-sm">Clinical recommendations</strong>
                  <p className="mt-1 whitespace-pre-wrap text-sm">
                    {a.recommendations}
                  </p>
                </div>
              )}

              {canReview && a.status !== "cleared" &&
                a.status !== "cleared_with_recommendations" &&
                a.status !== "further_assessment_required" && (
                <form action={reviewPerformanceAssessment} className="space-y-3 border-t pt-4">
                  <input type="hidden" name="id" value={a.id} />

                  <label className="block text-sm font-medium">
                    Clinical review outcome
                    <select
                      name="status"
                      defaultValue={a.status === "pending" ? "under_review" : a.status}
                      className="field mt-1 w-full"
                    >
                      <option value="under_review">Under review</option>
                      <option value="cleared">Cleared</option>
                      <option value="cleared_with_recommendations">
                        Cleared with recommendations
                      </option>
                      <option value="further_assessment_required">
                        Further clinical assessment required
                      </option>
                    </select>
                  </label>

                  <label className="block text-sm font-medium">
                    Clinical reasoning and recommendations
                    <textarea
                      name="recommendations"
                      rows={3}
                      maxLength={3000}
                      required
                      minLength={5}
                      className="field mt-1 w-full"
                      placeholder="Document the clinical review, reasoning, recommendations or next steps..."
                    />
                  </label>

                  <button type="submit" className="btn">
                    Save clinical review
                  </button>
                </form>
              )}

              <Link
                href={`/records?p=${a.participant_id}`}
                className="inline-block text-sm underline"
              >
                Open participant records →
              </Link>
            </article>
          );
        })}
      </section>

      <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
        Clinical readiness decisions must be made by an authorized
        healthcare professional. This application does not automatically
        determine fitness for performance or replace emergency medical care.
      </p>
    </main>
  );
}
