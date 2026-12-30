
import { requireRole } from "@/lib/auth";
import { submitBaselineAssessment } from "../baseline-actions";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ m?: string }>;
};

const fields = [
  {
    name: "medical_history",
    label: "Personal medical history",
    description: "Previous diagnoses, operations, hospitalizations, or ongoing medical conditions.",
  },
  {
    name: "family_history",
    label: "Family medical history",
    description: "Relevant health conditions among close family members.",
  },
  {
    name: "current_symptoms",
    label: "Current symptoms or concerns",
    description: "Describe any symptoms, discomfort, or health concerns you currently have.",
  },
  {
    name: "lifestyle",
    label: "Lifestyle and daily habits",
    description: "You may include physical activity, sleep, nutrition, tobacco use, or other relevant habits.",
  },
  {
    name: "mental_wellbeing",
    label: "Mental and emotional wellbeing",
    description: "Share any emotional or mental wellbeing concerns you would like your care team to know.",
  },
] as const;

export default async function BaselineAssessment({
  searchParams,
}: PageProps) {
  const { db, user } = await requireRole("participant");
  const params = await searchParams;

  const { data: participant } = await db
    .from("participants")
    .select("id,status")
    .eq("user_id", user.id)
    .maybeSingle();

  const messages: Record<string, string> = {
    saved: "Your baseline health assessment was submitted successfully.",
    invalid: "Please check your entries and try again.",
    unavailable: "Your participant registration must be approved before submitting.",
    failed: "We could not submit your assessment. Please try again later.",
    exists: "An assessment has already been submitted.",
  };

  if (!participant || participant.status !== "approved") {
    return (
      <main className="wrap py-10">
        <section className="card mx-auto max-w-3xl p-6">
          <h1 className="text-2xl font-bold">Baseline Health Assessment</h1>
          <p className="mt-4 text-slate-600">
            Your participant registration must be approved before you can
            submit a baseline health assessment.
          </p>
          <a href="/portal" className="btn mt-6 inline-block">
            Return to dashboard
          </a>
        </section>
      </main>
    );
  }

  const { data: assessment, error } = await db
    .from("baseline_assessments")
    .select(
      "id,medical_history,family_history,current_symptoms,lifestyle,mental_wellbeing,submitted_at,clinical_plan,reviewed_at"
    )
    .eq("participant_id", participant.id)
    .maybeSingle();

  if (error) {
    return (
      <main className="wrap py-10">
        <section className="card mx-auto max-w-3xl p-6">
          <h1 className="text-2xl font-bold">Baseline Health Assessment</h1>
          <p className="mt-4 text-slate-600">
            We could not load your assessment right now. Please try again later.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="wrap py-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <a href="/portal" className="text-sm font-medium underline">
          ← Back to dashboard
        </a>

        <section className="card p-6 sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-slate-500">
            DEWEL · Personal Health
          </p>
          <h1 className="mt-2 text-3xl font-bold">
            Baseline Health Assessment
          </h1>
          <p className="mt-3 text-slate-600">
            This assessment helps your authorized care team understand your
            health background and plan appropriate support. Please provide
            accurate information. You may leave fields blank if they do not
            apply.
          </p>
          <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
            Your responses contain confidential health information. They are
            available only according to DEWEL's authorized participant and
            clinical care-team access rules.
          </div>
        </section>

        {params.m && messages[params.m] && (
          <div
            role="status"
            className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm"
          >
            {messages[params.m]}
          </div>
        )}

        {assessment ? (
          <section className="card space-y-5 p-6 sm:p-8">
            <div>
              <h2 className="text-xl font-bold">Assessment submitted</h2>
              <p className="mt-2 text-sm text-slate-600">
                Submitted:{" "}
                {new Date(assessment.submitted_at).toLocaleString()}
              </p>
              {assessment.reviewed_at && (
                <p className="mt-1 text-sm text-slate-600">
                  Reviewed: {new Date(assessment.reviewed_at).toLocaleString()}
                </p>
              )}
            </div>

            {fields.map((field) => (
              <div key={field.name}>
                <h3 className="font-semibold">{field.label}</h3>
                <p className="mt-1 whitespace-pre-wrap text-slate-700">
                  {assessment[field.name] || "Not provided"}
                </p>
              </div>
            ))}

            {assessment.clinical_plan && (
              <div className="rounded-xl border p-4">
                <h3 className="font-semibold">Clinical care plan</h3>
                <p className="mt-2 whitespace-pre-wrap text-slate-700">
                  {assessment.clinical_plan}
                </p>
              </div>
            )}

            <p className="text-sm text-slate-500">
              Your baseline assessment has already been submitted. Contact
              your authorized care team if you need to correct information.
            </p>
          </section>
        ) : (
          <form action={submitBaselineAssessment} className="space-y-5">
            <section className="card space-y-6 p-6 sm:p-8">
              {fields.map((field, index) => (
                <div key={field.name}>
                  <label
                    htmlFor={field.name}
                    className="mb-2 block font-semibold"
                  >
                    {index + 1}. {field.label}
                  </label>
                  <p className="mb-3 text-sm text-slate-500">
                    {field.description}
                  </p>
                  <textarea
                    id={field.name}
                    name={field.name}
                    rows={4}
                    maxLength={5000}
                    className="field min-h-28 w-full resize-y"
                    placeholder="Write your response here..."
                  />
                </div>
              ))}
            </section>

            <section className="card p-5 sm:p-6">
              <p className="text-sm text-slate-600">
                By submitting, you confirm that the information is accurate
                to the best of your knowledge and understand that it will be
                used by your authorized DEWEL care team for health support.
              </p>
              <button type="submit" className="btn-accent mt-5 w-full sm:w-auto">
                Submit baseline assessment
              </button>
            </section>
          </form>
        )}
      </div>
    </main>
  );
}
