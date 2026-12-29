import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { signOut } from "@/lib/auth/actions";
import { DashboardShell } from "@/components/layout/DashboardShell";
import {
  LayoutDashboard,
  Users,
  UserPlus,
  Settings,
  FileBarChart,
  Building2,
  Megaphone,
  ClipboardList,
  Bell,
} from "lucide-react";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let userLabel: string | null = "Admin";

  try {
    const user = await getCurrentUser();
    if (!user) {
      redirect("/login");
    }
    const ok =
      user.roles.includes("super_admin") || user.roles.includes("dewel_admin");
    if (!ok) {
      redirect("/unauthorized");
    }
    userLabel = user.profile?.full_name || user.email || "Admin";
  } catch (e) {
    if (
      e &&
      typeof e === "object" &&
      "digest" in e &&
      String((e as { digest?: string }).digest || "").includes("NEXT_REDIRECT")
    ) {
      throw e;
    }
    console.error("Admin layout auth error:", e);
    redirect("/login");
  }

  const nav = [
    { name: "Dashboard", href: "/admin", icon: LayoutDashboard },
    { name: "Registrations", href: "/admin/registrations", icon: UserPlus },
    { name: "Staff", href: "/admin/staff", icon: Users },
    { name: "Participants", href: "/admin/participants", icon: Users },
    { name: "Facilities", href: "/admin/facilities", icon: Building2 },
    { name: "Announcements", href: "/admin/announcements", icon: Megaphone },
    { name: "Reports", href: "/admin/reports", icon: FileBarChart },
    { name: "Audit", href: "/admin/audit", icon: ClipboardList },
    { name: "Notifications", href: "/admin/notifications", icon: Bell },
    { name: "Settings", href: "/admin/settings", icon: Settings },
  ];

  return (
    <DashboardShell
      title="DEWEL Admin"
      subtitle="Administration"
      nav={nav}
      signOutAction={signOut}
      userLabel={userLabel}
    >
      {children}
    </DashboardShell>
  );
}
