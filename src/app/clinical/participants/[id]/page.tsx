import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  addClinicalNote,
  addMeasurement,
  saveMedicalHistory,
  assignHealthStatus,
} from "@/lib/clinical/actions";

export const metadata = { title: "Participant clinical record" };

export default async function ParticipantClinicalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole("clinical_coordinator", "doctor", "nurse", "super_admin", "dewel_admin");
  const { id } = await params;
  const supabase = await createClient();

  const { data: p } = await supabase
    .from("participants")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!p) notFound();

  const [
    { data: status },
    { data: measurements },
    { data: notes },
    { data: history },
  ] = await Promise.all([
    supabase
      .from("health_status_history")
      .select("*")
      .eq("participant_id", id)
      .eq("is_current", true)
      .maybeSingle(),
    supabase
      .from("clinical_measurements")
      .select("*")
      .eq("participant_id", id)
      .order("measured_at", { ascending: false })
      .limit(10),
    supabase
      .from("clinical_notes")
      .select("*")
      .eq("participant_id", id)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("medical_histories")
      .select("*")
      .eq("participant_id", id)
      .maybeSingle(),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <Link href="/clinical/participants" className="text-sm text-dewel-primary hover:underline">
          ← Participants
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-dewel-neutral-900">
          {p.full_legal_name}
        </h1>
        <p className="text-sm text-dewel-neutral-600">
          DEWEL ID: <span className="font-mono">{p.dewel_id ?? "—"}</span> · {p.phone}
        </p>
      </div>

      <div className="rounded-xl border border-dewel-neutral-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold">Current health status</h2>
        <p className="mt-1 text-lg capitalize font-medium">
          {status?.status ?? "pending"}
        </p>
        {status?.reason && (
          <p className="mt-1 text-sm text-dewel-neutral-600">{status.reason}</p>
        )}
      </div>

      {/* Measurements form */}
      <section className="rounded-xl border border-dewel-neutral-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-dewel-neutral-900">Record measurements</h2>
        <form action={addMeasurement} className="mt-4 grid gap-3 sm:grid-cols-3">
          <input type="hidden" name="participant_id" value={id} />
          <Field name="bp_sys" label="BP systolic" />
          <Field name="bp_dia" label="BP diastolic" />
          <Field name="glucose" label="Blood glucose" />
          <Field name="height_cm" label="Height (cm)" />
          <Field name="weight_kg" label="Weight (kg)" />
          <div className="sm:col-span-3">
            <label className="text-sm font-medium">Notes</label>
            <input name="notes" className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" />
          </div>
          <button type="submit" className="rounded-lg bg-dewel-primary px-4 py-2 text-sm text-white">
            Save measurement
          </button>
        </form>
        {(measurements ?? []).length > 0 && (
          <ul className="mt-4 space-y-2 text-sm text-dewel-neutral-600">
            {measurements!.map((m) => (
              <li key={m.id} className="border-t pt-2">
                {new Date(m.measured_at).toLocaleString()} — BP{" "}
                {m.blood_pressure_systolic ?? "—"}/{m.blood_pressure_diastolic ?? "—"},
                glucose {m.blood_glucose ?? "—"}, BMI {m.bmi ?? "—"}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Notes */}
      <section className="rounded-xl border border-dewel-neutral-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold">Clinical notes</h2>
        <form action={addClinicalNote} className="mt-4 space-y-3">
          <input type="hidden" name="participant_id" value={id} />
          <textarea
            name="note_text"
            required
            rows={3}
            className="w-full rounded-lg border px-3 py-2 text-sm"
            placeholder="Clinical note…"
          />
          <select name="visibility" className="rounded-lg border px-3 py-2 text-sm">
            <option value="clinical_team">Clinical team</option>
            <option value="internal">Internal only</option>
            <option value="participant_visible">Visible to participant</option>
          </select>
          <button type="submit" className="block rounded-lg bg-dewel-primary px-4 py-2 text-sm text-white">
            Add note
          </button>
        </form>
        <ul className="mt-4 space-y-2 text-sm">
          {(notes ?? []).map((n) => (
            <li key={n.id} className="rounded border border-dewel-neutral-100 p-3">
              <span className="text-xs text-dewel-neutral-500">
                {new Date(n.created_at).toLocaleString()} · {n.visibility}
              </span>
              <p className="mt-1">{n.note_text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Medical history */}
      <section className="rounded-xl border border-dewel-neutral-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold">Medical history</h2>
        <form action={saveMedicalHistory} className="mt-4 grid gap-3">
          <input type="hidden" name="participant_id" value={id} />
          <TextArea name="allergies" label="Allergies" defaultValue={history?.allergies} />
          <TextArea name="current_medications" label="Current medications" defaultValue={history?.current_medications} />
          <TextArea name="previous_illnesses" label="Previous illnesses" defaultValue={history?.previous_illnesses} />
          <TextArea name="previous_surgeries" label="Previous surgeries" defaultValue={history?.previous_surgeries} />
          <TextArea name="family_history" label="Family history" defaultValue={history?.family_history} />
          <button type="submit" className="w-fit rounded-lg bg-dewel-primary px-4 py-2 text-sm text-white">
            Save history
          </button>
        </form>
      </section>

      {/* Status assignment on detail */}
      <section className="rounded-xl border border-amber-200 bg-amber-50/50 p-6">
        <h2 className="font-semibold">Update health status</h2>
        <form action={assignHealthStatus} className="mt-3 grid gap-3 sm:grid-cols-2">
          <input type="hidden" name="participant_id" value={id} />
          <select name="status" required className="rounded-lg border px-3 py-2 text-sm">
            <option value="pending">Pending</option>
            <option value="green">Green</option>
            <option value="yellow">Yellow</option>
            <option value="red">Red</option>
          </select>
          <input
            name="reason"
            required
            placeholder="Reason (required)"
            className="rounded-lg border px-3 py-2 text-sm"
          />
          <button type="submit" className="rounded-lg bg-dewel-primary px-4 py-2 text-sm text-white sm:col-span-2 w-fit">
            Update status
          </button>
        </form>
      </section>
    </div>
  );
}

function Field({
  name,
  label,
}: {
  name: string;
  label: string;
}) {
  return (
    <div>
      <label className="text-sm font-medium text-dewel-neutral-700">{label}</label>
      <input
        name={name}
        type="number"
        step="any"
        className="mt-1 w-full rounded-lg border border-dewel-neutral-300 px-3 py-2 text-sm"
      />
    </div>
  );
}

function TextArea({
  name,
  label,
  defaultValue,
}: {
  name: string;
  label: string;
  defaultValue?: string | null;
}) {
  return (
    <div>
      <label className="text-sm font-medium text-dewel-neutral-700">{label}</label>
      <textarea
        name={name}
        rows={2}
        defaultValue={defaultValue ?? ""}
        className="mt-1 w-full rounded-lg border border-dewel-neutral-300 px-3 py-2 text-sm"
      />
    </div>
  );
}
