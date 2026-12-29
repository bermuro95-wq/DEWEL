import { requireRole } from "@/lib/auth/require-role";
import { signOut } from "@/lib/auth/actions";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { LayoutDashboard, FileBarChart } from "lucide-react";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function CoordinatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole(
    "programme_coordinator",
    "super_admin",
    "dewel_admin"
  );

  const nav = [
    { name: "Dashboard", href: "/coordinator", icon: LayoutDashboard },
    { name: "Reports", href: "/coordinator/reports", icon: FileBarChart },
  ];

  return (
    <DashboardShell
      title="DEWEL Programme"
      subtitle="Coordination"
      nav={nav}
      signOutAction={signOut}
      userLabel={user.profile?.full_name ?? user.email}
    >
      {children}
    </DashboardShell>
  );
}


