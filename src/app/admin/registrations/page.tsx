import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";
import { ApproveRejectButtons } from "./ApproveRejectButtons";

export const metadata = { title: "Registrations" };

type PendingRow = {
  id: string;
  registration_status: string;
  created_at: string;
  city: string | null;
  region: string | null;
  full_legal_name?: string | null;
  email?: string | null;
  phone?: string | null;
  user_id?: string | null;
};

export default async function RegistrationsPage() {
  await requireRole("super_admin", "dewel_admin");
  const supabase = await createClient();

  // Avoid ambiguous embed (participants has multiple FKs to profiles).
  // Load participants first, then profiles by user_id.
  const { data: pendingRaw, error } = await supabase
    .from("participants")
    .select(
      `
      id,
      user_id,
      registration_status,
      created_at,
      city,
      region,
      full_legal_name,
      email,
      phone
    `
    )
    .eq("registration_status", "pending")
    .order("created_at", { ascending: true });

  const pending = (pendingRaw ?? []) as PendingRow[];

  // Fetch related profiles in one query
  const userIds = pending
    .map((p) => p.user_id)
    .filter((id): id is string => Boolean(id));

  const profileByUserId: Record<
    string,
    { full_name: string | null; email: string | null; phone: string | null }
  > = {};

  if (userIds.length > 0 && !error) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name, email, phone")
      .in("id", userIds);

    for (const p of profiles ?? []) {
      profileByUserId[p.id] = {
        full_name: p.full_name,
        email: p.email,
        phone: p.phone,
      };
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-dewel-neutral-900">
          Pending registrations
        </h1>
        <p className="mt-1 text-dewel-neutral-600">
          Review and approve or reject new participant registrations. Approving
          issues a unique DEWEL ID.
        </p>
      </div>

      {error && (
        <div className="rounded-md bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
          Failed to load registrations: {error.message}
        </div>
      )}

      {!pending.length && !error && (
        <div className="rounded-xl border border-dewel-neutral-200 bg-white p-12 text-center shadow-sm">
          <p className="text-dewel-neutral-500">No pending registrations.</p>
        </div>
      )}

      {pending.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-dewel-neutral-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-dewel-neutral-200">
            <thead className="bg-dewel-neutral-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-dewel-neutral-500">
                  Name
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-dewel-neutral-500">
                  Contact
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-dewel-neutral-500">
                  Location
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-dewel-neutral-500">
                  Submitted
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-dewel-neutral-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dewel-neutral-200">
              {pending.map((row) => {
                const profile = row.user_id
                  ? profileByUserId[row.user_id]
                  : undefined;
                const name =
                  row.full_legal_name || profile?.full_name || "—";
                const email = row.email || profile?.email || "—";
                const phone = row.phone || profile?.phone || "";

                return (
                  <tr key={row.id} className="hover:bg-dewel-neutral-50">
                    <td className="px-4 py-3 text-sm font-medium text-dewel-neutral-900">
                      {name}
                    </td>
                    <td className="px-4 py-3 text-sm text-dewel-neutral-600">
                      <div>{email}</div>
                      <div className="text-xs text-dewel-neutral-400">{phone}</div>
                    </td>
                    <td className="px-4 py-3 text-sm text-dewel-neutral-600">
                      {[row.city, row.region].filter(Boolean).join(", ") || "—"}
                    </td>
                    <td className="px-4 py-3 text-sm text-dewel-neutral-500">
                      {new Date(row.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <ApproveRejectButtons participantId={row.id} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
