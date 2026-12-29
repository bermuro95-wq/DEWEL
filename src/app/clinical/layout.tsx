import { requireRole } from "@/lib/auth/require-role";
import { signOut } from "@/lib/auth/actions";
import { DashboardShell } from "@/components/layout/DashboardShell";
import {
  LayoutDashboard,
  Users,
  Calendar,
  ClipboardList,
  FileUp,
  Share2,
} from "lucide-react";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function ClinicalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole(
    "clinical_coordinator",
    "doctor",
    "nurse",
    "super_admin",
    "dewel_admin"
  );

  const nav = [
    { name: "Dashboard", href: "/clinical", icon: LayoutDashboard },
    { name: "Participants", href: "/clinical/participants", icon: Users },
    { name: "Appointments", href: "/clinical/appointments", icon: Calendar },
    { name: "Follow-ups", href: "/clinical/followups", icon: ClipboardList },
    { name: "Referrals", href: "/clinical/referrals", icon: Share2 },
    { name: "Documents", href: "/clinical/documents", icon: FileUp },
  ];

  return (
    <DashboardShell
      title="DEWEL Clinical"
      subtitle="Clinical workspace"
      nav={nav}
      signOutAction={signOut}
      userLabel={user.profile?.full_name ?? user.email}
    >
      {children}
    </DashboardShell>
  );
}


