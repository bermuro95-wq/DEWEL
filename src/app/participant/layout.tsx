import { requireRole } from "@/lib/auth/require-role";
import { signOut } from "@/lib/auth/actions";
import { DashboardShell } from "@/components/layout/DashboardShell";
import {
  LayoutDashboard,
  Calendar,
  FileText,
  Bell,
  User,
  ClipboardList,
  LogOut,
} from "lucide-react";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function ParticipantLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole("participant", "super_admin");

  const nav = [
    { name: "Dashboard", href: "/participant", icon: LayoutDashboard },
    { name: "Appointments", href: "/participant/appointments", icon: Calendar },
    { name: "Follow-ups", href: "/participant/followups", icon: ClipboardList },
    { name: "Records", href: "/participant/records", icon: FileText },
    { name: "Notifications", href: "/participant/notifications", icon: Bell },
    { name: "Settings", href: "/participant/settings", icon: User },
    { name: "Withdrawal", href: "/participant/withdrawal", icon: LogOut },
  ];

  return (
    <DashboardShell
      title="My DEWEL"
      subtitle="Participant portal"
      nav={nav}
      signOutAction={signOut}
      userLabel={user.profile?.full_name ?? user.email}
    >
      {children}
    </DashboardShell>
  );
}


