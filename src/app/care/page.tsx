
export const dynamic = "force-dynamic";

import { requireRole } from "@/lib/auth";
import {
  createCareRequest,
  manageCareRequest,
} from "../care-actions";

const statusLabels: Record<string, string> = {
  requested: "Awaiting review",
  assigned: "Staff assigned",
  scheduled: "Scheduled",
  in_progress: "In progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

function formatDate(value: string | null) {
  if (!value) return "Not scheduled";

  return new Date(value).toLocaleString("en-ET", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Addis_Ababa",
  });
}

export default async function CarePage() {
  const { db, user, roles } = await requireRole(
    "participant",
    "clinical_coordinator",
    "clinician",
    "nurse"
  );

  const participant = roles.includes("participant");
  const coordinator = roles.includes("clinical_coordinator");
  const staff = !participant;

  const { data: requests, error } = await db
    .from("care_requests")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;

  const requestIds = (requests ?? []).map((r) => r.id);

  const participantIds = [
    ...new Set((requests ?? []).map((r) => r.participant_id)),
  ];

  let participants: any[] = [];
  let serviceRecords: any[] = [];
  let staffMembers: any[] = [];

  if (participantIds.length > 0) {
    const { data } = await db
      .from("participants")
      .select("id,full_name,phone,address,city,region")
      .in("id", participantIds);

    participants = data ?? [];
  }

  if (staff && requestIds.length > 0) {
    const { data } = await db
      .from("care_service_records")
      .select("*")
      .in("request_id", requestIds);

    serviceRecords = data ?? [];
  }

  if (coordinator) {
    const { data: roleRows } = await db
      .from("user_roles")
      .select("user_id,role")
      .in("role", ["clinician", "nurse"]);

    const staffIds = [
      ...new Set((roleRows ?? []).map((r) => r.user_id)),
    ];

    if (staffIds.length > 0) {
      const { data } = await db
        .from("staff")
        .select("user_id,full_name")
        .in("user_id", staffIds);

      staffMembers = data ?? [];
    }
  }

  const participantById = new Map(
    participants.map((p) => [p.id, p])
  );

  const recordsByRequest = new Map(
    serviceRecords.map((r) => [r.request_id, r])
  );

  const staffName = (id: string | null) =>
    staffMembers.find((s) => s.user_id === id)?.full_name ??
    "Assigned staff";

  const activeCount = (requests ?? []).filter(
    (r) => !["completed", "cancelled"].includes(r.status)
  ).length;

  return (
    <main className="wrap max-w-5xl space-y-8 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <a
            href={participant ? "/portal" : "/clinical"}
            className="underline"
          >
            ← Back to dashboard
          </a>

          <h1 className="mt-3 text-3xl font-bold">
            Home & Remote Healthcare
          </h1>

          <p className="mt-2 text-sm text-gray-600">
            Request and coordinate accessible healthcare services through DEWEL.
          </p>
        </div>

        {staff && (
          <div className="rounded-xl border p-4">
            <p className="text-sm text-gray-500">Active requests</p>
            <p className="text-2xl font-bold">{activeCount}</p>
          </div>
        )}
      </div>

      {participant && (
        <section className="rounded-2xl border p-5">
          <h2 className="text-xl font-bold">
            Request a healthcare service
          </h2>

          <p className="mt-1 text-sm text-gray-600">
            Submit a request. The DEWEL team will review it and contact you.
          </p>

          <form action={createCareRequest} className="mt-5 space-y-4">
            <label className="block">
              <span className="mb-1 block font-medium">
                Service type
              </span>

              <select
                name="service_type"
                className="field w-full"
                required
                defaultValue="home_visit"
              >
                <option value="home_visit">
                  Home healthcare visit
                </option>
                <option value="remote_consultation">
                  Remote consultation
                </option>
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block font-medium">
                Remote consultation method
              </span>

              <select
                name="consultation_method"
                className="field w-full"
                defaultValue="phone"
              >
                <option value="phone">Phone call</option>
                <option value="online">Online consultation</option>
              </select>

              <span className="mt-1 block text-xs text-gray-500">
                Used only for remote consultations.
              </span>
            </label>

            <label className="block">
              <span className="mb-1 block font-medium">
                Preferred date and time (optional)
              </span>

              <input
                type="datetime-local"
                name="preferred_date"
                className="field w-full"
              />
            </label>

            <label className="block">
              <span className="mb-1 block font-medium">
                Explain the support you need
              </span>

              <textarea
                name="participant_message"
                className="field min-h-28 w-full"
                maxLength={2000}
                placeholder="Describe your request or any important information..."
              />
            </label>

            <button className="btn" type="submit">
              Submit care request
            </button>
          </form>
        </section>
      )}

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold">
            {participant
              ? "My healthcare requests"
              : "Care service requests"}
          </h2>

          <p className="text-sm text-gray-600">
            {participant
              ? "Track the progress of your submitted requests."
              : "Review requests and coordinate healthcare services."}
          </p>
        </div>

        {(requests ?? []).length === 0 && (
          <div className="rounded-xl border p-6 text-center text-gray-500">
            No healthcare requests found.
          </div>
        )}

        {(requests ?? []).map((request) => {
          const person = participantById.get(request.participant_id);
          const record = recordsByRequest.get(request.id);

          return (
            <article
              key={request.id}
              className="space-y-4 rounded-2xl border p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold">
                    {request.service_type === "home_visit"
                      ? "Home healthcare visit"
                      : "Remote consultation"}
                  </h3>

                  <p className="text-sm text-gray-500">
                    Request: {request.id.slice(0, 8)}
                  </p>
                </div>

                <span className="rounded-full bg-gray-100 px-3 py-1 text-sm font-medium">
                  {statusLabels[request.status] ?? request.status}
                </span>
              </div>

              {staff && person && (
                <div className="rounded-lg bg-gray-50 p-3 text-sm">
                  <p>
                    <strong>Participant:</strong> {person.full_name}
                  </p>
                  <p>
                    <strong>Phone:</strong>{" "}
                    {person.phone || "Not provided"}
                  </p>
                  <p>
                    <strong>Location:</strong>{" "}
                    {[person.address, person.city, person.region]
                      .filter(Boolean)
                      .join(", ") || "Not provided"}
                  </p>
                </div>
              )}

              <div className="grid gap-2 text-sm sm:grid-cols-2">
                <p>
                  <strong>Preferred date:</strong>{" "}
                  {formatDate(request.preferred_date)}
                </p>

                <p>
                  <strong>Scheduled for:</strong>{" "}
                  {formatDate(request.scheduled_for)}
                </p>

                {request.service_type === "remote_consultation" && (
                  <p>
                    <strong>Method:</strong>{" "}
                    {request.consultation_method}
                  </p>
                )}

                {staff && (
                  <p>
                    <strong>Assigned staff:</strong>{" "}
                    {request.assigned_to
                      ? staffName(request.assigned_to)
                      : "Not assigned"}
                  </p>
                )}
              </div>

              {request.participant_message && (
                <div>
                  <p className="text-sm font-semibold">
                    Participant message
                  </p>
                  <p className="whitespace-pre-wrap text-sm">
                    {request.participant_message}
                  </p>
                </div>
              )}

              {coordinator &&
                !["completed", "cancelled"].includes(request.status) && (
                  <div className="space-y-3 rounded-xl border p-4">
                    <h4 className="font-semibold">
                      Coordinator management
                    </h4>

                    <form
                      action={manageCareRequest}
                      className="space-y-3"
                    >
                      <input
                        type="hidden"
                        name="id"
                        value={request.id}
                      />

                      <label className="block text-sm">
                        Assign clinician or nurse

                        <select
                          name="staff_id"
                          className="field mt-1 w-full"
                          defaultValue={request.assigned_to ?? ""}
                          required
                        >
                          <option value="">
                            Select staff member
                          </option>

                          {staffMembers.map((member) => (
                            <option
                              key={member.user_id}
                              value={member.user_id}
                            >
                              {member.full_name}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="block text-sm">
                        Scheduled date and time

                        <input
                          type="datetime-local"
                          name="scheduled_for"
                          className="field mt-1 w-full"
                          defaultValue={
                            request.scheduled_for
                              ? new Date(request.scheduled_for)
                                  .toISOString()
                                  .slice(0, 16)
                              : ""
                          }
                        />
                      </label>

                      <div className="flex flex-wrap gap-2">
                        <button
                          className="btn"
                          name="status"
                          value="assigned"
                          type="submit"
                        >
                          Assign staff
                        </button>

                        <button
                          className="btn"
                          name="status"
                          value="scheduled"
                          type="submit"
                        >
                          Schedule service
                        </button>
                      </div>
                    </form>

                    <form action={manageCareRequest}>
                      <input
                        type="hidden"
                        name="id"
                        value={request.id}
                      />

                      <button
                        className="rounded-lg border px-4 py-2 text-sm"
                        name="status"
                        value="cancelled"
                        type="submit"
                      >
                        Cancel request
                      </button>
                    </form>
                  </div>
                )}

              {staff &&
                request.assigned_to === user.id &&
                ["assigned", "scheduled", "in_progress"].includes(
                  request.status
                ) && (
                  <div className="space-y-3 rounded-xl border p-4">
                    <h4 className="font-semibold">
                      Service progress
                    </h4>

                    {request.status !== "in_progress" && (
                      <form action={manageCareRequest}>
                        <input
                          type="hidden"
                          name="id"
                          value={request.id}
                        />

                        <button
                          className="btn"
                          name="status"
                          value="in_progress"
                          type="submit"
                        >
                          Start service
                        </button>
                      </form>
                    )}

                    <form
                      action={manageCareRequest}
                      className="space-y-3"
                    >
                      <input
                        type="hidden"
                        name="id"
                        value={request.id}
                      />

                      <label className="block text-sm">
                        Service report

                        <textarea
                          name="service_notes"
                          className="field mt-1 min-h-24 w-full"
                          minLength={5}
                          maxLength={5000}
                          required
                          placeholder="Document the service provided..."
                        />
                      </label>

                      <label className="block text-sm">
                        Recommendations

                        <textarea
                          name="recommendations"
                          className="field mt-1 min-h-20 w-full"
                          maxLength={5000}
                          placeholder="Record follow-up recommendations..."
                        />
                      </label>

                      <button
                        className="btn"
                        name="status"
                        value="completed"
                        type="submit"
                      >
                        Complete service and save report
                      </button>
                    </form>
                  </div>
                )}

              {staff && record && (
                <div className="rounded-xl border p-4">
                  <h4 className="font-semibold">
                    Private clinical service record
                  </h4>

                  <p className="mt-2 whitespace-pre-wrap text-sm">
                    {record.service_notes}
                  </p>

                  {record.recommendations && (
                    <p className="mt-3 whitespace-pre-wrap text-sm">
                      <strong>Recommendations:</strong>{" "}
                      {record.recommendations}
                    </p>
                  )}

                  <p className="mt-2 text-xs text-gray-500">
                    Recorded: {formatDate(record.recorded_at)}
                  </p>
                </div>
              )}
            </article>
          );
        })}
      </section>

      <p className="text-xs text-gray-500">
        DEWEL healthcare requests are not an emergency dispatch service.
        Participants experiencing an emergency should seek immediate local
        emergency medical assistance.
      </p>
    </main>
  );
}
