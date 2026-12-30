
export const dynamic = "force-dynamic";

import Notices from "@/components/notices";
import { requireRole } from "@/lib/auth";
import { assign, logout, setHealthStatus } from "../actions";

export default async function Clinical({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; s?: string }>;
}) {
  const { q = "", s = "" } = await searchParams;

  const { db, roles } = await requireRole(
    "clinical_coordinator",
    "clinician",
    "nurse"
  );

  const boss = roles.includes("clinical_coordinator");
  const canReview = boss || roles.includes("clinician");

  const { data, error } = await db
    .from("participants")
    .select(
      "id,full_name,dewel_id,health_status_history(id,status)"
    )
    .eq("status", "approved")
    .is("archived_at", null)
    .order("full_name")
    .limit(100);

  if (error) throw error;

  const latest = (p: (typeof data)[number]) =>
    [...p.health_status_history].sort(
      (a, b) => b.id - a.id
    )[0]?.status ?? "pending";

  const shown = data.filter(
    (p) =>
      p.full_name.toLowerCase().includes(q.toLowerCase()) &&
      (!s || latest(p) === s)
  );

  const today = new Date().toLocaleDateString("en-CA", {
    timeZone: "Africa/Addis_Ababa",
  });

  const [upcoming, overdue, review, recent] = await Promise.all([
    db
      .from("appointments")
      .select("id", { count: "exact", head: true })
      .gte("requested_for", new Date().toISOString())
      .in("status", ["requested", "confirmed"]),

    db
      .from("followups")
      .select("id", { count: "exact", head: true })
      .lt("due_on", today)
      .is("completed_at", null),

    db
      .from("followups")
      .select("id", { count: "exact", head: true })
      .not("submitted_at", "is", null)
      .is("completed_at", null),

    db
      .from("clinical_records")
      .select("id,participant_id,body")
      .eq("kind", "assessment")
      .order("id", { ascending: false })
      .limit(5),
  ]);

  const { data: care } = boss
    ? await db
        .from("user_roles")
        .select("user_id")
        .in("role", ["clinician", "nurse"])
    : { data: [] };

  const { data: staff } = boss
    ? await db
        .from("staff")
        .select("user_id,full_name")
        .in(
          "user_id",
          (care ?? []).map((r) => r.user_id)
        )
    : { data: [] };

  return (
    <main className="wrap space-y-6 py-8 sm:py-10">

      {/* Dashboard header */}
      <section>
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
          DEWEL · Clinical workspace
        </p>

        <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
          {boss ? "Clinical Dashboard" : "Assigned Participants"}
        </h1>

        <p className="mt-2 text-sm text-slate-600">
          Manage participant health information, clinical reviews,
          appointments and follow-ups.
        </p>
      </section>

      {/* Dashboard statistics */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">

        <div className="card p-4">
          <p className="text-sm text-slate-500">
            Red status
          </p>
          <p className="mt-2 text-2xl font-bold text-red-700">
            {data.filter((p) => latest(p) === "red").length}
          </p>
        </div>

        <div className="card p-4">
          <p className="text-sm text-slate-500">
            Yellow status
          </p>
          <p className="mt-2 text-2xl font-bold text-amber-600">
            {data.filter((p) => latest(p) === "yellow").length}
          </p>
        </div>

        <div className="card p-4">
          <p className="text-sm text-slate-500">
            Pending health review
          </p>
          <p className="mt-2 text-2xl font-bold">
            {data.filter((p) => latest(p) === "pending").length}
          </p>
        </div>

        <div className="card p-4">
          <p className="text-sm text-slate-500">
            Upcoming appointments
          </p>
          <p className="mt-2 text-2xl font-bold">
            {upcoming.count ?? "—"}
          </p>
        </div>

      </section>

      {/* Follow-up information */}
      <section className="card space-y-3 p-5">
        <h2 className="font-semibold">
          Follow-up management
        </h2>

        <p className="text-sm text-slate-600">
          Overdue follow-ups: {overdue.count ?? "unavailable"}
        </p>

        <p className="text-sm text-slate-600">
          Waiting for review: {review.count ?? "unavailable"}
        </p>

        <a href="/schedule" className="inline-block font-medium underline">
          Open follow-ups and appointments →
        </a>
      </section>

      {/* Participant search */}
      <section className="card p-5 sm:p-6">
        <h2 className="text-lg font-bold">
          Participant management
        </h2>

        <form className="my-4 flex flex-col gap-3 sm:flex-row">
          <input
            name="q"
            defaultValue={q}
            aria-label="Search by name"
            placeholder="Search participant by name"
            className="field min-w-0 flex-1"
          />

          <select
            name="s"
            defaultValue={s}
            aria-label="Status filter"
            className="field sm:w-auto"
          >
            <option value="">All statuses</option>
            <option value="red">Red</option>
            <option value="yellow">Yellow</option>
            <option value="green">Green</option>
            <option value="pending">Pending review</option>
          </select>

          <button type="submit" className="btn">
            Filter
          </button>
        </form>

        <p className="mb-4 text-sm text-slate-500">
          Showing {shown.length} of {data.length} participants.
        </p>

        {shown.length === 0 && (
          <p className="py-5 text-sm text-slate-500">
            No participants found.
          </p>
        )}

        <div className="space-y-4">
          {shown.map((p) => {
            const status = latest(p);

            return (
              <article
                key={p.id}
                className="rounded-xl border border-slate-200 p-4 sm:p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">

                  <div>
                    <h3 className="font-bold text-slate-900">
                      {p.full_name}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      DEWEL ID: {p.dewel_id ?? "Not assigned"}
                    </p>

                    <span
                      className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                        status === "red"
                          ? "bg-red-100 text-red-800"
                          : status === "yellow"
                            ? "bg-amber-100 text-amber-800"
                            : status === "green"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {status === "pending"
                        ? "Pending review"
                        : status.toUpperCase()}
                    </span>
                  </div>

                  <a
                    href={`/records?p=${p.id}`}
                    className="text-sm font-semibold text-teal-700 underline"
                  >
                    Medical records →
                  </a>
                </div>

                {/* Baseline assessment review */}
                {canReview && (
                  <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50 p-4">
                    <h4 className="font-semibold text-teal-900">
                      Baseline Health Assessment
                    </h4>

                    <p className="mt-1 text-sm text-teal-800">
                      Open this participant's submitted health
                      information and clinical review workspace.
                    </p>

                    <a
                      href={`/clinical/baseline-assessment?p=${p.id}`}
                      className="mt-3 inline-block rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
                    >
                      Open clinical assessment →
                    </a>
                  </div>
                )}

                {/* Health status update */}
                {(boss || roles.includes("clinician")) && (
                  <form
                    action={setHealthStatus}
                    className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap"
                  >
                    <input
                      type="hidden"
                      name="id"
                      value={p.id}
                    />

                    <select
                      name="status"
                      aria-label="Health status"
                      required
                      defaultValue=""
                      className="field sm:w-auto"
                    >
                      <option value="" disabled>
                        Select status
                      </option>
                      <option value="green">Green</option>
                      <option value="yellow">Yellow</option>
                      <option value="red">Red</option>
                    </select>

                    <input
                      name="explanation"
                      aria-label="Explanation shown to participant"
                      placeholder="Explanation shown to participant"
                      required
                      minLength={5}
                      className="field min-w-0 flex-1"
                    />

                    <button type="submit" className="btn">
                      Save status
                    </button>
                  </form>
                )}

                {/* Staff assignment */}
                {boss && (
                  <form
                    action={assign}
                    className="mt-4 flex flex-col gap-2 sm:flex-row"
                  >
                    <input
                      type="hidden"
                      name="id"
                      value={p.id}
                    />

                    <select
                      name="clinician"
                      aria-label="Staff member"
                      required
                      className="field min-w-0 flex-1"
                    >
                      <option value="">
                        Select clinical staff
                      </option>

                      {staff?.map((member) => (
                        <option
                          key={member.user_id}
                          value={member.user_id}
                        >
                          {member.full_name}
                        </option>
                      ))}
                    </select>

                    <button type="submit" className="btn">
                      Assign staff
                    </button>
                  </form>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* Recent clinical assessments */}
      <section className="card p-5">
        <h2 className="text-lg font-bold">
          Recent clinical assessments
        </h2>

        {!recent.data?.length && (
          <p className="mt-3 text-sm text-slate-500">
            No clinical assessments available yet.
          </p>
        )}

        <div className="mt-4 space-y-3">
          {recent.data?.map((r) => (
            <div key={r.id} className="border-b pb-3 last:border-0">
              <a
                className="font-medium underline"
                href={`/records?p=${r.participant_id}`}
              >
                {data.find((p) => p.id === r.participant_id)?.full_name ??
                  "Participant"}
              </a>

              <p className="mt-1 text-sm text-slate-600">
                {r.body.slice(0, 120)}
              </p>
            </div>
          ))}
        </div>
      </section>

      <Notices />

      {/* Dashboard navigation */}
      <section className="flex flex-wrap gap-5 border-t pt-5 text-sm">
        <a
          href="/emergency"
          className="font-semibold text-red-700 underline"
        >
          Emergency Response Centre
        </a>

        <a
          href="/performance"
          className="font-semibold underline"
        >
          Pre-Performance Assessment
        </a>

        <a href="/schedule" className="underline">
          Appointments and follow-ups
        </a>

        <a href="/account" className="underline">
          Account settings
        </a>

        <a href="/messages" className="underline">
          Staff messages
        </a>
      </section>

      <form action={logout}>
        <button type="submit" className="text-sm underline">
          Log out
        </button>
      </form>

    </main>
  );
}
