import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { assignHealthStatus } from "@/lib/clinical/actions";

export const metadata = { title: "Clinical Participants" };

export default async function ClinicalParticipantsPage() {
  await requireRole("clinical_coordinator", "doctor", "nurse", "super_admin", "dewel_admin");
  const supabase = await createClient();

  const { data: participants } = await supabase
    .from("participants")
    .select("id, dewel_id, full_legal_name, phone, registration_status, city")
    .eq("registration_status", "approved")
    .order("full_legal_name")
    .limit(100);

  const { data: statuses } = await supabase
    .from("health_status_history")
    .select("participant_id, status, reason, assigned_at")
    .eq("is_current", true);

  const statusMap = new Map(
    (statuses ?? []).map((s) => [s.participant_id, s])
  );

  return (
    <div className="space-y-8">
      <div>
        <Link href="/clinical" className="text-sm text-dewel-primary hover:underline">
          ← Clinical workspace
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-dewel-neutral-900">
          Participants
        </h1>
        <p className="mt-1 text-sm text-dewel-neutral-600">
          Approved participants. Health status is assigned manually with a required reason.
          No automated clinical criteria are active.
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-dewel-neutral-200 bg-white shadow-sm">
        <table className="min-w-full text-sm">
          <thead className="bg-dewel-neutral-50 text-left text-dewel-neutral-600">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">DEWEL ID</th>
              <th className="px-4 py-3 font-medium">Phone</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-dewel-neutral-100">
            {(participants ?? []).length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-dewel-neutral-500">
                  No approved participants yet.
                </td>
              </tr>
            )}
            {(participants ?? []).map((p) => {
              const st = statusMap.get(p.id);
              return (
                <tr key={p.id} className="hover:bg-dewel-neutral-50/50">
                  <td className="px-4 py-3 font-medium text-dewel-neutral-900">
                    {p.full_legal_name}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{p.dewel_id ?? "—"}</td>
                  <td className="px-4 py-3">{p.phone}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={st?.status ?? "pending"} />
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/clinical/participants/${p.id}`}
                      className="text-dewel-primary hover:underline"
                    >
                      Open
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Quick status form */}
      <div className="rounded-xl border border-dewel-neutral-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-dewel-neutral-900">
          Assign health status (manual)
        </h2>
        <p className="mt-1 text-sm text-dewel-neutral-500">
          Clinical criteria for Green/Yellow/Red are pending DEWEL approval. Enter a clear reason for every change.
        </p>
        <form action={assignHealthStatus} className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-dewel-neutral-700">
              Participant
            </label>
            <select
              name="participant_id"
              required
              className="mt-1 w-full rounded-lg border border-dewel-neutral-300 px-3 py-2 text-sm"
            >
              <option value="">Select…</option>
              {(participants ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.full_legal_name} ({p.dewel_id ?? "no ID"})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-dewel-neutral-700">
              Status
            </label>
            <select
              name="status"
              required
              className="mt-1 w-full rounded-lg border border-dewel-neutral-300 px-3 py-2 text-sm"
            >
              <option value="pending">Pending</option>
              <option value="green">Green</option>
              <option value="yellow">Yellow</option>
              <option value="red">Red</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-dewel-neutral-700">
              Reason (required)
            </label>
            <textarea
              name="reason"
              required
              rows={3}
              className="mt-1 w-full rounded-lg border border-dewel-neutral-300 px-3 py-2 text-sm"
              placeholder="Clinical reason for this status assignment…"
            />
          </div>
          <div>
            <button
              type="submit"
              className="rounded-lg bg-dewel-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90"
            >
              Save status
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    green: "bg-emerald-50 text-emerald-800 border-emerald-200",
    yellow: "bg-amber-50 text-amber-900 border-amber-200",
    red: "bg-red-50 text-red-800 border-red-200",
    pending: "bg-dewel-neutral-100 text-dewel-neutral-600 border-dewel-neutral-200",
  };
  return (
    <span
      className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium capitalize ${styles[status] ?? styles.pending}`}
    >
      {status}
    </span>
  );
}
