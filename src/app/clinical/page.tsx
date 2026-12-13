import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";
import {
  Users,
  Calendar,
  AlertTriangle,
  ClipboardCheck,
  Activity,
  FilePlus,
} from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Clinical Workspace" };

export default async function ClinicalDashboardPage() {
  const user = await requireRole(
    "clinical_coordinator",
    "doctor",
    "nurse",
    "super_admin",
    "dewel_admin"
  );
  const supabase = await createClient();

  const [{ count: approvedCount }, { count: yellowRed }] = await Promise.all([
    supabase
      .from("participants")
      .select("*", { count: "exact", head: true })
      .eq("registration_status", "approved"),
    supabase
      .from("health_status_history")
      .select("*", { count: "exact", head: true })
      .eq("is_current", true)
      .in("status", ["yellow", "red"]),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-dewel-neutral-900">
          Clinical workspace
        </h1>
        <p className="mt-1 text-dewel-neutral-600">
          Welcome{user.profile?.full_name ? `, ${user.profile.full_name}` : ""}.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { title: "Approved participants", value: approvedCount ?? 0, icon: Users, href: "/clinical/participants" },
          { title: "Yellow / Red alerts", value: yellowRed ?? 0, icon: AlertTriangle, href: "/clinical/participants" },
          { title: "Appointments", value: "Open", icon: Calendar, href: "/clinical/appointments" },
          { title: "Follow-ups", value: "—", icon: ClipboardCheck, href: "/clinical/participants" },
        ].map((card) => (
          <Link
            key={card.title}
            href={card.href}
            className="rounded-xl border border-dewel-neutral-200 bg-white p-5 shadow-sm hover:border-dewel-primary-200"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-dewel-neutral-500">{card.title}</p>
                <p className="mt-2 text-2xl font-bold text-dewel-neutral-900">{card.value}</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-dewel-primary-50 text-dewel-primary">
                <card.icon className="h-5 w-5" />
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-dewel-primary" />
            <h2 className="font-semibold">Quick actions</h2>
          </div>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/clinical/participants" className="text-dewel-primary hover:underline">
                View participants & assign status
              </Link>
            </li>
            <li>
              <Link href="/clinical/appointments" className="text-dewel-primary hover:underline">
                Manage appointments
              </Link>
            </li>
          </ul>
        </div>
        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <FilePlus className="h-5 w-5 text-dewel-primary" />
            <h2 className="font-semibold">Clinical safety</h2>
          </div>
          <ul className="mt-3 space-y-1 text-sm text-dewel-neutral-600">
            <li>• Status is manual with required reason</li>
            <li>• No automated diagnosis or treatment</li>
            <li>• Access limited by role and assignment</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
