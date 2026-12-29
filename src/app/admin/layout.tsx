import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  const isAdmin =
    user.roles.includes("super_admin") || user.roles.includes("dewel_admin");
  if (!isAdmin) {
    redirect("/unauthorized");
  }

  const label = user.profile?.full_name || user.email || "Admin";
  const links = [
    { href: "/admin", name: "Dashboard" },
    { href: "/admin/registrations", name: "Registrations" },
    { href: "/admin/participants", name: "Participants" },
    { href: "/admin/facilities", name: "Facilities" },
    { href: "/admin/announcements", name: "Announcements" },
    { href: "/admin/staff", name: "Staff" },
    { href: "/admin/reports", name: "Reports" },
    { href: "/admin/settings", name: "Settings" },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div>
            <p className="text-sm font-bold text-slate-900">DEWEL Admin</p>
            <p className="text-xs text-slate-500">{label}</p>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/" className="text-sm text-slate-600 hover:text-slate-900">
              Home
            </Link>
            <Link
              href="/clear-session"
              className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white"
            >
              Sign out
            </Link>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 pb-3">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-teal-50"
            >
              {l.name}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
