import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { createAppointment, updateAppointmentStatus } from "@/lib/operations/actions";

export const metadata = { title: "Appointments" };

export default async function ClinicalAppointmentsPage() {
  await requireRole("clinical_coordinator", "doctor", "nurse", "dewel_admin", "super_admin");
  const supabase = await createClient();

  const { data: appointments } = await supabase
    .from("appointments")
    .select("id, scheduled_at, status, reason, participant_id, participants(full_legal_name, dewel_id)")
    .order("scheduled_at", { ascending: true, nullsFirst: false })
    .limit(50);

  const { data: participants } = await supabase
    .from("participants")
    .select("id, full_legal_name, dewel_id")
    .eq("registration_status", "approved")
    .order("full_legal_name")
    .limit(100);

  return (
    <div className="space-y-8">
      <div>
        <Link href="/clinical" className="text-sm text-dewel-primary hover:underline">
          ← Clinical workspace
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Appointments</h1>
      </div>

      <form action={createAppointment} className="rounded-xl border bg-white p-6 shadow-sm grid gap-3 sm:grid-cols-2">
        <h2 className="sm:col-span-2 font-semibold">Schedule / create appointment</h2>
        <div>
          <label className="text-sm font-medium">Participant</label>
          <select name="participant_id" required className="mt-1 w-full rounded-lg border px-3 py-2 text-sm">
            <option value="">Select…</option>
            {(participants ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.full_legal_name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-sm font-medium">Date & time</label>
          <input type="datetime-local" name="scheduled_at" className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" />
        </div>
        <div className="sm:col-span-2">
          <label className="text-sm font-medium">Reason</label>
          <input name="reason" className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" />
        </div>
        <button type="submit" className="rounded-lg bg-dewel-primary px-4 py-2 text-sm text-white w-fit">
          Create
        </button>
      </form>

      <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
        <table className="min-w-full text-sm">
          <thead className="bg-dewel-neutral-50 text-left">
            <tr>
              <th className="px-4 py-3">Participant</th>
              <th className="px-4 py-3">When</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Update</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {(appointments ?? []).map((a) => (
              <tr key={a.id}>
                <td className="px-4 py-3">
                  {a.participants?.[0]?.full_legal_name ?? a.participant_id}
                </td>
                <td className="px-4 py-3">
                  {a.scheduled_at ? new Date(a.scheduled_at).toLocaleString() : "TBD"}
                </td>
                <td className="px-4 py-3 capitalize">{a.status}</td>
                <td className="px-4 py-3">
                  <form action={updateAppointmentStatus} className="flex gap-2">
                    <input type="hidden" name="id" value={a.id} />
                    <select name="status" className="rounded border px-2 py-1 text-xs">
                      <option value="scheduled">scheduled</option>
                      <option value="confirmed">confirmed</option>
                      <option value="completed">completed</option>
                      <option value="cancelled">cancelled</option>
                      <option value="no_show">no_show</option>
                    </select>
                    <button type="submit" className="text-xs text-dewel-primary">
                      Save
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
