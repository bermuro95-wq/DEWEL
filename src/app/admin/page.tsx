import Link from "next/link";

export const metadata = { title: "Admin Dashboard" };

export default async function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin dashboard</h1>
        <p className="mt-1 text-sm text-slate-600">
          DEWEL administration workspace is running.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { href: "/admin/registrations", label: "Registrations" },
          { href: "/admin/participants", label: "Participants" },
          { href: "/admin/facilities", label: "Facilities" },
          { href: "/admin/announcements", label: "Announcements" },
          { href: "/admin/staff", label: "Staff" },
          { href: "/admin/reports", label: "Reports" },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="rounded-xl border border-slate-200 bg-white px-4 py-4 text-sm font-semibold text-slate-800 shadow-sm hover:border-teal-300 hover:bg-teal-50"
          >
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
