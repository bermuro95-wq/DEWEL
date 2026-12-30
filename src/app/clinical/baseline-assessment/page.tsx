
import { requireRole } from "@/lib/auth";
import { reviewBaselineAssessment } from "../../baseline-review-actions";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ p?: string; m?: string }>;
};

const fields = [
  { key: "medical_history", label: "Personal medical history" },
  { key: "family_history", label: "Family medical history" },
  { key: "current_symptoms", label: "Current symptoms and concerns" },
  { key: "lifestyle", label: "Lifestyle and daily habits" },
  { key: "mental_wellbeing", label: "Mental and emotional wellbeing" },
] as const;

export default async function ClinicalBaselineReview({
  searchParams,
}: PageProps) {
  const { db } = await requireRole("clinical_coordinator", "clinician");
  const { p: participantId, m = "" } = await searchParams;

  if (!participantId) {
    return (
      <main className="wrap py-10">
        <section className="card p-6">
          <h1 className="text-2xl font-bold">Baseline Assessment Review</h1>
          <p className="mt-3 text-slate-600">
            No participant was selected.
          </p>
          <a href="/clinical" className="mt-5 inline-block underline">
            Return to clinical dashboard
          </a>
        </section>
      </main>
    );
  }

  const { data: participant, error: participantError } = await db
    .from("participants")
    .select("id,full_name,dewel_id,status")
    .eq("id", participantId)
    .maybeSingle();

  if (participantError || !participant || participant.status !== "approved") {
    return (
      <main className="wrap py-10">
        <section className="card p-6">
          <h1 className="text-xl font-bold">Participant unavailable</h1>
          <p className="mt-3 text-slate-600">
            This participant could not be accessed.
          </p>
          <a href="/clinical" className="mt-5 inline-block underline">
            Return to clinical dashboard
          </a>
        </section>
      </main>
    );
  }

  const { data: assessment, error } = await db
    .from("baseline_assessments")
    .select(
      "id,participant_id,medical_history,family_history,current_symptoms,lifestyle,mental_wellbeing,submitted_at,clinical_plan,reviewed_at"
    )
    .eq("participant_id", participant.id)
    .maybeSingle();

  if (error) {
    return (
      <main className="wrap py-10">
        <section className="card p-6">
          <h1 className="text-xl font-bold">Unable to load assessment</h1>
          <p className="mt-3 text-slate-600">
            The assessment could not be loaded. Check your clinical access
            permissions and try again.
          </p>
        </section>
      </main>
    );
  }

  const messages: Record<string, string> = {
    saved: "Clinical review saved successfully.",
    invalid: "Please enter a valid clinical plan.",
    failed: "The clinical review could not be saved. Please try again.",
    unavailable: "The assessment is unavailable or you do not have access.",
  };

  return (
    <main className="wrap py-8 sm:py-10">
      <div className="mx-auto max-w-4xl space-y-6">
        <a href="/clinical" className="text-sm font-medium underline">
          ← Back to clinical dashboard
        </a>

        <section className="card p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            DEWEL · Clinical workspace
          </p>

          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
            Baseline Assessment Review
          </h1>

          <div className="mt-5 rounded-xl bg-slate-50 p-4">
            <h2 className="font-semibold">{participant.full_name}</h2>
            <p className="mt-1 text-sm text-slate-600">
              DEWEL ID: {participant.dewel_id ?? "Not assigned"}
            </p>
          </div>
        </section>

        {m && messages[m] && (
          <div
            role="status"
            className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm"
          >
            {messages[m]}
          </div>
        )}

        {!assessment ? (
          <section className="card p-6">
            <h2 className="text-lg font-semibold">
              No baseline assessment submitted
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              This participant has not submitted a baseline health assessment,
              or the assessment is not available to your account.
            </p>
          </section>
        ) : (
          <>
            <section className="card space-y-6 p-6 sm:p-8">
              <div>
                <h2 className="text-xl font-bold">
                  Participant health information
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  Submitted:{" "}
                  {new Date(assessment.submitted_at).toLocaleString()}
                </p>
              </div>

              {fields.map((field) => (
                <div
                  key={field.key}
                  className="border-b border-slate-100 pb-5 last:border-0"
                >
                  <h3 className="font-semibold text-slate-900">
                    {field.label}
                  </h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-700">
                    {assessment[field.key] || "No information provided."}
                  </p>
                </div>
              ))}
            </section>

            <section className="card space-y-5 p-6 sm:p-8">
              <div>
                <h2 className="text-xl font-bold">Clinical review</h2>
                <p className="mt-2 text-sm text-slate-600">
                  Enter the clinical assessment and care plan based on your
                  professional evaluation and applicable DEWEL protocols.
                </p>
              </div>

              {assessment.reviewed_at && (
                <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-900">
                  This assessment has previously been reviewed. You can update
                  the clinical plan if authorized.
                  <p className="mt-1">
                    Last reviewed:{" "}
                    {new Date(assessment.reviewed_at).toLocaleString()}
                  </p>
                </div>
              )}

              <form
                action={reviewBaselineAssessment}
                className="space-y-4"
              >
                <input
                  type="hidden"
                  name="assessment_id"
                  value={assessment.id}
                />

                <input
                  type="hidden"
                  name="participant_id"
                  value={participant.id}
                />

                <label
                  htmlFor="clinical_plan"
                  className="block font-semibold"
                >
                  Clinical assessment and care plan
                </label>

                <textarea
                  id="clinical_plan"
                  name="clinical_plan"
                  required
                  minLength={5}
                  maxLength={5000}
                  rows={8}
                  defaultValue={assessment.clinical_plan ?? ""}
                  placeholder="Enter your professional clinical assessment, recommendations and follow-up plan..."
                  className="field min-h-48 w-full resize-y"
                />

                <p className="text-xs text-slate-500">
                  Only enter information supported by your professional
                  assessment. Do not use this field as a substitute for
                  emergency escalation procedures.
                </p>

                <button type="submit" className="btn-accent w-full sm:w-auto">
                  Save clinical review
                </button>
              </form>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
