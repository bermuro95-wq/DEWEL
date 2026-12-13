import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { createAppointment } from "@/lib/operations/actions";

export const metadata = { title: "My Appointments" };

export default async function ParticipantAppointmentsPage() {
  const user = await requireRole("participant");
  const supabase = await createClient();
  const { data: participant } = await supabase
    .from("participants")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  const { data: appointments } = participant
    ? await supabase
        .from("appointments")
        .select("*")
        .eq("participant_id", participant.id)
        .order("scheduled_at", { ascending: true })
    : { data: [] };

  return (
    <div className="space-y-6">
      <div>
        <Link href="/participant" className="text-sm text-dewel-primary hover:underline">← Dashboard</Link>
        <h1 className="mt-2 text-2xl font-bold">Appointments</h1>
      </div>

      {participant && (
        <form action={createAppointment} className="rounded-xl border bg-white p-5 shadow-sm space-y-3">
          <h2 className="font-semibold text-sm">Request an appointment</h2>
          <input type="hidden" name="participant_id" value={participant.id} />
          <input type="datetime-local" name="scheduled_at" className="w-full rounded-lg border px-3 py-2 text-sm" />
          <input name="reason" placeholder="Reason" className="w-full rounded-lg border px-3 py-2 text-sm" />
          <button type="submit" className="rounded-lg bg-dewel-primary px-4 py-2 text-sm text-white">
            Submit request
          </button>
        </form>
      )}

      <ul className="divide-y rounded-xl border bg-white shadow-sm">
        {(appointments ?? []).map((a) => (
          <li key={a.id} className="px-4 py-3 text-sm flex justify-between gap-2">
            <span>
              {a.scheduled_at ? new Date(a.scheduled_at).toLocaleString() : "Time TBD"}
              {a.reason ? ` — ${a.reason}` : ""}
            </span>
            <span className="capitalize text-dewel-neutral-500">{a.status}</span>
          </li>
        ))}
        {(appointments ?? []).length === 0 && (
          <li className="px-4 py-6 text-center text-dewel-neutral-500 text-sm">No appointments yet.</li>
        )}
      </ul>
    </div>
  );
}
