
import Questionnaire from "@/components/questionnaire";
export const dynamic = "force-dynamic";

import Notes from "@/components/followup-notes";
import Calendar from "@/components/calendar";
import Responsible from "@/components/responsible";
import { requireRole } from "@/lib/auth";

import {
  book,
  completeFollowup,
  planFollowup,
  reschedule,
  reviewFollowup,
  setAppointment,
  setDue,
} from "../scheduling";

export default async function Schedule() {
  const { db, roles } = await requireRole(
    "participant",
    "clinical_coordinator",
    "clinician",
    "nurse"
  );

  const staff = !roles.includes("participant");

  const [people, appts, ups] = await Promise.all([
    db
      .from("participants")
      .select("id,full_name")
      .eq("status", "approved"),

    db
      .from("appointments")
      .select("id,participant_id,requested_for,reason,status")
      .order("requested_for"),

    db
      .from("followups")
      .select(
        "id,participant_id,due_on,method,response,submitted_at,completed_at,responsible,from_status"
      )
      .order("due_on"),
  ]);

  if (people.error || appts.error || ups.error) {
    throw new Error("Could not load scheduling information.");
  }

  // Clinical review notes are visible only to authorized care-team members.
  const reviewsResult = staff
    ? await db
        .from("followup_reviews")
        .select("followup_id,review_note,reviewed_at,reviewed_by")
    : { data: [], error: null };

  if (reviewsResult.error) {
    throw new Error("Could not load clinical reviews.");
  }

  const names = new Map(
    people.data.map((p) => [p.id, p.full_name])
  );

  const reviews = new Map(
    (reviewsResult.data ?? []).map((r) => [r.followup_id, r])
  );

  const today = new Date().toLocaleDateString("en-CA", {
    timeZone: "Africa/Addis_Ababa",
  });

  const who = (
    <select
      name="participant"
      aria-label="Participant"
      required
      className="field"
    >
      {people.data.map((p) => (
        <option key={p.id} value={p.id}>
          {p.full_name}
        </option>
      ))}
    </select>
  );

  const choices = staff
    ? ["confirmed", "completed", "cancelled"]
    : ["cancelled"];

  return (
    <div className="wrap py-10">
      <a
        href={staff ? "/clinical" : "/portal"}
        className="underline"
      >
        Back
      </a>

      <h1 className="mt-4 text-2xl font-bold">
        Appointments
      </h1>

      {!appts.data.length && (
        <p>No appointments yet.</p>
      )}

      {appts.data.map((a) => (
        <form
          key={a.id}
          action={setAppointment}
          className="flex flex-wrap gap-3 border-b py-2"
        >
          <input
            type="hidden"
            name="id"
            value={a.id}
          />

          <span className="grow">
            {names.get(a.participant_id)}:{" "}
            {new Date(a.requested_for).toLocaleString(
              "en-GB",
              { timeZone: "Africa/Addis_Ababa" }
            )}
            , {a.reason} ({a.status})
          </span>

          {["requested", "confirmed"].includes(a.status) &&
            choices.map((s) => (
              <button
                key={s}
                name="status"
                value={s}
                className="underline"
              >
                Mark {s}
              </button>
            ))}
        </form>
      ))}

      {staff && (
        <form
          action={reschedule}
          className="mt-3 max-w-md space-y-2"
        >
          <select
            name="id"
            aria-label="Appointment to move"
            required
            className="field"
          >
            {appts.data
              .filter((a) =>
                ["requested", "confirmed"].includes(a.status)
              )
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {names.get(a.participant_id)}: {a.reason}
                </option>
              ))}
          </select>

          <input
            type="datetime-local"
            name="when"
            aria-label="New date and time"
            required
            className="field"
          />

          <button className="btn">
            Reschedule
          </button>
        </form>
      )}

      <form
        action={book}
        className="mt-4 max-w-md space-y-2"
      >
        {who}

        <input
          type="datetime-local"
          name="when"
          aria-label="Date and time"
          required
          className="field"
        />

        <input
          name="reason"
          aria-label="Reason"
          placeholder="Reason"
          required
          minLength={3}
          className="field"
        />

        <button className="btn">
          Request appointment
        </button>
      </form>

      <Calendar staff={staff} />

      <h2 className="mt-8 text-xl font-bold">
        Biweekly Health Follow-ups
      </h2>

      {!ups.data.length && (
        <p>No follow-ups yet.</p>
      )}

      <div className="space-y-4">
        {ups.data.map((u) => {
          const review = reviews.get(u.id);

          const routineReviewed = Boolean(review);

          const canComplete =
            u.from_status || routineReviewed;

          return (
            <section
              key={u.id}
              className="rounded-lg border p-4 space-y-3"
            >
              <div>
                <h3 className="font-semibold">
                  {names.get(u.participant_id) ??
                    "Participant"}
                </h3>

                <p className="text-sm">
                  Method: {u.method ?? "Not set"}
                </p>

                <p className="text-sm">
                  Due: {u.due_on ?? "Date not set"}
                </p>
              </div>

              <div className="text-sm">
                {u.completed_at ? (
                  <span className="font-semibold text-green-700">
                    Completed
                  </span>
                ) : u.from_status ? (
                  <span className="font-semibold text-red-700">
                    Safety follow-up – clinical attention required
                  </span>
                ) : routineReviewed ? (
                  <span className="font-semibold text-green-700">
                    Clinically reviewed – awaiting completion
                  </span>
                ) : u.submitted_at ? (
                  <span className="font-semibold text-amber-700">
                    Answer received – waiting for clinical review
                  </span>
                ) : u.due_on && u.due_on < today ? (
                  <span className="font-semibold text-red-700">
                    Overdue
                  </span>
                ) : (
                  <span>Waiting for participant response</span>
                )}
              </div>

              {u.response && (
                <div className="rounded-md bg-gray-50 p-3">
                  <p className="mb-1 font-semibold">
                    Participant response
                  </p>

                  <p className="whitespace-pre-line text-sm">
                    {u.response}
                  </p>
                </div>
              )}

              {staff && (
                <>
                  <Responsible
                    id={u.id}
                    current={u.responsible}
                  />

                  <Notes id={u.id} />
                </>
              )}

              {/* Clinical review for submitted routine follow-ups */}
              {staff &&
                !u.completed_at &&
                !u.from_status &&
                u.submitted_at &&
                !routineReviewed && (
                  <div className="rounded-lg border border-amber-300 p-3 space-y-3">
                    <h4 className="font-semibold">
                      Clinical Review Required
                    </h4>

                    <p className="text-sm">
                      Review the participant's submitted
                      response and document your clinical
                      assessment.
                    </p>

                    <form
                      action={reviewFollowup}
                      className="space-y-2"
                    >
                      <input
                        type="hidden"
                        name="id"
                        value={u.id}
                      />

                      <textarea
                        name="review"
                        required
                        minLength={5}
                        maxLength={2000}
                        rows={4}
                        placeholder="Enter clinical review notes..."
                        aria-label="Clinical review notes"
                        className="field w-full"
                      />

                      <button className="btn">
                        Submit Clinical Review
                      </button>
                    </form>
                  </div>
                )}

              {/* Display saved clinical review */}
              {staff && review && (
                <div className="rounded-lg border border-green-300 p-3 space-y-2">
                  <h4 className="font-semibold text-green-800">
                    Clinical Review Completed
                  </h4>

                  <p className="whitespace-pre-line text-sm">
                    {review.review_note}
                  </p>

                  <p className="text-xs text-gray-500">
                    Reviewed:{" "}
                    {new Date(
                      review.reviewed_at
                    ).toLocaleString("en-GB", {
                      timeZone: "Africa/Addis_Ababa",
                    })}
                  </p>
                </div>
              )}

              {/* Only reviewed routine tasks or safety tasks can be completed */}
              {staff &&
                !u.completed_at &&
                canComplete && (
                  <form action={completeFollowup}>
                    <input
                      type="hidden"
                      name="id"
                      value={u.id}
                    />

                    <button className="btn">
                      Mark Completed
                    </button>
                  </form>
                )}

              {!u.completed_at &&
                !u.submitted_at &&
                !staff && (
                  <Questionnaire id={u.id} />
                )}
            </section>
          );
        })}
      </div>

      {staff &&
        ups.data.some(
          (u) => !u.due_on && !u.completed_at
        ) && (
          <form
            action={setDue}
            className="mt-3 max-w-md space-y-2"
          >
            <select
              name="id"
              aria-label="Task without a date"
              className="field"
            >
              {ups.data
                .filter(
                  (u) => !u.due_on && !u.completed_at
                )
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {names.get(u.participant_id)}
                  </option>
                ))}
            </select>

            <input
              type="date"
              name="due"
              aria-label="Due date"
              required
              className="field"
            />

            <select
              name="method"
              aria-label="Method"
              className="field"
            >
              <option value="phone">Phone call</option>
              <option value="visit">In person</option>
              <option value="online">Online</option>
            </select>

            <button className="btn">
              Set date
            </button>
          </form>
        )}

      {staff && (
        <form
          action={planFollowup}
          className="mt-4 max-w-md space-y-2"
        >
          {who}

          <input
            type="date"
            name="due"
            aria-label="Due date"
            required
            className="field"
          />

          <select
            name="method"
            aria-label="Method"
            className="field"
          >
            <option value="online">Online</option>
            <option value="phone">Phone call</option>
            <option value="visit">In person</option>
          </select>

          <button className="btn">
            Add follow-up
          </button>
        </form>
      )}
    </div>
  );
}
