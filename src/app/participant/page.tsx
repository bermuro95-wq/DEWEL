import { requireRole } from "@/lib/auth/require-role";
import { Calendar, FileText, Bell, Activity, User } from "lucide-react";

export const metadata = {
  title: "Participant Dashboard",
};

export default async function ParticipantDashboardPage() {
  const user = await requireRole("participant");

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-dewel-neutral-900">
          Welcome{user.profile?.full_name ? `, ${user.profile.full_name.split(" ")[0]}` : ""}
        </h1>
        <p className="mt-1 text-dewel-neutral-600">
          This is your personal DEWEL participant portal.
        </p>
      </div>

      {/* Status card (placeholder until clinical status is implemented) */}
      <div className="rounded-xl border border-dewel-neutral-200 bg-white p-6 shadow-sm">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-dewel-neutral-500">Current health status</p>
            <p className="mt-1 text-lg font-semibold text-dewel-neutral-400">
              Pending review
            </p>
            <p className="mt-2 text-sm text-dewel-neutral-500">
              Your status will appear here once a clinical professional has completed an assessment.
              No clinical criteria have been automated yet.
            </p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-dewel-neutral-100 text-dewel-neutral-400">
            <Activity className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Quick links */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            title: "Profile",
            description: "View and update your personal information",
            icon: User,
            href: "/participant/settings",
          },
          {
            title: "Appointments",
            description: "Upcoming and past appointments",
            icon: Calendar,
            href: "/participant/appointments",
          },
          {
            title: "Records",
            description: "Approved medical records and documents",
            icon: FileText,
            href: "/participant/records",
          },
          {
            title: "Notifications",
            description: "Messages and reminders",
            icon: Bell,
            href: "/participant/notifications",
          },
        ].map((item) => (
          <a
            key={item.title}
            href={item.href}
            className="rounded-xl border border-dewel-neutral-200 bg-white p-5 shadow-sm transition hover:border-dewel-primary-200 hover:shadow"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-dewel-primary-50 text-dewel-primary">
              <item.icon className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-semibold text-dewel-neutral-900">{item.title}</h3>
            <p className="mt-1 text-sm text-dewel-neutral-500">{item.description}</p>
          </a>
        ))}
      </div>

      {/* Info note */}
      <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <strong>Note:</strong> This is the initial participant dashboard shell.
        Appointments, records, notifications, and DEWEL ID will appear here as
        those features are completed. Clinical status is assigned only by
        authorized professionals.
      </div>
    </div>
  );
}
