import { requireRole } from "@/lib/auth/require-role";
import { BarChart3, Users, ClipboardCheck, GitBranch } from "lucide-react";

export const metadata = { title: "Programme Coordination" };

export default async function CoordinatorDashboardPage() {
  await requireRole("programme_coordinator", "super_admin", "dewel_admin");

  const cards = [
    {
      title: "Total enrolment",
      value: "—",
      icon: Users,
      note: "Approved participants",
    },
    {
      title: "Screening participation",
      value: "—",
      icon: ClipboardCheck,
      note: "Aggregated only",
    },
    {
      title: "Follow-up completion",
      value: "—",
      icon: BarChart3,
      note: "Programme rate",
    },
    {
      title: "Referral progress",
      value: "—",
      icon: GitBranch,
      note: "Aggregated completion",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-dewel-neutral-900">Programme coordination</h1>
        <p className="mt-1 text-dewel-neutral-600">
          Aggregated enrolment, screening, follow-up, and referral indicators.
          Identifiable clinical detail is not shown by default.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.title}
            className="rounded-xl border border-dewel-neutral-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-dewel-neutral-500">{card.title}</p>
                <p className="mt-2 text-3xl font-bold text-dewel-neutral-900">{card.value}</p>
                <p className="mt-1 text-xs text-dewel-neutral-500">{card.note}</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-dewel-primary-50 text-dewel-primary-600">
                <card.icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-dewel-neutral-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-dewel-neutral-900">Reporting</h2>
        <p className="mt-2 text-sm text-dewel-neutral-600">
          Programme performance reports, enrolment trends, and aggregated health indicators
          will appear here once operational data is available. Exportable PDF reports are planned
          for Phase 7.
        </p>
      </div>
    </div>
  );
}
