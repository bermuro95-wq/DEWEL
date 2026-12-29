import Link from "next/link";

export const metadata = { title: "Admin Dashboard" };

export default function AdminDashboardPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Admin dashboard</h1>
      <p className="text-sm text-slate-600">
        Administration area loaded successfully.
      </p>
      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
        {[
          ["/admin/registrations", "Registrations"],
          ["/admin/participants", "Participants"],
          ["/admin/facilities", "Facilities"],
          ["/admin/announcements", "Announcements"],
          ["/admin/staff", "Staff"],
          ["/admin/reports", "Reports"],
        ].map(([href, label]) => (
          <Link
            key={href}
            href={href}
            className="rounded-xl border border-slate-200 bg-white p-4 text-sm font-semibold text-slate-800 shadow-sm hover:border-teal-400"
          >
            {label}
          </Link>
        ))}
      </div>
    </div>
  );
}
